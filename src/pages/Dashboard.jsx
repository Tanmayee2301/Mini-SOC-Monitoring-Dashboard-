import React, { useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import { 
  ShieldAlert, 
  Terminal, 
  Cpu, 
  HardDrive, 
  Play, 
  FileCode, 
  Network, 
  ShieldCheck, 
  ShieldAlert as ShieldError,
  AlertOctagon,
  ArrowUpRight,
  ArrowDownLeft
} from 'lucide-react';

const Dashboard = ({ metrics, stats, recentAlerts, wsConnected, triggerSimulation }) => {
  const [simLoading, setSimLoading] = useState({});

  // Formatting helpers
  const formatBytes = (bps) => {
    if (bps === undefined || bps === null) return '0 bps';
    if (bps < 1000) return `${bps.toFixed(0)} bps`;
    if (bps < 1000000) return `${(bps / 1000).toFixed(1)} Kbps`;
    return `${(bps / 1000000).toFixed(1)} Mbps`;
  };

  const handleSimulate = async (type, payload = {}) => {
    setSimLoading(prev => ({ ...prev, [type]: true }));
    try {
      await triggerSimulation(type, payload);
    } catch (e) {
      console.error(e);
    } finally {
      setSimLoading(prev => ({ ...prev, [type]: false }));
    }
  };

  // Convert severity counts to Recharts data
  const severityData = stats ? [
    { name: 'Low', value: stats.severity_counts.Low || 0, color: 'var(--severity-low)' },
    { name: 'Medium', value: stats.severity_counts.Medium || 0, color: 'var(--severity-medium)' },
    { name: 'High', value: stats.severity_counts.High || 0, color: 'var(--severity-high)' },
    { name: 'Critical', value: stats.severity_counts.Critical || 0, color: 'var(--severity-critical)' }
  ] : [];

  // Generate simulated history data for the Network chart
  // This updates live as metrics arrive
  const [networkHistory, setNetworkHistory] = useState([]);
  React.useEffect(() => {
    if (metrics) {
      setNetworkHistory(prev => {
        const next = [...prev, {
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          in: metrics.net_bps_in || 0,
          out: metrics.net_bps_out || 0
        }];
        // Keep last 15 points
        return next.slice(-15);
      });
    }
  }, [metrics]);

  return (
    <div className="page-container">
      {/* 1. System Health Cards */}
      <div className="dashboard-grid" style={{ marginBottom: '1.5rem' }}>
        {/* Alerts Card */}
        <div className="cyber-panel col-3" style={styles.summaryCard}>
          <div style={styles.cardHeader}>
            <ShieldAlert size={20} color="var(--severity-critical)" />
            <span style={styles.cardTitle}>SECURITY ALERTS</span>
          </div>
          <div className="mono" style={styles.cardValue}>
            {stats ? stats.total_alerts : '0'}
          </div>
          <div style={styles.cardFooter}>
            <span style={{ color: 'var(--text-secondary)' }}>Active logged threats</span>
          </div>
        </div>

        {/* CPU Card */}
        <div className="cyber-panel col-3" style={styles.summaryCard}>
          <div style={styles.cardHeader}>
            <Cpu size={20} color="var(--cyber-blue)" />
            <span style={styles.cardTitle}>PROCESSOR LOAD</span>
          </div>
          <div className="mono" style={styles.cardValue}>
            {metrics ? `${metrics.cpu_percent}%` : '0%'}
          </div>
          <div style={styles.cardFooter}>
            <span style={{ color: 'var(--text-secondary)' }}>System load level</span>
          </div>
        </div>

        {/* Removable Drives Card */}
        <div className="cyber-panel col-3" style={styles.summaryCard}>
          <div style={styles.cardHeader}>
            <HardDrive size={20} color="var(--severity-medium)" />
            <span style={styles.cardTitle}>USB DEVICES</span>
          </div>
          <div className="mono" style={styles.cardValue}>
            {stats ? stats.active_usb_drives : '0'}
          </div>
          <div style={styles.cardFooter}>
            <span style={{ color: 'var(--text-secondary)' }}>Mounted removable media</span>
          </div>
        </div>

        {/* Firewall Card */}
        <div className="cyber-panel col-3" style={styles.summaryCard}>
          <div style={styles.cardHeader}>
            {stats && stats.firewall_status.enabled ? (
              <ShieldCheck size={20} color="var(--severity-low)" />
            ) : (
              <ShieldError size={20} color="var(--severity-critical)" />
            )}
            <span style={styles.cardTitle}>SYSTEM FIREWALL</span>
          </div>
          <div 
            className="mono" 
            style={{ 
              ...styles.cardValue, 
              color: stats && stats.firewall_status.enabled ? 'var(--severity-low)' : 'var(--severity-critical)' 
            }}
          >
            {stats && stats.firewall_status.enabled ? 'ACTIVE' : 'DISABLED'}
          </div>
          <div style={styles.cardFooter}>
            <span style={{ color: 'var(--text-secondary)' }}>Network traffic shield</span>
          </div>
        </div>
      </div>

      {/* 2. Main Analytics & Dashboard Graphs */}
      <div className="dashboard-grid" style={{ marginBottom: '1.5rem' }}>
        {/* Network Area Chart */}
        <div className="cyber-panel col-8">
          <div style={styles.panelTitleContainer}>
            <h3 style={styles.panelTitle}>LIVE NETWORK THROUGHPUT</h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              Inbound: {formatBytes(metrics?.net_bps_in)} | Outbound: {formatBytes(metrics?.net_bps_out)}
            </span>
          </div>
          <div style={{ height: '240px', marginTop: '1rem' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={networkHistory.length > 0 ? networkHistory : [{ time: '', in: 0, out: 0 }]}>
                <defs>
                  <linearGradient id="colorIn" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--cyber-blue)" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="var(--cyber-blue)" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorOut" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--severity-high)" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="var(--severity-high)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="time" stroke="var(--text-muted)" fontSize={10} tickLine={false} />
                <YAxis stroke="var(--text-muted)" fontSize={10} tickLine={false} />
                <Tooltip 
                  contentStyle={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', color: '#fff' }}
                  labelStyle={{ color: 'var(--cyber-blue)' }}
                />
                <Area type="monotone" dataKey="in" name="Inbound" stroke="var(--cyber-blue)" fillOpacity={1} fill="url(#colorIn)" />
                <Area type="monotone" dataKey="out" name="Outbound" stroke="var(--severity-high)" fillOpacity={1} fill="url(#colorOut)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Severity Bar Chart */}
        <div className="cyber-panel col-4">
          <h3 style={styles.panelTitle}>SEVERITY DISTRIBUTION</h3>
          <div style={{ height: '240px', marginTop: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {stats && stats.total_alerts > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={severityData} layout="vertical">
                  <XAxis type="number" stroke="var(--text-muted)" fontSize={10} hide />
                  <YAxis dataKey="name" type="category" stroke="var(--text-secondary)" fontSize={10} width={50} />
                  <Tooltip
                    contentStyle={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', color: '#fff' }}
                  />
                  <Bar dataKey="value" name="Alerts Count" radius={3}>
                    {severityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={styles.emptyState}>
                <ShieldCheck size={48} color="var(--severity-low)" style={{ opacity: 0.5, marginBottom: '0.5rem' }} />
                <span>No threat alerts recorded.</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>System health nominal.</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. Simulator Deck and Live Alerts Feed */}
      <div className="dashboard-grid">
        {/* Simulator Panel */}
        <div className="cyber-panel col-6">
          <h3 style={styles.panelTitle}>THREAT SIMULATION DECK</h3>
          <p style={styles.panelDescription}>Inject custom events into the live monitoring pipeline to verify alert thresholds and detection rules.</p>
          
          <div style={styles.simGrid}>
            {/* Brute force simulation */}
            <div style={styles.simRow}>
              <div>
                <span style={styles.simName}>Authentication Brute-Force</span>
                <p style={styles.simDesc}>Injects 5 failed logins sequentially to trigger a Critical Alert.</p>
              </div>
              <button 
                onClick={() => handleSimulate('failed-logins')} 
                disabled={simLoading['failed-logins']}
                className="cyber-button"
                style={{ width: '130px', flexShrink: 0 }}
              >
                <Play size={12} />
                <span>{simLoading['failed-logins'] ? 'RUNNING...' : 'LAUNCH'}</span>
              </button>
            </div>

            {/* Network Port Scan simulation */}
            <div style={styles.simRow}>
              <div>
                <span style={styles.simName}>Port Scan Scanning Attack</span>
                <p style={styles.simDesc}>Connects to 12 distinct ports on the backend to trigger High Severity scan alert.</p>
              </div>
              <button 
                onClick={() => handleSimulate('port-scan')} 
                disabled={simLoading['port-scan']}
                className="cyber-button"
                style={{ width: '130px', flexShrink: 0 }}
              >
                <Network size={12} />
                <span>{simLoading['port-scan'] ? 'RUNNING...' : 'SCAN'}</span>
              </button>
            </div>

            {/* USB Device simulation */}
            <div style={styles.simRow}>
              <div>
                <span style={styles.simName}>USB Partition Mount</span>
                <p style={styles.simDesc}>Simulate external device connection with file system mount parameters.</p>
              </div>
              <button 
                onClick={() => handleSimulate('usb', { event_type: 'CONNECTED', device: 'G:' })} 
                disabled={simLoading['usb']}
                className="cyber-button"
                style={{ width: '130px', flexShrink: 0 }}
              >
                <HardDrive size={12} />
                <span>{simLoading['usb'] ? 'RUNNING...' : 'MOUNT'}</span>
              </button>
            </div>

            {/* File Integrity simulation */}
            <div style={styles.simRow}>
              <div>
                <span style={styles.simName}>File Modification / Intrusion</span>
                <p style={styles.simDesc}>Creates and deletes a test file in the monitored watch folder.</p>
              </div>
              <button 
                onClick={() => handleSimulate('file', { filename: 'unauthorized_shell.bat', action: 'create' })} 
                disabled={simLoading['file']}
                className="cyber-button"
                style={{ width: '130px', flexShrink: 0 }}
              >
                <FileCode size={12} />
                <span>{simLoading['file'] ? 'RUNNING...' : 'MODIFY'}</span>
              </button>
            </div>
            
            {/* Suspicious Process simulation */}
            <div style={styles.simRow} style={{ ...styles.simRow, borderBottom: 'none' }}>
              <div>
                <span style={styles.simName}>Malware miner.exe Spawn</span>
                <p style={styles.simDesc}>Simulates a cryptominer running in background with blacklisted name details.</p>
              </div>
              <button 
                onClick={() => handleSimulate('process', { name: 'miner.exe', pid: 7710 })} 
                disabled={simLoading['process']}
                className="cyber-button"
                style={{ width: '130px', flexShrink: 0 }}
              >
                <Terminal size={12} />
                <span>{simLoading['process'] ? 'RUNNING...' : 'SPAWN'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Live Alerts Feed */}
        <div className="cyber-panel col-6">
          <h3 style={styles.panelTitle}>LIVE RADAR EVENT STREAM</h3>
          <p style={styles.panelDescription}>Recent alerts logged by the rule engine, updated in real time via WebSockets.</p>
          
          <div style={styles.alertsContainer}>
            {recentAlerts && recentAlerts.length > 0 ? (
              recentAlerts.slice(0, 5).map((alert) => (
                <div 
                  key={alert.id} 
                  style={{ 
                    ...styles.alertFeedItem, 
                    borderLeftColor: alert.severity === 'Critical' ? 'var(--severity-critical)' :
                                     alert.severity === 'High' ? 'var(--severity-high)' :
                                     alert.severity === 'Medium' ? 'var(--severity-medium)' : 'var(--severity-low)'
                  }}
                >
                  <div style={styles.alertFeedHeader}>
                    <span className="badge" className={`badge badge-${alert.severity.toLowerCase()}`}>
                      {alert.severity}
                    </span>
                    <span style={styles.alertFeedCategory}>{alert.category}</span>
                    <span className="mono" style={styles.alertFeedTime}>
                      {new Date(alert.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <div style={styles.alertFeedMessage}>
                    {alert.message}
                  </div>
                </div>
              ))
            ) : (
              <div style={styles.emptyState}>
                <ShieldCheck size={48} color="var(--severity-low)" style={{ opacity: 0.5, marginBottom: '0.5rem' }} />
                <span>No active events on the dashboard feed.</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Launch simulations on the left to see alerts.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const styles = {
  summaryCard: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    height: '130px',
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  cardTitle: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
    fontWeight: 'bold',
    letterSpacing: '0.05em',
  },
  cardValue: {
    fontSize: '2rem',
    fontWeight: 'bold',
    color: '#ffffff',
    lineHeight: '1.2',
    margin: '0.35rem 0',
  },
  cardFooter: {
    fontSize: '0.7rem',
  },
  panelTitleContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  panelTitle: {
    fontSize: '1rem',
    fontWeight: 'bold',
    color: 'var(--cyber-blue)',
    letterSpacing: '0.05em',
    textTransform: 'uppercase',
  },
  panelDescription: {
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    marginTop: '0.2rem',
    marginBottom: '1rem',
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    color: 'var(--text-secondary)',
    textAlign: 'center',
  },
  simGrid: {
    display: 'flex',
    flexDirection: 'column',
  },
  simRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0.65rem 0',
    borderBottom: '1px solid var(--border-muted)',
    gap: '1.5rem',
  },
  simName: {
    fontSize: '0.85rem',
    fontWeight: 'bold',
    color: '#ffffff',
  },
  simDesc: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
    marginTop: '2px',
  },
  alertsContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.6rem',
    overflowY: 'auto',
    maxHeight: '340px',
  },
  alertFeedItem: {
    background: 'rgba(16, 26, 47, 0.4)',
    borderLeft: '4px solid #fff',
    borderTop: '1px solid var(--border-muted)',
    borderRight: '1px solid var(--border-muted)',
    borderBottom: '1px solid var(--border-muted)',
    borderRadius: '0 4px 4px 0',
    padding: '0.75rem',
  },
  alertFeedHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    marginBottom: '0.3rem',
  },
  alertFeedCategory: {
    fontSize: '0.75rem',
    fontWeight: 'bold',
    color: 'var(--text-secondary)',
  },
  alertFeedTime: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    marginLeft: 'auto',
  },
  alertFeedMessage: {
    fontSize: '0.825rem',
    color: '#ffffff',
  }
};

export default Dashboard;
