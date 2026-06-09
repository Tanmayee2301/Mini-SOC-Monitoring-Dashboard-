import React from 'react';
import { ShieldAlert, Trash2, Cpu, AlertTriangle } from 'lucide-react';

const Header = ({ pageTitle, metrics, stats, onClearAlerts }) => {
  // Determine global threat level
  const getThreatLevel = () => {
    if (!stats || stats.total_alerts === 0) return { label: 'CLEARED', color: 'var(--severity-low)', shadow: 'rgba(16, 185, 129, 0.4)' };
    
    const counts = stats.severity_counts || {};
    if (counts.Critical > 0) return { label: 'CRITICAL THREAT', color: 'var(--severity-critical)', shadow: 'var(--severity-critical-glow)' };
    if (counts.High > 0) return { label: 'HIGH RISK', color: 'var(--severity-high)', shadow: 'var(--severity-high-glow)' };
    if (counts.Medium > 0) return { label: 'MEDIUM RISK', color: 'var(--severity-medium)', shadow: 'var(--severity-medium-glow)' };
    return { label: 'SECURE', color: 'var(--severity-low)', shadow: 'var(--severity-low-glow)' };
  };

  const threat = getThreatLevel();

  return (
    <header style={styles.header}>
      {/* Page Title */}
      <div>
        <h2 style={styles.title}>{pageTitle}</h2>
        <p style={styles.subtitle}>SECUREWATCH SOC RADAR MODULE</p>
      </div>

      {/* Stats summary row */}
      <div style={styles.statsRow}>
        {/* Threat Level */}
        <div style={{ ...styles.threatBadge, borderColor: threat.color, boxShadow: `0 0 10px ${threat.shadow}` }}>
          <ShieldAlert size={14} color={threat.color} />
          <span style={{ fontSize: '0.75rem', fontWeight: 'bold', fontFamily: 'var(--font-mono)', color: threat.color }}>
            STATUS: {threat.label}
          </span>
        </div>

        {/* CPU utilization */}
        {metrics && (
          <div style={styles.statWidget}>
            <Cpu size={14} color="var(--cyber-blue)" />
            <span style={styles.statText}>
              CPU: <span className="mono" style={{ color: 'var(--cyber-blue)' }}>{metrics.cpu_percent}%</span>
            </span>
          </div>
        )}

        {/* Alerts count */}
        {stats && (
          <div style={styles.statWidget}>
            <AlertTriangle size={14} color="var(--severity-high)" />
            <span style={styles.statText}>
              ALERTS: <span className="mono" style={{ color: 'var(--severity-high)' }}>{stats.total_alerts}</span>
            </span>
          </div>
        )}

        {/* Clear Alerts Button */}
        {stats && stats.total_alerts > 0 && (
          <button onClick={onClearAlerts} style={styles.clearBtn} title="Clear alert history database">
            <Trash2 size={14} />
            <span>PURGE LOGS</span>
          </button>
        )}
      </div>
    </header>
  );
};

const styles = {
  header: {
    height: '70px',
    backgroundColor: 'rgba(7, 12, 22, 0.6)',
    backdropFilter: 'blur(10px)',
    borderBottom: '1px solid var(--border-color)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 2rem',
    flexShrink: 0,
    zIndex: 100,
  },
  title: {
    fontSize: '1.25rem',
    fontWeight: '600',
    color: '#ffffff',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  subtitle: {
    fontSize: '0.65rem',
    color: 'var(--text-secondary)',
    letterSpacing: '0.1em',
    marginTop: '2px',
  },
  statsRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  threatBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    border: '1px solid',
    borderRadius: '3px',
    padding: '0.35rem 0.75rem',
    backgroundColor: 'rgba(10, 17, 32, 0.8)',
  },
  statWidget: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    backgroundColor: 'var(--bg-tertiary)',
    border: '1px solid var(--border-muted)',
    borderRadius: '3px',
    padding: '0.35rem 0.75rem',
  },
  statText: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
    fontWeight: '500',
  },
  clearBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    border: '1px solid var(--severity-critical)',
    color: 'var(--severity-critical)',
    borderRadius: '3px',
    padding: '0.35rem 0.75rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    cursor: 'pointer',
    fontSize: '0.75rem',
    fontWeight: 'bold',
    fontFamily: 'var(--font-mono)',
    transition: 'var(--transition-smooth)',
  }
};

// Fix the styling button color issue
styles.clearBtn.color = 'var(--severity-critical)';
styles.clearBtn[':hover'] = {
  backgroundColor: 'var(--severity-critical)',
  color: '#ffffff',
};

export default Header;
