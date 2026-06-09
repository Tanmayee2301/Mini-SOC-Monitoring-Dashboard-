import asyncio
import psutil
from typing import Dict, Any, List
from alert_engine import alert_engine

class ProcessMonitor:
    def __init__(self):
        self.running = False
        self.task = None

    def start(self):
        self.running = True
        self.task = asyncio.create_task(self.run())
        print("ProcessMonitor started.")

    def stop(self):
        self.running = False
        if self.task:
            self.task.cancel()
        print("ProcessMonitor stopped.")

    async def run(self):
        while self.running:
            await self.scan_processes()
            await asyncio.sleep(3.0) # Check every 3 seconds

    async def scan_processes(self) -> List[Dict[str, Any]]:
        process_list = []
        
        # Iterate over processes
        for proc in psutil.process_iter(['pid', 'name', 'status', 'cpu_percent', 'memory_percent', 'exe', 'username']):
            try:
                info = proc.info
                pid = info['pid']
                name = info['name'] or "Unknown"
                status = info['status'] or "running"
                cpu_percent = info['cpu_percent'] or 0.0
                memory_percent = info['memory_percent'] or 0.0
                exe = info['exe'] or ""
                username = info['username'] or "N/A"
                
                # Check metrics for rules
                await alert_engine.report_process_metrics(pid, name, cpu_percent, exe)
                
                # Identify if process is suspicious based on name
                blacklist = ["mimikatz.exe", "nc.exe", "netcat.exe", "miner.exe", "xmrig.exe", "hydra.exe"]
                is_suspicious = name.lower() in blacklist or "temp" in exe.lower() and (".exe" in name.lower() or ".bat" in name.lower())
                
                process_list.append({
                    "pid": pid,
                    "name": name,
                    "status": status,
                    "cpu_percent": cpu_percent,
                    "memory_percent": memory_percent,
                    "exe": exe,
                    "username": username,
                    "is_suspicious": is_suspicious
                })
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                # Ignore system processes we can't inspect
                pass
            except Exception:
                pass
                
        # Sort by CPU usage descending to show active processes
        process_list.sort(key=lambda x: x['cpu_percent'], reverse=True)
        
        # Broadcast top 50 processes
        await alert_engine.broadcast({
            "type": "PROCESS_LIST",
            "data": process_list[:50]
        })
        
        return process_list

    def kill_process(self, pid: int) -> bool:
        """
        Attempts to kill a process by PID.
        """
        try:
            proc = psutil.Process(pid)
            name = proc.name()
            proc.terminate()
            # Wait briefly to confirm termination
            try:
                proc.wait(timeout=2)
            except psutil.TimeoutExpired:
                proc.kill() # Force kill if terminate didn't work
            print(f"Successfully terminated process {name} (PID: {pid})")
            return True
        except (psutil.NoSuchProcess, psutil.AccessDenied) as e:
            print(f"Failed to kill process PID {pid}: {e}")
            return False
        except Exception as e:
            print(f"Unexpected error killing process PID {pid}: {e}")
            return False
