import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  LayoutDashboard, 
  AlertTriangle, 
  Activity, 
  Usb, 
  FileWarning, 
  Cpu, 
  Terminal, 
  Flame, 
  Settings, 
  Clock, 
  Wifi, 
  WifiOff 
} from 'lucide-react';

const Sidebar = ({ currentPage, setCurrentPage, wsConnected, alertsCount }) => {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'alerts', label: 'Alerts Center', icon: AlertTriangle, badge: alertsCount },
    { id: 'network', label: 'Network Monitor', icon: Activity },
    { id: 'usb', label: 'USB Activity', icon: Usb },
    { id: 'file-integrity', label: 'File Integrity', icon: FileWarning },
    { id: 'processes', label: 'Process Monitor', icon: Cpu },
    { id: 'logs', label: 'Log Analysis', icon: Terminal },
    { id: 'firewall', label: 'Firewall Status', icon: Flame },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const formatClock = (date, useUTC = false) => {
    const options = {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZone: useUTC ? 'UTC' : undefined
    };
    return new Intl.DateTimeFormat('en-US', options).format(date);
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' });
  };

  return (
    <aside style={styles.sidebar}>
      {/* Brand Header */}
      <div style={styles.brand}>
        <Shield size={24} color="var(--cyber-blue)" style={{ filter: 'drop-shadow(0 0 5px var(--cyber-blue-glow))' }} />
        <span style={styles.brandText}>SECURE<span style={{ color: 'var(--cyber-blue)' }}>WATCH</span></span>
        <span className={`blink-dot ${wsConnected ? 'active' : 'alert'}`} style={{ marginLeft: 'auto' }}></span>
      </div>

      {/* Nav Menu */}
      <nav style={styles.nav}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentPage(item.id)}
              style={{
                ...styles.navButton,
                ...(isActive ? styles.navButtonActive : {}),
              }}
            >
              <Icon size={18} color={isActive ? 'var(--cyber-blue)' : 'var(--text-secondary)'} />
              <span style={{ fontSize: '0.9rem' }}>{item.label}</span>
              {item.badge > 0 && (
                <span style={styles.badge}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Connection & Time Widget */}
      <div style={styles.footer}>
        {/* Connection status */}
        <div style={styles.statusRow}>
          {wsConnected ? (
            <>
              <Wifi size={14} color="var(--severity-low)" />
              <span style={{ color: 'var(--severity-low)', fontSize: '0.75rem', fontWeight: 600 }}>MONITOR ONLINE</span>
            </>
          ) : (
            <>
              <WifiOff size={14} color="var(--severity-critical)" />
              <span style={{ color: 'var(--severity-critical)', fontSize: '0.75rem', fontWeight: 600 }}>MONITOR OFFLINE</span>
            </>
          )}
        </div>

        {/* System Time clock */}
        <div style={styles.clockWidget}>
          <div style={styles.clockHeader}>
            <Clock size={12} color="var(--text-secondary)" />
            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>SYSTEM CLOCK</span>
          </div>
          
          <div className="mono" style={styles.timeText}>
            {formatClock(time)} <span style={styles.timeLabel}>LCL</span>
          </div>
          <div className="mono" style={styles.timeTextUtc}>
            {formatClock(time, true)} <span style={styles.timeLabel}>UTC</span>
          </div>
          <div style={styles.dateText}>
            {formatDate(time)}
          </div>
        </div>
      </div>
    </aside>
  );
};

const styles = {
  sidebar: {
    width: '240px',
    backgroundColor: 'var(--bg-sidebar)',
    borderRight: '1px solid var(--border-color)',
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    padding: '1.25rem 0',
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0 1.25rem 1.25rem 1.25rem',
    borderBottom: '1px solid var(--border-muted)',
    marginBottom: '1rem',
  },
  brandText: {
    fontFamily: 'var(--font-sans)',
    fontWeight: '700',
    fontSize: '1.2rem',
    letterSpacing: '0.05em',
  },
  nav: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
    padding: '0 0.75rem',
    flex: 1,
    overflowY: 'auto',
  },
  navButton: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    display: 'flex',
    alignItems: 'center',
    gap: '0.85rem',
    padding: '0.75rem 1rem',
    borderRadius: '4px',
    cursor: 'pointer',
    textAlign: 'left',
    width: '100%',
    transition: 'var(--transition-smooth)',
  },
  navButtonActive: {
    background: 'rgba(0, 240, 255, 0.08)',
    color: '#ffffff',
    borderLeft: '3px solid var(--cyber-blue)',
    borderRadius: '0 4px 4px 0',
    paddingLeft: 'calc(1rem - 3px)',
  },
  badge: {
    marginLeft: 'auto',
    backgroundColor: 'var(--severity-critical)',
    color: '#ffffff',
    fontSize: '0.7rem',
    fontWeight: '700',
    padding: '0.1rem 0.4rem',
    borderRadius: '10px',
    fontFamily: 'var(--font-mono)',
  },
  footer: {
    padding: '1rem 1.25rem 0 1.25rem',
    borderTop: '1px solid var(--border-muted)',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.85rem',
  },
  statusRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  clockWidget: {
    background: 'rgba(16, 26, 47, 0.4)',
    border: '1px solid var(--border-muted)',
    borderRadius: '4px',
    padding: '0.6rem 0.75rem',
  },
  clockHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    marginBottom: '0.4rem',
  },
  timeText: {
    fontSize: '1.05rem',
    color: 'var(--cyber-blue)',
    fontWeight: 'bold',
    lineHeight: '1.2',
  },
  timeTextUtc: {
    fontSize: '0.85rem',
    color: 'var(--text-secondary)',
    lineHeight: '1.2',
  },
  timeLabel: {
    fontSize: '0.65rem',
    color: 'var(--text-muted)',
    marginLeft: '0.2rem',
  },
  dateText: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
    marginTop: '0.25rem',
  }
};

export default Sidebar;
