import React, { useState, useEffect, useRef } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './pages/Dashboard';
import Alerts from './pages/Alerts';
import Network from './pages/Network';
import UsbActivity from './pages/UsbActivity';
import FileIntegrity from './pages/FileIntegrity';
import ProcessMonitor from './pages/ProcessMonitor';
import LogAnalysis from './pages/LogAnalysis';
import FirewallStatus from './pages/FirewallStatus';
import Settings from './pages/Settings';
import { AlertTriangle, ShieldCheck, HardDrive, FileWarning, Cpu, Terminal, Flame, Info } from 'lucide-react';

const BACKEND_URL = 'http://localhost:8000';
const WS_URL = 'ws://localhost:8000/ws/live';

const App = () => {
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [wsConnected, setWsConnected] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [stats, setStats] = useState(null);
  const [netStats, setNetStats] = useState(null);
  const [usbDrives, setUsbDrives] = useState([]);
  const [processes, setProcesses] = useState([]);
  const [rawLogs, setRawLogs] = useState([]);
  const [logStream, setLogStream] = useState(null);
  const [toasts, setToasts] = useState([]);
  
  // Load settings from LocalStorage
  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem('securewatch_settings');
    return saved ? JSON.parse(saved) : {
      bruteForceLimit: 5,
      cpuAlertLimit: 90,
      enableSound: true,
      enableNotifications: true,
      watchDirectory: 'monitoring/watch_folder/'
    };
  });

  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);

  // Web Audio Synth Beep Generator
  const playBeep = (severity) => {
    if (!settings.enableSound) return;
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      let frequency = 440;
      let duration = 0.15;
      let type = 'sine';
      
      if (severity === 'Critical') {
        frequency = 880;
        duration = 0.35;
        type = 'sawtooth';
      } else if (severity === 'High') {
        frequency = 659.25; // E5
        duration = 0.25;
        type = 'triangle';
      } else if (severity === 'Medium') {
        frequency = 554.37; // C#5
        duration = 0.2;
        type = 'sine';
      }
      
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      
      gainNode.gain.setValueAtTime(0.12, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + duration);
    } catch (e) {
      console.warn("Audio Beep blocked by browser user gesture policies:", e);
    }
  };

  // Add a toast notification helper
  const showToast = (alert) => {
    if (!settings.enableNotifications) return;
    
    // Add to toasts list
    const newToast = {
      id: alert.id || Math.random().toString(),
      severity: alert.severity,
      category: alert.category,
      message: alert.message
    };
    
    setToasts(prev => [newToast, ...prev].slice(0, 4));
    
    // Auto remove after 5 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== newToast.id));
    }, 5000);
  };

  // Connect WebSockets
  const connectWebSocket = () => {
    if (wsRef.current) {
      wsRef.current.close();
    }

    console.log("Attempting WebSocket link to SecureWatch Server...");
    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log("WebSocket connection established.");
      setWsConnected(true);
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      // Populate state immediately
      fetchInitialTelemetry();
    };

    ws.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        const { type, data } = payload;
        
        switch (type) {
          case 'INIT_STATE':
            setAlerts(data.alerts);
            setStats(prev => ({
              ...prev,
              total_alerts: data.alerts.length,
              active_usb_drives: data.usb_drives.length,
              firewall_status: data.firewall,
              severity_counts: calculateSeverityCounts(data.alerts)
            }));
            setMetrics(data.metrics);
            break;
            
          case 'NEW_ALERT':
            // Add alert to top
            setAlerts(prev => [data, ...prev]);
            // Increment statistics counts
            setStats(prev => {
              if (!prev) return null;
              const newCounts = { ...prev.severity_counts };
              newCounts[data.severity] = (newCounts[data.severity] || 0) + 1;
              return {
                ...prev,
                total_alerts: prev.total_alerts + 1,
                severity_counts: newCounts
              };
            });
            // Trigger UI notifications & warning sound
            showToast(data);
            playBeep(data.severity);
            break;

          case 'NETWORK_CONNECTIONS':
            setNetStats(data);
            // Append throughput metrics
            setMetrics(prev => prev ? {
              ...prev,
              net_bps_in: data.bps_in,
              net_bps_out: data.bps_out
            } : null);
            break;
            
          case 'USB_ACTIVE_LIST':
            setUsbDrives(data);
            setStats(prev => prev ? { ...prev, active_usb_drives: data.length } : null);
            break;
            
          case 'PROCESS_LIST':
            setProcesses(data);
            break;
            
          case 'FIREWALL_STATUS':
            setStats(prev => prev ? { ...prev, firewall_status: data } : null);
            break;
            
          case 'LOG_ENTRY':
            setLogStream(data);
            setRawLogs(prev => [...prev, data.details].slice(-100)); // cap in-memory raw log lines to 100
            break;

          case 'ALERTS_CLEARED':
            setAlerts([]);
            setStats(prev => prev ? {
              ...prev,
              total_alerts: 0,
              severity_counts: { Low: 0, Medium: 0, High: 0, Critical: 0 }
            } : null);
            break;
            
          default:
            break;
        }
      } catch (e) {
        console.error("Error parsing WebSocket payload:", e);
      }
    };

    ws.onclose = () => {
      console.warn("WebSocket link disconnected. Reconnecting in 3s...");
      setWsConnected(false);
      reconnectTimeoutRef.current = setTimeout(connectWebSocket, 3000);
    };

    ws.onerror = (e) => {
      console.error("WebSocket socket error:", e);
      ws.close();
    };
  };

  // Helper to re-aggregate severities on init
  const calculateSeverityCounts = (alertList) => {
    const counts = { Low: 0, Medium: 0, High: 0, Critical: 0 };
    alertList.forEach(a => {
      const s = a.severity;
      if (s in counts) counts[s]++;
    });
    return counts;
  };

  // REST Fallback requests
  const fetchInitialTelemetry = async () => {
    try {
      // 1. Dashboard summary
      const dashRes = await fetch(`${BACKEND_URL}/api/dashboard`);
      const dashData = await dashRes.json();
      setAlerts(dashData.recent_alerts);
      setMetrics(dashData.metrics);
      setStats(dashData.stats);
      
      // 2. Fetch processes
      const procRes = await fetch(`${BACKEND_URL}/api/processes`);
      const procData = await procRes.json();
      setProcesses(procData);

      // 3. Fetch simulated log tail
      const logRes = await fetch(`${BACKEND_URL}/api/logs/auth?lines_count=60`);
      const logData = await logRes.json();
      setRawLogs(logData.logs || []);
    } catch (e) {
      console.error("REST API fallback retrieval failed:", e);
    }
  };

  useEffect(() => {
    connectWebSocket();
    // Refresh processes periodically via REST if needed or let socket drive it
    const procInterval = setInterval(async () => {
      if (!wsConnected) {
        fetchInitialTelemetry();
      }
    }, 10000);

    return () => {
      clearInterval(procInterval);
      if (wsRef.current) wsRef.current.close();
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
    };
  }, []);

  // --- ACTIONS ---
  
  const handleClearAlerts = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/alerts/clear`, { method: 'POST' });
      const data = await res.json();
      if (data.status === 'success') {
        setAlerts([]);
      }
    } catch (e) {
      console.error("Failed to clear alerts:", e);
    }
  };

  const handleToggleFirewall = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/firewall/toggle`, { method: 'POST' });
      const data = await res.json();
      if (data.status === 'success') {
        setStats(prev => prev ? { ...prev, firewall_status: data.data } : null);
      }
    } catch (e) {
      console.error("Failed to toggle firewall:", e);
    }
  };

  const handleKillProcess = async (pid) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/processes/kill/${pid}`, { method: 'POST' });
      if (res.ok) {
        // Refetch processes
        const procRes = await fetch(`${BACKEND_URL}/api/processes`);
        const procData = await procRes.json();
        setProcesses(procData);
        return true;
      }
      return false;
    } catch (e) {
      console.error(`Failed to kill process PID ${pid}:`, e);
      return false;
    }
  };

  const triggerSimulation = async (type, payload) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/simulate/${type}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      console.error(`Simulation trigger for ${type} failed:`, e);
      throw e;
    }
  };

  const handleSaveSettings = (newSettings) => {
    setSettings(newSettings);
    localStorage.setItem('securewatch_settings', JSON.stringify(newSettings));
  };

  const handleManualRefreshProcesses = async () => {
    try {
      const procRes = await fetch(`${BACKEND_URL}/api/processes`);
      const procData = await procRes.json();
      setProcesses(procData);
    } catch (e) {
      console.error(e);
    }
  };

  // Render current active page
  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return (
          <Dashboard 
            metrics={metrics}
            stats={stats}
            recentAlerts={alerts}
            wsConnected={wsConnected}
            triggerSimulation={triggerSimulation}
          />
        );
      case 'alerts':
        return (
          <Alerts 
            alerts={alerts}
            onClearAlerts={handleClearAlerts}
          />
        );
      case 'network':
        return (
          <Network 
            netStats={netStats}
            metrics={metrics}
          />
        );
      case 'usb':
        return (
          <UsbActivity 
            usbDrives={usbDrives}
            alerts={alerts}
            triggerSimulation={triggerSimulation}
          />
        );
      case 'file-integrity':
        return (
          <FileIntegrity 
            alerts={alerts}
            triggerSimulation={triggerSimulation}
          />
        );
      case 'processes':
        return (
          <ProcessMonitor 
            processes={processes}
            onKillProcess={handleKillProcess}
            refreshProcesses={handleManualRefreshProcesses}
          />
        );
      case 'logs':
        return (
          <LogAnalysis 
            initialLogs={rawLogs}
            logStream={logStream}
            triggerSimulation={triggerSimulation}
          />
        );
      case 'firewall':
        return (
          <FirewallStatus 
            firewallData={stats?.firewall_status}
            onToggleFirewall={handleToggleFirewall}
            wsConnected={wsConnected}
          />
        );
      case 'settings':
        return (
          <Settings 
            thresholdSettings={settings}
            onSaveSettings={handleSaveSettings}
          />
        );
      default:
        return <div className="page-container">Page not found</div>;
    }
  };

  // Helper to resolve title strings
  const getPageTitle = () => {
    switch (currentPage) {
      case 'dashboard': return 'Threat Operations Command';
      case 'alerts': return 'Alert History Audit logs';
      case 'network': return 'Network Socket Analyzer';
      case 'usb': return 'USB Mount Protection';
      case 'file-integrity': return 'FIM File Integrity System';
      case 'processes': return 'Active Task Process monitor';
      case 'logs': return 'Log Terminal Parser';
      case 'firewall': return 'Firewall Profile Status';
      case 'settings': return 'System Configurations';
      default: return 'SecureWatch Console';
    }
  };

  const getToastIcon = (category) => {
    switch (category) {
      case 'Authentication': return <Terminal size={18} color="var(--cyber-blue)" />;
      case 'Network': return <Info size={18} color="var(--severity-high)" />;
      case 'USB': return <HardDrive size={18} color="var(--severity-medium)" />;
      case 'File Integrity': return <FileWarning size={18} color="var(--severity-critical)" />;
      case 'Process': return <Cpu size={18} color="var(--severity-critical)" />;
      case 'Firewall': return <Flame size={18} color="var(--severity-critical)" />;
      default: return <AlertTriangle size={18} color="var(--cyber-blue)" />;
    }
  };

  return (
    <div className="app-container">
      {/* 1. Sidebar Nav */}
      <Sidebar 
        currentPage={currentPage} 
        setCurrentPage={setCurrentPage} 
        wsConnected={wsConnected}
        alertsCount={alerts.filter(a => a.severity === 'Critical' || a.severity === 'High').length}
      />

      {/* 2. Main Page Display Panel */}
      <div className="main-content">
        <Header 
          pageTitle={getPageTitle()} 
          metrics={metrics}
          stats={stats}
          onClearAlerts={handleClearAlerts}
        />
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {renderPage()}
        </div>
      </div>

      {/* 3. Toast Notifications Overlay */}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast-${toast.severity}`}>
            <div style={{ flexShrink: 0, marginTop: '2px' }}>
              {getToastIcon(toast.category)}
            </div>
            <div>
              <span className="mono" style={{ fontSize: '0.7rem', fontWeight: 'bold', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase' }}>
                {toast.category} alert
              </span>
              <p style={{ fontSize: '0.8rem', color: '#ffffff', marginTop: '2px', lineHeight: '1.3' }}>
                {toast.message}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default App;
