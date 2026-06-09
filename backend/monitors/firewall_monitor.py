import os
import subprocess
import asyncio
from alert_engine import alert_engine

class FirewallMonitor:
    def __init__(self):
        self.running = False
        self.task = None
        self.last_status = None
        self.simulated_enabled = True # For toggling via settings if needed

    def start(self):
        self.running = True
        self.task = asyncio.create_task(self.run())
        print("FirewallMonitor started.")

    def stop(self):
        self.running = False
        if self.task:
            self.task.cancel()
        print("FirewallMonitor stopped.")

    async def run(self):
        while self.running:
            await self.check_firewall()
            await asyncio.sleep(5.0) # Check firewall every 5 seconds

    async def check_firewall(self) -> dict:
        status = {
            "enabled": True,
            "domain_profile": "ON",
            "private_profile": "ON",
            "public_profile": "ON",
            "raw_output": "",
            "os": "Windows" if os.name == 'nt' else "Linux/Unix"
        }

        # Check simulation status first
        if not self.simulated_enabled:
            status["enabled"] = False
            status["domain_profile"] = "OFF"
            status["private_profile"] = "OFF"
            status["public_profile"] = "OFF"
            status["raw_output"] = "Simulated Firewall Disabled state."
            
            # Send alert
            await self.trigger_firewall_alert(status)
            await alert_engine.broadcast({"type": "FIREWALL_STATUS", "data": status})
            return status

        if os.name == 'nt':
            try:
                # Run netsh command asynchronously
                proc = await asyncio.create_subprocess_exec(
                    'netsh', 'advfirewall', 'show', 'allprofiles', 'state',
                    stdout=subprocess.PIPE, stderr=subprocess.PIPE
                )
                stdout, stderr = await proc.communicate()
                output = stdout.decode('gbk', errors='ignore') # Win command output in local codepage (gbk/utf-8/cp1252)
                status["raw_output"] = output
                
                # Parse output
                domain_state = "ON"
                private_state = "ON"
                public_state = "ON"
                
                # Basic parsing via lines
                lines = output.splitlines()
                current_profile = None
                for line in lines:
                    line = line.strip()
                    if "Domain Profile" in line:
                        current_profile = "domain"
                    elif "Private Profile" in line:
                        current_profile = "private"
                    elif "Public Profile" in line:
                        current_profile = "public"
                    elif "State" in line and current_profile:
                        # Extract ON or OFF
                        state_val = line.split()[-1].upper()
                        if current_profile == "domain":
                            domain_state = state_val
                        elif current_profile == "private":
                            private_state = state_val
                        elif current_profile == "public":
                            public_state = state_val

                status["domain_profile"] = domain_state
                status["private_profile"] = private_state
                status["public_profile"] = public_state
                
                # If any profile is OFF, flag as disabled
                if "OFF" in [domain_state, private_state, public_state]:
                    status["enabled"] = False
                    
            except Exception as e:
                # Subprocess error, fallback
                status["enabled"] = self.simulated_enabled
                status["raw_output"] = f"Error reading firewall: {str(e)}"
        else:
            # Linux parsing (UFW)
            try:
                proc = await asyncio.create_subprocess_exec(
                    'ufw', 'status',
                    stdout=subprocess.PIPE, stderr=subprocess.PIPE
                )
                stdout, stderr = await proc.communicate()
                output = stdout.decode('utf-8', errors='ignore')
                status["raw_output"] = output
                
                if "Status: active" in output or "active" in output.lower():
                    status["enabled"] = True
                    status["domain_profile"] = "ON"
                    status["private_profile"] = "ON"
                    status["public_profile"] = "ON"
                else:
                    status["enabled"] = False
                    status["domain_profile"] = "OFF"
                    status["private_profile"] = "OFF"
                    status["public_profile"] = "OFF"
            except Exception as e:
                status["enabled"] = self.simulated_enabled
                status["raw_output"] = f"UFW not installed or permission denied. Fallback state: {self.simulated_enabled}"

        # Trigger alert if transitioned to disabled
        if not status["enabled"] and self.last_status != False:
            await self.trigger_firewall_alert(status)

        self.last_status = status["enabled"]
        
        # Broadcast firewall status
        await alert_engine.broadcast({
            "type": "FIREWALL_STATUS",
            "data": status
        })
        
        return status

    async def trigger_firewall_alert(self, status: dict):
        await alert_engine.add_alert(
            severity="High",
            category="Firewall",
            message="Security Alert: System Firewall is Disabled!",
            details={
                "domain_profile": status["domain_profile"],
                "private_profile": status["private_profile"],
                "public_profile": status["public_profile"],
                "os": status["os"],
                "recommendation": "Turn the firewall profile status ON immediately to prevent unauthorized remote connections."
            }
        )
