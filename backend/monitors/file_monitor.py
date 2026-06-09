import os
import asyncio
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler
from alert_engine import alert_engine

WATCH_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "monitoring", "watch_folder"))

class FileIntegrityHandler(FileSystemEventHandler):
    def __init__(self, loop):
        self.loop = loop

    def on_created(self, event):
        if event.is_directory:
            return
        asyncio.run_coroutine_threadsafe(
            self.report_change("Created", event.src_path),
            self.loop
        )

    def on_modified(self, event):
        if event.is_directory:
            return
        asyncio.run_coroutine_threadsafe(
            self.report_change("Modified", event.src_path),
            self.loop
        )

    def on_deleted(self, event):
        if event.is_directory:
            return
        asyncio.run_coroutine_threadsafe(
            self.report_change("Deleted", event.src_path),
            self.loop
        )

    async def report_change(self, operation: str, filepath: str):
        filename = os.path.basename(filepath)
        
        # Ignore temporary files, hidden files, or lock files
        if filename.startswith(".") or filename.endswith(".tmp") or filename.endswith("~"):
            return

        severity = "Medium"
        if operation == "Deleted":
            severity = "High"

        await alert_engine.add_alert(
            severity=severity,
            category="File Integrity",
            message=f"File Integrity Violation: File '{filename}' was {operation.lower()}",
            details={
                "filepath": filepath,
                "operation": operation,
                "filename": filename,
                "recommendation": f"Check file creation permissions. Verify if {filename} is a system critical component."
            }
        )

        # Broadcast update
        await alert_engine.broadcast({
            "type": "FILE_INTEGRITY_EVENT",
            "data": {
                "operation": operation,
                "filepath": filepath,
                "filename": filename
            }
        })


class FileMonitor:
    def __init__(self):
        self.observer = None

    def start(self):
        # Ensure watch directory exists
        os.makedirs(WATCH_DIR, exist_ok=True)
        
        loop = asyncio.get_running_loop()
        event_handler = FileIntegrityHandler(loop)
        
        self.observer = Observer()
        self.observer.schedule(event_handler, path=WATCH_DIR, recursive=True)
        self.observer.start()
        print(f"FileMonitor started watching: {WATCH_DIR}")

    def stop(self):
        if self.observer:
            self.observer.stop()
            self.observer.join()
        print("FileMonitor stopped.")
