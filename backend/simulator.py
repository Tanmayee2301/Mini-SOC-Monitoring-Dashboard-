import os
import time
import asyncio
from datetime import datetime
from alert_engine import alert_engine

SIM_LOG_FILE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "logs", "auth_sim.log"))
WATCH_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "monitoring", "watch_folder"))

class Simulator:
    def __init__(self):
        pass

    async def simulate_failed_logins(self, username: str, ip: str, count: int = 5):
        """
        Appends failed logins directly to logs/auth_sim.log to verify the tailing parser.
        """
        os.makedirs(os.path.dirname(SIM_LOG_FILE), exist_ok=True)
        
        for i in range(count):
            timestamp = datetime.now().isoformat()
            log_line = f"{timestamp} - [FAILED_LOGIN] - User: {username}, IP: {ip}, Reason: Invalid password credentials (Attempt {i+1}/{count})\n"
            
            with open(SIM_LOG_FILE, "a") as f:
                f.write(log_line)
                
            # Sleep briefly to mimic typing or brute-force speed
            await asyncio.sleep(0.2)
            
        return {"status": "success", "message": f"Appended {count} failed logins for {username} from {ip}"}

    async def simulate_successful_login(self, username: str, ip: str):
        """
        Appends a successful login log.
        """
        os.makedirs(os.path.dirname(SIM_LOG_FILE), exist_ok=True)
        timestamp = datetime.now().isoformat()
        log_line = f"{timestamp} - [SUCCESS_LOGIN] - User: {username}, IP: {ip}, Session: sshd:new\n"
        
        with open(SIM_LOG_FILE, "a") as f:
            f.write(log_line)
            
        return {"status": "success", "message": f"Appended successful login for {username} from {ip}"}

    async def simulate_port_scan(self, remote_ip: str):
        """
        Infects port scan events directly into the alert engine.
        """
        # Trigger connection attempts to 12 different ports (threshold is 10)
        ports = [21, 22, 23, 25, 53, 80, 110, 139, 443, 445, 1433, 3306, 3389, 8080]
        
        for port in ports:
            await alert_engine.report_connection_attempt(remote_ip, port)
            await asyncio.sleep(0.05) # fast scanning
            
        return {"status": "success", "message": f"Simulated port scan from IP {remote_ip} across {len(ports)} ports"}

    async def simulate_usb_event(self, event_type: str, device: str = "F:"):
        """
        Injects a simulated USB insertion/removal.
        """
        if event_type.upper() == "CONNECTED":
            await alert_engine.add_alert(
                severity="Medium",
                category="USB",
                message=f"New USB/External Device connected (SIMULATED): {device}",
                details={
                    "device": device,
                    "mountpoint": device,
                    "file_system": "FAT32",
                    "volume_name": "SECURE_STICK",
                    "simulated": True,
                    "recommendation": "Scan the external drive for malware before copying files. Verify authorization of external media."
                }
            )
            # Broadcast USB connection details
            await alert_engine.broadcast({
                "type": "USB_EVENT",
                "data": {
                    "event": "CONNECTED",
                    "device": device,
                    "mountpoint": device,
                    "file_system": "FAT32",
                    "volume_name": "SECURE_STICK",
                    "simulated": True
                }
            })
        else:
            await alert_engine.add_alert(
                severity="Low",
                category="USB",
                message=f"USB/External Device disconnected (SIMULATED): {device}",
                details={
                    "device": device,
                    "simulated": True
                }
            )
            # Broadcast USB disconnection details
            await alert_engine.broadcast({
                "type": "USB_EVENT",
                "data": {
                    "event": "DISCONNECTED",
                    "device": device,
                    "simulated": True
                }
            })
            
        return {"status": "success", "message": f"Simulated USB {event_type} event"}

    async def simulate_file_modification(self, filename: str, action: str):
        """
        Applies actual filesystem modification inside watch_folder so watchdog triggers it.
        """
        os.makedirs(WATCH_DIR, exist_ok=True)
        filepath = os.path.join(WATCH_DIR, filename)
        
        if action.lower() == "create":
            with open(filepath, "w") as f:
                f.write(f"SecureWatch test file generated at {datetime.now().isoformat()}\n")
            message = f"Created simulated file {filename}"
        elif action.lower() == "modify":
            if os.path.exists(filepath):
                with open(filepath, "a") as f:
                    f.write(f"Simulated file modification at {datetime.now().isoformat()}\n")
                message = f"Modified simulated file {filename}"
            else:
                # Create it first then modify it
                with open(filepath, "w") as f:
                    f.write(f"SecureWatch test file generated at {datetime.now().isoformat()}\n")
                with open(filepath, "a") as f:
                    f.write(f"Simulated file modification at {datetime.now().isoformat()}\n")
                message = f"Created and modified simulated file {filename}"
        elif action.lower() == "delete":
            if os.path.exists(filepath):
                os.remove(filepath)
                message = f"Deleted simulated file {filename}"
            else:
                message = f"File {filename} does not exist to delete."
        else:
            return {"status": "error", "message": f"Unknown action: {action}"}
            
        return {"status": "success", "message": message}

    async def simulate_suspicious_process(self, name: str, pid: int = 9999):
        """
        Directly injects a suspicious process execution alert.
        """
        await alert_engine.add_alert(
            severity="Critical",
            category="Process",
            message=f"Malicious process detected (SIMULATED): {name} (PID: {pid})",
            details={
                "pid": pid,
                "process_name": name,
                "path": f"C:\\Users\\Administrator\\AppData\\Local\\Temp\\{name}",
                "cpu_percent": 88.5,
                "simulated": True,
                "recommendation": "Terminate this process immediately, check parent process and inspect file system."
            }
        )
        return {"status": "success", "message": f"Simulated suspicious process alert for {name}"}

# Singleton instance
simulator = Simulator()
