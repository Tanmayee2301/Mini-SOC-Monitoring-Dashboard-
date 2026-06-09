import os
import re
import asyncio
from datetime import datetime
from alert_engine import alert_engine

SIM_LOG_FILE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "logs", "auth_sim.log"))
LINUX_LOG_FILE = "/var/log/auth.log"

class AuthMonitor:
    def __init__(self):
        self.running = False
        self.task = None
        self.last_positions = {}
        self.SIM_LOG_FILE = SIM_LOG_FILE

    def start(self):
        self.running = True
        self.task = asyncio.create_task(self.run())
        print("AuthMonitor started.")

    def stop(self):
        self.running = False
        if self.task:
            self.task.cancel()
        print("AuthMonitor stopped.")

    async def run(self):
        # Ensure simulated log file exists
        os.makedirs(os.path.dirname(SIM_LOG_FILE), exist_ok=True)
        if not os.path.exists(SIM_LOG_FILE):
            with open(SIM_LOG_FILE, "w") as f:
                f.write(f"{datetime.now().isoformat()} - [SYSTEM] - Log channel initialized\n")

        # Files to monitor
        files_to_watch = [SIM_LOG_FILE]
        if os.path.exists(LINUX_LOG_FILE) and os.access(LINUX_LOG_FILE, os.R_OK):
            files_to_watch.append(LINUX_LOG_FILE)

        # Set initial positions to end of file
        for path in files_to_watch:
            try:
                self.last_positions[path] = os.path.getsize(path)
            except Exception:
                self.last_positions[path] = 0

        while self.running:
            for path in files_to_watch:
                await self.check_file(path)
            await asyncio.sleep(1.0) # Check every second

    async def check_file(self, path: str):
        try:
            current_size = os.path.getsize(path)
            last_pos = self.last_positions.get(path, 0)

            if current_size < last_pos:
                # File was truncated/rotated
                self.last_positions[path] = 0
                last_pos = 0

            if current_size > last_pos:
                with open(path, "r", errors="ignore") as f:
                    f.seek(last_pos)
                    lines = f.readlines()
                    self.last_positions[path] = f.tell()

                    for line in lines:
                        await self.parse_line(line, path)
        except Exception as e:
            # Silently catch file system errors during restarts/rotations
            pass

    async def parse_line(self, line: str, filepath: str):
        line = line.strip()
        if not line:
            return

        # 1. Check for failed logons (Simulated Event format)
        # Format: 2026-05-22T20:00:00 - [FAILED_LOGIN] - User: admin, IP: 192.168.1.100, Reason: Invalid password
        if "[FAILED_LOGIN]" in line:
            user_match = re.search(r"User:\s*([^\s,]+)", line)
            ip_match = re.search(r"IP:\s*([^\s,]+)", line)
            if user_match and ip_match:
                username = user_match.group(1)
                ip = ip_match.group(1)
                await alert_engine.report_failed_login(username, ip)
                await alert_engine.broadcast({
                    "type": "LOG_ENTRY",
                    "data": {
                        "timestamp": datetime.now().isoformat(),
                        "event": "FAILED_LOGIN",
                        "username": username,
                        "ip": ip,
                        "details": line,
                        "source": os.path.basename(filepath)
                    }
                })

        # 2. Check for successful logons (Simulated Event format)
        elif "[SUCCESS_LOGIN]" in line:
            user_match = re.search(r"User:\s*([^\s,]+)", line)
            ip_match = re.search(r"IP:\s*([^\s,]+)", line)
            if user_match and ip_match:
                username = user_match.group(1)
                ip = ip_match.group(1)
                # Success login can be a low alert or log only
                await alert_engine.add_alert(
                    severity="Low",
                    category="Authentication",
                    message=f"Successful login for user '{username}' from IP {ip}",
                    details={"username": username, "ip": ip}
                )
                await alert_engine.broadcast({
                    "type": "LOG_ENTRY",
                    "data": {
                        "timestamp": datetime.now().isoformat(),
                        "event": "SUCCESS_LOGIN",
                        "username": username,
                        "ip": ip,
                        "details": line,
                        "source": os.path.basename(filepath)
                    }
                })

        # 3. Check for standard Linux /var/log/auth.log patterns
        elif "failed password for" in line.lower():
            # e.g., May 22 20:00:00 server sshd[123]: Failed password for root from 192.168.1.10 port 54321 ssh2
            user_match = re.search(r"for\s+invalid\s+user\s+(\S+)", line, re.IGNORECASE)
            if not user_match:
                user_match = re.search(r"for\s+(\S+)\s+from", line, re.IGNORECASE)
            ip_match = re.search(r"from\s+(\S+)", line, re.IGNORECASE)
            
            if user_match and ip_match:
                username = user_match.group(1)
                ip = ip_match.group(1)
                await alert_engine.report_failed_login(username, ip)
                await alert_engine.broadcast({
                    "type": "LOG_ENTRY",
                    "data": {
                        "timestamp": datetime.now().isoformat(),
                        "event": "FAILED_LOGIN",
                        "username": username,
                        "ip": ip,
                        "details": line,
                        "source": "auth.log"
                    }
                })

        # Linux successful ssh login
        elif "accepted publickey for" in line.lower() or "accepted password for" in line.lower():
            user_match = re.search(r"for\s+(\S+)\s+from", line, re.IGNORECASE)
            ip_match = re.search(r"from\s+(\S+)", line, re.IGNORECASE)
            if user_match and ip_match:
                username = user_match.group(1)
                ip = ip_match.group(1)
                await alert_engine.add_alert(
                    severity="Low",
                    category="Authentication",
                    message=f"Successful SSH login for '{username}' from IP {ip}",
                    details={"username": username, "ip": ip}
                )
                await alert_engine.broadcast({
                    "type": "LOG_ENTRY",
                    "data": {
                        "timestamp": datetime.now().isoformat(),
                        "event": "SUCCESS_LOGIN",
                        "username": username,
                        "ip": ip,
                        "details": line,
                        "source": "auth.log"
                    }
                })
