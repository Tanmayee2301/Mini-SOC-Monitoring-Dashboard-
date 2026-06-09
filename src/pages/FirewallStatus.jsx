import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, AlertTriangle, RefreshCw, Terminal, Flame } from 'lucide-react';

const FirewallStatus = ({ firewallData, onToggleFirewall, wsConnected }) => {
  const [loading, setLoading] = useState(false);

  const handleToggle = async () => {
    setLoading(true);
    try {
      await onToggleFirewall();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const isEnabled = firewallData?.enabled ?? true;
  const isWindows = firewallData?.os === 'Windows';

  // Specific recommendations
  const recommendations = [
    {
      id: 1,
      title: 'Ensure default inbound connection block is configured',
      desc: 'Verify that inbound traffic is blocked by default across all active profiles to prevent unauthorized connections.',
      critical: true
    },
    {
      id: 2,
      title: 'Enable drop logging audits',
      desc: 'Set up audit event logging for firewall drop packets to inspect port scans and network probing.',
      critical: !isEnabled
    },
    {
      id: 3,
      title: 'Disable NetBIOS ports in public profile settings',
      desc: 'Restrict ports 137, 138, 139, and 445 on public connections to prevent SMB leakage exploits.',
      critical: false
    }
  ];

  return (
    <div className="page-container">
      {/* 1. Main Status Header */}
      <div className="cyber-panel" style={{ marginBottom: '1.5rem' }}>
        <div style={styles.headerRow}>
          <div>
            <h3 style={styles.sectionTitle}>FIREWALL PROTECTION PROFILE SUMMARY</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
              Host network filtering state and profiles queried from {firewallData?.os || 'System'}.
            </p>
          </div>
          
          <button 
            onClick={handleToggle} 
            disabled={loading}
            className={`cyber-button ${isEnabled ? 'cyber-button-danger' : ''}`}
            style={{ width: '220px' }}
          >
            <Flame size={14} />
            <span>{loading ? 'PROCESSING...' : isEnabled ? 'DISABLE FIREWALL (SIM)' : 'ENABLE FIREWALL (SIM)'}</span>
          </button>
        </div>

        <div style={styles.statusDisplayRow}>
          <div style={styles.statusVisualContainer}>
            {isEnabled ? (
              <div style={{ ...styles.glowIcon, borderColor: 'var(--severity-low)', boxShadow: '0 0 15px var(--severity-low-glow)' }}>
                <ShieldCheck size={40} color="var(--severity-low)" />
              </div>
            ) : (
              <div style={{ ...styles.glowIcon, borderColor: 'var(--severity-critical)', boxShadow: '0 0 15px var(--severity-critical-glow)' }}>
                <ShieldAlert size={40} color="var(--severity-critical)" />
              </div>
            )}
            
            <div style={styles.statusTextContainer}>
              <span className="mono" style={{ ...styles.statusHeaderVal, color: isEnabled ? 'var(--severity-low)' : 'var(--severity-critical)' }}>
                FIREWALL SYSTEM IS {isEnabled ? 'ACTIVE & FILTERING' : 'DISABLED & EXPOSED'}
              </span>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                {isEnabled 
                  ? 'All network adapters are protected by standard inbound filter rules.' 
                  : 'WARNING: Host ports are completely open to external network probes. Inbound traffic bypasses firewall rules.'
                }
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Profiles Grid */}
      <div className="dashboard-grid" style={{ marginBottom: '1.5rem' }}>
        {/* Domain Profile */}
        <div className="cyber-panel col-4">
          <div style={styles.profileHeader}>
            <span style={styles.profileTitle}>DOMAIN CONNECTION PROFILE</span>
            <span className={`badge ${isEnabled ? 'badge-low' : 'badge-critical'}`}>
              {isEnabled ? 'ON' : 'OFF'}
            </span>
          </div>
          <p style={styles.profileDesc}>
            Applied to interfaces connected to corporate Active Directory domain networks.
          </p>
          <div className="mono" style={styles.profileValRow}>
            <span>Inbound Rules:</span>
            <span style={{ color: isEnabled ? 'var(--severity-low)' : 'var(--severity-critical)' }}>
              {isEnabled ? 'FilterActive' : 'Unfiltered'}
            </span>
          </div>
        </div>

        {/* Private Profile */}
        <div className="cyber-panel col-4">
          <div style={styles.profileHeader}>
            <span style={styles.profileTitle}>PRIVATE CONNECTION PROFILE</span>
            <span className={`badge ${isEnabled ? 'badge-low' : 'badge-critical'}`}>
              {isEnabled ? 'ON' : 'OFF'}
            </span>
          </div>
          <p style={styles.profileDesc}>
            Applied to local secure networks behind trusted routers (Home/Office NAT).
          </p>
          <div className="mono" style={styles.profileValRow}>
            <span>Inbound Rules:</span>
            <span style={{ color: isEnabled ? 'var(--severity-low)' : 'var(--severity-critical)' }}>
              {isEnabled ? 'FilterActive' : 'Unfiltered'}
            </span>
          </div>
        </div>

        {/* Public Profile */}
        <div className="cyber-panel col-4">
          <div style={styles.profileHeader}>
            <span style={styles.profileTitle}>PUBLIC CONNECTION PROFILE</span>
            <span className={`badge ${isEnabled ? 'badge-low' : 'badge-critical'}`}>
              {isEnabled ? 'ON' : 'OFF'}
            </span>
          </div>
          <p style={styles.profileDesc}>
            Applied to untrusted open networks (WiFi hotspots, direct Internet links).
          </p>
          <div className="mono" style={styles.profileValRow}>
            <span>Inbound Rules:</span>
            <span style={{ color: isEnabled ? 'var(--severity-low)' : 'var(--severity-critical)' }}>
              {isEnabled ? 'FilterActive' : 'Unfiltered'}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Recommendations Panel */}
      <div className="cyber-panel">
        <h3 style={styles.sectionTitle}>FIREWALL AUDIT Hardening Recommendations</h3>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px', marginBottom: '1.25rem' }}>
          Mitigation recommendations compiled from the current network adapter config state.
        </p>

        <div style={styles.recList}>
          {recommendations.map((rec) => (
            <div key={rec.id} style={{ ...styles.recItem, borderLeftColor: rec.critical ? 'var(--severity-critical)' : 'var(--border-color)' }}>
              <div style={styles.recHeaderRow}>
                {rec.critical ? (
                  <ShieldAlert size={16} color="var(--severity-critical)" style={{ flexShrink: 0 }} />
                ) : (
                  <AlertTriangle size={16} color="var(--severity-medium)" style={{ flexShrink: 0 }} />
                )}
                <span style={{ ...styles.recItemTitle, color: rec.critical ? '#ffffff' : 'var(--text-primary)' }}>{rec.title}</span>
                <span className={`badge ${rec.critical ? 'badge-critical' : 'badge-medium'}`} style={{ marginLeft: 'auto', scale: '0.85' }}>
                  {rec.critical ? 'CRITICAL' : 'HARDENING'}
                </span>
              </div>
              <p style={styles.recItemDesc}>{rec.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const styles = {
  sectionTitle: {
    fontSize: '0.9rem',
    fontWeight: 'bold',
    color: 'var(--cyber-blue)',
    letterSpacing: '0.05em',
    textTransform: 'uppercase',
  },
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid var(--border-muted)',
    paddingBottom: '0.75rem',
  },
  statusDisplayRow: {
    padding: '1.25rem 0 0.5rem 0',
  },
  statusVisualContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '1.5rem',
  },
  glowIcon: {
    width: '60px',
    height: '60px',
    border: '2px solid',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  statusTextContainer: {
    flex: 1,
  },
  statusHeaderVal: {
    fontSize: '1.15rem',
    fontWeight: 'bold',
    letterSpacing: '0.02em',
    display: 'block',
  },
  profileHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid var(--border-muted)',
    paddingBottom: '0.5rem',
    marginBottom: '0.5rem',
  },
  profileTitle: {
    fontSize: '0.75rem',
    fontWeight: 'bold',
    color: '#ffffff',
  },
  profileDesc: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
    lineHeight: '1.4',
    minHeight: '40px',
  },
  profileValRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.75rem',
    marginTop: '0.75rem',
    borderTop: '1px solid var(--border-muted)',
    paddingTop: '0.5rem',
  },
  recList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  recItem: {
    background: 'rgba(16, 26, 47, 0.4)',
    borderLeft: '4px solid',
    borderTop: '1px solid var(--border-muted)',
    borderRight: '1px solid var(--border-muted)',
    borderBottom: '1px solid var(--border-muted)',
    borderRadius: '0 4px 4px 0',
    padding: '0.75rem 1rem',
  },
  recHeaderRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '0.25rem',
  },
  recItemTitle: {
    fontSize: '0.85rem',
    fontWeight: 'bold',
  },
  recItemDesc: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
    lineHeight: '1.4',
    paddingLeft: '1.5rem',
  }
};

export default FirewallStatus;
