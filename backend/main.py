import os
import json
import psutil
import asyncio
from typing import Optional, List
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# Import monitors and alert engine
from alert_engine import alert_engine, ALERTS_FILE
from simulator import simulator
from monitors.auth_monitor import AuthMonitor
from monitors.network_monitor import NetworkMonitor
from monitors.usb_monitor import UsbMonitor
from monitors.file_monitor import FileMonitor
from monitors.process_monitor import ProcessMonitor
from monitors.firewall_monitor import FirewallMonitor

app = FastAPI(title="SecureWatch REST API", version="1.0.0")

# Enable CORS for frontend Vite development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Instantiate monitors
auth_monitor = AuthMonitor()
network_monitor = NetworkMonitor()
usb_monitor = UsbMonitor()
file_monitor = FileMonitor()
process_monitor = ProcessMonitor()
firewall_monitor = FirewallMonitor()

@app.on_event("startup")
async def startup_event():
    # Start all background monitoring threads/tasks
    auth_monitor.start()
    network_monitor.start()
    usb_monitor.start()
    file_monitor.start()
    process_monitor.start()
    firewall_monitor.start()
    print("All monitors started successfully.")

@app.on_event("shutdown")
async def shutdown_event():
    # Stop all background monitoring threads/tasks
    auth_monitor.stop()
    network_monitor.stop()
    usb_monitor.stop()
    file_monitor.stop()
    process_monitor.stop()
    firewall_monitor.stop()
    print("All monitors stopped.")

# --- API MODELS ---
class LoginSimulationRequest(BaseModel):
    username: str = "admin"
    ip: str = "192.168.1.150"
    count: int = 5

class SuccessLoginRequest(BaseModel):
    username: str = "analyst"
    ip: str = "10.0.0.45"

class PortScanSimulationRequest(BaseModel):
    ip: str = "185.220.101.5"

class UsbSimulationRequest(BaseModel):
    event_type: str = "CONNECTED" # CONNECTED or DISCONNECTED
    device: str = "G:"

class FileSimulationRequest(BaseModel):
    filename: str = "malware_script.ps1"
    action: str = "create" # create, modify, delete

class ProcessSimulationRequest(BaseModel):
    name: str = "xmrig.exe"
    pid: int = 8820

# --- REST ENDPOINTS ---

@app.get("/api/dashboard")
async def get_dashboard_summary():
    """
    Returns dashboard telemetry and counts.
    """
    # Calculate severity counts
    severity_counts = {"Low": 0, "Medium": 0, "High": 0, "Critical": 0}
    for alert in alert_engine.alerts:
        sev = alert.get("severity")
        if sev in severity_counts:
            severity_counts[sev] += 1
            
    # System resource metrics
    cpu_usage = psutil.cpu_percent(interval=None)
    memory = psutil.virtual_memory()
    disk = psutil.disk_usage('/')

    # Active USBs count
    usb_count = len(usb_monitor.known_drives)

    # Firewall status
    fw_status = {
        "enabled": firewall_monitor.simulated_enabled,
        "os": "Windows" if os.name == 'nt' else "Linux/Unix"
    }

    return {
        "metrics": {
            "cpu_percent": cpu_usage,
            "memory_percent": memory.percent,
            "memory_used_gb": round(memory.used / (1024**3), 2),
            "memory_total_gb": round(memory.total / (1024**3), 2),
            "disk_percent": disk.percent,
            "disk_free_gb": round(disk.free / (1024**3), 2)
        },
        "stats": {
            "total_alerts": len(alert_engine.alerts),
            "severity_counts": severity_counts,
            "active_usb_drives": usb_count,
            "firewall_status": fw_status
        },
        "recent_alerts": alert_engine.alerts[:10]
    }

@app.get("/api/alerts")
async def get_alerts(
    severity: Optional[str] = None,
    category: Optional[str] = None,
    search: Optional[str] = None,
    limit: int = 50,
    offset: int = 0
):
    """
    Retrieves filtered list of alerts.
    """
    filtered = alert_engine.alerts
    
    if severity:
        filtered = [a for a in filtered if a["severity"].lower() == severity.lower()]
    if category:
        filtered = [a for a in filtered if a["category"].lower() == category.lower()]
    if search:
        s = search.lower()
        filtered = [a for a in filtered if s in a["message"].lower() or s in json.dumps(a["details"]).lower()]
        
    total = len(filtered)
    paginated = filtered[offset : offset + limit]
    
    return {
        "total": total,
        "limit": limit,
        "offset": offset,
        "alerts": paginated
    }

