import os
import json
import uuid
import asyncio
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional

ALERTS_FILE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "logs", "alerts.json"))

class AlertEngine:
    def __init__(self):
        self.active_connections: List[Any] = [] # List of WebSocket connections
        self.alerts: List[Dict[str, Any]] = []
        self._load_alerts()
        
        # Threat detection memory
        self.failed_logins: Dict[str, List[datetime]] = {} # ip -> timestamps
        self.port_scans: Dict[str, Dict[int, datetime]] = {} # ip -> {port: timestamp}
        self.high_cpu_processes: Dict[int, int] = {} # pid -> consecutive high CPU cycles

    def _load_alerts(self):
        os.makedirs(os.path.dirname(ALERTS_FILE), exist_ok=True)
        if os.path.exists(ALERTS_FILE):
            try:
                with open(ALERTS_FILE, "r") as f:
                    self.alerts = json.load(f)
            except Exception as e:
                print(f"Error loading alerts: {e}")
                self.alerts = []
        else:
            self.alerts = []
            self._save_alerts()

    def _save_alerts(self):
        try:
            with open(ALERTS_FILE, "w") as f:
                json.dump(self.alerts, f, indent=4)
        except Exception as e:
            print(f"Error saving alerts: {e}")

    async def register_connection(self, websocket: Any):
        self.active_connections.append(websocket)

    def deregister_connection(self, websocket: Any):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: Dict[str, Any]):
        disconnected = []
        for conn in self.active_connections:
            try:
                await conn.send_json(message)
            except Exception:
                disconnected.append(conn)
        for conn in disconnected:
            self.deregister_connection(conn)

    async def add_alert(self, severity: str, category: str, message: str, details: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """
        Creates, stores, and broadcasts a security alert.
        """
        alert = {
            "id": str(uuid.uuid4()),
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "severity": severity, # Low, Medium, High, Critical
            "category": category, # Authentication, Network, USB, File Integrity, Process, Firewall
            "message": message,
            "details": details or {}
        }
        
        # Add to top of local memory cache
        self.alerts.insert(0, alert)
        # Cap alerts to 500 in file to avoid infinite growth
        if len(self.alerts) > 500:
            self.alerts = self.alerts[:500]
            
        self._save_alerts()
        
        # Broadcast alert to all connected sockets
        await self.broadcast({
            "type": "NEW_ALERT",
            "data": alert
        })
        
        return alert

    # --- RULE DETECTION TRIGGERS ---

    async def report_failed_login(self, username: str, ip: str, timestamp: Optional[datetime] = None):
        """
        Brute Force Detection Rule:
        If 5 failed logins occur from the same IP within 30 seconds -> Critical Alert.
        """
        now = timestamp or datetime.now()
        key = ip
        
        if key not in self.failed_logins:
            self.failed_logins[key] = []
            
        # Add attempt
        self.failed_logins[key].append(now)
        
        # Clean older attempts (> 30 seconds)
        self.failed_logins[key] = [t for t in self.failed_logins[key] if (now - t).total_seconds() <= 30]
        
        count = len(self.failed_logins[key])
        if count >= 5:
            # Clear them so we don't spam duplicate alerts immediately
            self.failed_logins[key] = []
            
            await self.add_alert(
                severity="Critical",
                category="Authentication",
                message=f"Possible brute-force attack detected from IP {ip}",
                details={
                    "attacker_ip": ip,
                    "target_username": username,
                    "failed_attempts_count": count,
                    "window_seconds": 30,
                    "recommendation": "Block this IP on the firewall immediately and check account status."
                }
            )

    async def report_connection_attempt(self, remote_ip: str, local_port: int):
        """
        Port Scan Detection Rule:
        If a remote IP attempts to connect to 10+ different ports within 10 seconds -> High Alert.
        """
        now = datetime.now()
        
        if remote_ip not in self.port_scans:
            self.port_scans[remote_ip] = {}
            
        # Register the port attempt
        self.port_scans[remote_ip][local_port] = now
        
        # Clean up ports older than 10 seconds
        self.port_scans[remote_ip] = {
            port: t for port, t in self.port_scans[remote_ip].items() 
            if (now - t).total_seconds() <= 10
        }
        
        unique_ports_accessed = len(self.port_scans[remote_ip])
        if unique_ports_accessed >= 10:
            # Reset
            self.port_scans[remote_ip] = {}
            
            await self.add_alert(
                severity="High",
                category="Network",
                message=f"Port scan behavior detected from IP {remote_ip}",
                details={
                    "attacker_ip": remote_ip,
                    "ports_scanned_count": unique_ports_accessed,
                    "window_seconds": 10,
                    "recommendation": "Configure host-based firewall to reject traffic from this IP address."
                }
            )

    async def report_process_metrics(self, pid: int, name: str, cpu_percent: float, exe_path: str):
        """
        Anomalous Process Rule:
        1. Name matches blacklisted name (High/Critical)
        2. High CPU usage (> 90%) for 3 consecutive check cycles (Medium)
        """
        blacklist = ["mimikatz.exe", "nc.exe", "netcat.exe", "miner.exe", "xmrig.exe", "hydra.exe"]
        
        # Blacklist check
        if name.lower() in blacklist:
            await self.add_alert(
                severity="Critical",
                category="Process",
                message=f"Malicious process detected: {name} (PID: {pid})",
                details={
                    "pid": pid,
                    "process_name": name,
                    "path": exe_path,
                    "cpu_percent": cpu_percent,
                    "reason": "Process matches a known malicious tool profile.",
                    "recommendation": "Terminate this process immediately, check parent process and inspect file system."
                }
            )
            return

        # CPU Spike check
        # Skip checking for System Idle Process (PID 0) and System (PID 4) to avoid false positives
        if cpu_percent > 90.0 and pid not in [0, 4] and name.lower() not in ["system idle process", "system"]:
            self.high_cpu_processes[pid] = self.high_cpu_processes.get(pid, 0) + 1
            if self.high_cpu_processes[pid] >= 3:
                # Trigger warning
                self.high_cpu_processes[pid] = 0 # reset
                await self.add_alert(
                    severity="Medium",
                    category="Process",
                    message=f"Anomalous CPU spike detected in process: {name} (PID: {pid})",
                    details={
                        "pid": pid,
                        "process_name": name,
                        "path": exe_path,
                        "cpu_percent": cpu_percent,
                        "reason": "Process is consuming > 90% CPU consecutively.",
                        "recommendation": "Inspect process activity and verify if it's a legitimate workload or a potential miner/cryptor."
                    }
                )
        else:
            if pid in self.high_cpu_processes:
                del self.high_cpu_processes[pid]

# Singleton instance
alert_engine = AlertEngine()
