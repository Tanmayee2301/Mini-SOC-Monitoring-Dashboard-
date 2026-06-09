import asyncio
import psutil
from alert_engine import alert_engine

class UsbMonitor:
    def __init__(self):
        self.running = False
        self.task = None
        self.known_drives = set()

    def start(self):
        self.running = True
        self.task = asyncio.create_task(self.run())
        print("UsbMonitor started.")

    def stop(self):
        self.running = False
        if self.task:
            self.task.cancel()
        print("UsbMonitor stopped.")

    async def run(self):
        # Establish initial baseline
        self.known_drives = self.get_current_drives()
        
        while self.running:
            await self.check_drives()
            await asyncio.sleep(2.0) # Check every 2 seconds

    def get_current_drives(self) -> set:
        drives = set()
        try:
            partitions = psutil.disk_partitions(all=True)
            for p in partitions:
                # Include device path/letter
                if p.device:
                    drives.add(p.device)
        except Exception as e:
            # Silently fail if partitions call is blocked
            pass
        return drives

    async def check_drives(self):
        current = self.get_current_drives()
        
        # Detect new drives
        added = current - self.known_drives
        # Detect removed drives
        removed = self.known_drives - current
        
        for drive in added:
            # Try to get more info (removable, type, mountpoint)
            label = "External Volume"
            fstype = "Unknown"
            mountpoint = drive
            
            try:
                partitions = psutil.disk_partitions(all=True)
                for p in partitions:
                    if p.device == drive:
                        fstype = p.fstype
                        mountpoint = p.mountpoint
                        # Check if removable drive (typical USB)
                        is_removable = "removable" in p.opts.lower() or "cdrom" in p.opts.lower()
            except Exception:
                pass
                
            await alert_engine.add_alert(
                severity="Medium",
                category="USB",
                message=f"New USB/External Device connected: {drive}",
                details={
                    "device": drive,
                    "mountpoint": mountpoint,
                    "file_system": fstype,
                    "recommendation": "Scan the external drive for malware before copying files. Verify authorization of external media."
                }
            )
            
            # Broadcast update
            await alert_engine.broadcast({
                "type": "USB_EVENT",
                "data": {
                    "event": "CONNECTED",
                    "device": drive,
                    "mountpoint": mountpoint,
                    "file_system": fstype
                }
            })

        for drive in removed:
            await alert_engine.add_alert(
                severity="Low",
                category="USB",
                message=f"USB/External Device disconnected: {drive}",
                details={
                    "device": drive
                }
            )
            # Broadcast update
            await alert_engine.broadcast({
                "type": "USB_EVENT",
                "data": {
                    "event": "DISCONNECTED",
                    "device": drive
                }
            })
            
        self.known_drives = current
        
        # Periodically push active USB list to WebSocket
        drives_list = []
        try:
            partitions = psutil.disk_partitions(all=True)
            for p in partitions:
                # Guess if removable
                is_removable = "removable" in p.opts.lower() if p.opts else False
                if is_removable or (p.mountpoint and ('E:' in p.device or 'F:' in p.device or 'G:' in p.device)):
                    drives_list.append({
                        "device": p.device,
                        "mountpoint": p.mountpoint,
                        "fstype": p.fstype,
                        "opts": p.opts
                    })
        except Exception:
            pass
            
        await alert_engine.broadcast({
            "type": "USB_ACTIVE_LIST",
            "data": drives_list
        })