@app.post("/api/alerts/clear")
async def clear_alerts():
    alert_engine.alerts = []
    alert_engine._save_alerts()
    await alert_engine.broadcast({"type": "ALERTS_CLEARED", "data": []})
    return {"status": "success", "message": "All alerts successfully cleared."}

@app.get("/api/firewall")
async def get_firewall_details():
    # Force query current status
    status = await firewall_monitor.check_firewall()
    return status

@app.post("/api/firewall/toggle")
async def toggle_firewall_state():
    firewall_monitor.simulated_enabled = not firewall_monitor.simulated_enabled
    status = await firewall_monitor.check_firewall()
    return {
        "status": "success",
        "firewall_enabled": firewall_monitor.simulated_enabled,
        "data": status
    }

@app.get("/api/processes")
async def get_active_processes():
    procs = await process_monitor.scan_processes()
    return procs

@app.post("/api/processes/kill/{pid}")
async def kill_active_process(pid: int):
    success = process_monitor.kill_process(pid)
    if not success:
        raise HTTPException(status_code=400, detail=f"Failed to terminate process with PID {pid}. Process may have already stopped or access was denied.")
    
    # Broadcast process list update
    await process_monitor.scan_processes()
    
    # Trigger alert for process kill operation
    await alert_engine.add_alert(
        severity="Low",
        category="Process",
        message=f"Administrator terminated process with PID {pid}",
        details={"terminated_pid": pid}
    )
    
    return {"status": "success", "message": f"Successfully killed process with PID {pid}."}

@app.get("/api/logs/auth")
async def get_simulated_auth_logs(lines_count: int = 100):
    """
    Returns the last lines of the simulated auth log.
    """
    log_path = auth_monitor.SIM_LOG_FILE
    if not os.path.exists(log_path):
        return {"logs": []}
    try:
        with open(log_path, "r", errors="ignore") as f:
            lines = f.readlines()
            last_lines = [line.strip() for line in lines[-lines_count:] if line.strip()]
            return {"logs": last_lines}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error reading authentication logs: {str(e)}")

# --- SIMULATOR TRIGGERS ---

@app.post("/api/simulate/failed-logins")
async def trigger_sim_failed_logins(req: LoginSimulationRequest):
    return await simulator.simulate_failed_logins(req.username, req.ip, req.count)

@app.post("/api/simulate/success-login")
async def trigger_sim_success_login(req: SuccessLoginRequest):
    return await simulator.simulate_successful_login(req.username, req.ip)

@app.post("/api/simulate/port-scan")
async def trigger_sim_port_scan(req: PortScanSimulationRequest):
    return await simulator.simulate_port_scan(req.ip)

@app.post("/api/simulate/usb")
async def trigger_sim_usb(req: UsbSimulationRequest):
    return await simulator.simulate_usb_event(req.event_type, req.device)

@app.post("/api/simulate/file")
async def trigger_sim_file(req: FileSimulationRequest):
    return await simulator.simulate_file_modification(req.filename, req.action)

@app.post("/api/simulate/process")
async def trigger_sim_process(req: ProcessSimulationRequest):
    return await simulator.simulate_suspicious_process(req.name, req.pid)

# --- WEBSOCKET ROUTER ---

@app.websocket("/ws/live")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    await alert_engine.register_connection(websocket)
    
    # Send initial state to the client immediately
    try:
        # System metrics
        cpu_usage = psutil.cpu_percent(interval=None)
        memory = psutil.virtual_memory()
        disk = psutil.disk_usage('/')
        
        init_payload = {
            "type": "INIT_STATE",
            "data": {
                "alerts": alert_engine.alerts,
                "firewall": {
                    "enabled": firewall_monitor.simulated_enabled,
                    "os": "Windows" if os.name == 'nt' else "Linux/Unix"
                },
                "metrics": {
                    "cpu_percent": cpu_usage,
                    "memory_percent": memory.percent,
                    "memory_used_gb": round(memory.used / (1024**3), 2),
                    "memory_total_gb": round(memory.total / (1024**3), 2),
                    "disk_percent": disk.percent,
                    "disk_free_gb": round(disk.free / (1024**3), 2)
                },
                "usb_drives": list(usb_monitor.known_drives)
            }
        }
        await websocket.send_json(init_payload)
        
        # Keep connection open and listen for ping/pong or client settings
        while True:
            data = await websocket.receive_text()
            # Handle client messages if necessary (like test ping)
            await websocket.send_json({"type": "PONG", "data": "alive"})
    except WebSocketDisconnect:
        alert_engine.deregister_connection(websocket)
    except Exception as e:
        alert_engine.deregister_connection(websocket)
