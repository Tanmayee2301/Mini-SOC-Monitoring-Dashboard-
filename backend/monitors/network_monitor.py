import asyncio
import psutil
from datetime import datetime
from typing import Dict, Any, List
from alert_engine import alert_engine

class NetworkMonitor:
    def __init__(self):
        self.running = False
        self.task = None
        self.prev_io = None
        self.prev_time = None
        self.current_bps_in = 0.0
        self.current_bps_out = 0.0
        self.process_name_cache: Dict[int, str] = {}

    def start(self):
        self.running = True
        self.task = asyncio.create_task(self.run())
        print("NetworkMonitor started.")

    def stop(self):
        self.running = False
        if self.task:
            self.task.cancel()
        print("NetworkMonitor stopped.")

    async def run(self):
        # Initialize IO Counters
        try:
            self.prev_io = psutil.net_io_counters()
            self.prev_time = datetime.now()
        except Exception:
            self.prev_io = None
            self.prev_time = None

        while self.running:
            await self.poll_bandwidth()
            await self.check_connections()
            await asyncio.sleep(2.0) # Check every 2 seconds

    async def poll_bandwidth(self):
        try:
            now_io = psutil.net_io_counters()
            now_time = datetime.now()
            
            if self.prev_io and self.prev_time:
                duration = (now_time - self.prev_time).total_seconds()
                if duration > 0:
                    bytes_sent = now_io.bytes_sent - self.prev_io.bytes_sent
                    bytes_recv = now_io.bytes_recv - self.prev_io.bytes_recv
                    self.current_bps_out = (bytes_sent * 8) / duration # bits per second
                    self.current_bps_in = (bytes_recv * 8) / duration
                    
                    # If traffic is unusually high (e.g. > 100 MB/s or customized threshold), log warning
                    # Let's say if total rate exceeds 800 Mbps (100 MB/s), raise medium alert
                    total_mbps = (self.current_bps_in + self.current_bps_out) / 1_000_000
                    if total_mbps > 500.0: # 500 Mbps threshold
                        await alert_engine.add_alert(
                            severity="High",
                            category="Network",
                            message=f"High network traffic spike detected: {total_mbps:.1f} Mbps",
                            details={
                                "mbps_in": self.current_bps_in / 1_000_000,
                                "mbps_out": self.current_bps_out / 1_000_000,
                                "total_mbps": total_mbps,
                                "recommendation": "Identify the process consuming bandwidth and verify if it is an authorized data transfer."
                            }
                        )
            
            self.prev_io = now_io
            self.prev_time = now_time
        except Exception as e:
            # IO counters could be blocked or unavailable on some environments
            self.current_bps_in = 0.0
            self.current_bps_out = 0.0

    def get_process_name(self, pid: int) -> str:
        if pid == 0:
            return "System Idle Process"
        if pid in self.process_name_cache:
            return self.process_name_cache[pid]
        try:
            proc = psutil.Process(pid)
            name = proc.name()
            self.process_name_cache[pid] = name
            return name
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            return "Unknown"
        except Exception:
            return "Unknown"

    async def check_connections(self) -> List[Dict[str, Any]]:
        connections_data = []
        try:
            # Get connections
            conns = psutil.net_connections(kind='inet')
            for conn in conns:
                # Resolve address details
                local_ip = conn.laddr.ip if conn.laddr else ""
                local_port = conn.laddr.port if conn.laddr else 0
                remote_ip = conn.raddr.ip if conn.raddr else ""
                remote_port = conn.raddr.port if conn.raddr else 0
                
                # Check for suspicious port scans
                # Filter out standard localhost and empty remote IPs
                if remote_ip and remote_ip not in ("127.0.0.1", "::1", "0.0.0.0"):
                    # Report network attempt to rule engine
                    await alert_engine.report_connection_attempt(remote_ip, local_port)

                # Collect connection detail
                proc_name = self.get_process_name(conn.pid) if conn.pid else "System"
                connections_data.append({
                    "fd": conn.fd,
                    "family": str(conn.family),
                    "type": "TCP" if conn.type == 1 else "UDP" if conn.type == 2 else str(conn.type),
                    "local_ip": local_ip,
                    "local_port": local_port,
                    "remote_ip": remote_ip,
                    "remote_port": remote_port,
                    "status": conn.status,
                    "pid": conn.pid,
                    "process_name": proc_name
                })
        except Exception as e:
            # Net connections can fail due to lack of administrative permissions in certain OS configurations
            # If so, return an empty list or mock list of connections
            pass
            
        # Periodically push connections to websocket
        # Limit to top 40 connections to avoid flooding the websocket
        await alert_engine.broadcast({
            "type": "NETWORK_CONNECTIONS",
            "data": {
                "bps_in": self.current_bps_in,
                "bps_out": self.current_bps_out,
                "connections": connections_data[:40]
            }
        })
        
        return connections_data
