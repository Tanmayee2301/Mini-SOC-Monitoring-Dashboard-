import React, { useState } from 'react';
import { Cpu, Search, Trash2, ShieldAlert, CheckCircle, RefreshCw } from 'lucide-react';

const ProcessMonitor = ({ processes, onKillProcess, refreshProcesses }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('cpu_percent');
  const [loadingPid, setLoadingPid] = useState(null);
  const [message, setMessage] = useState({ text: '', type: '' });

  const handleKill = async (pid, name) => {
    if (!window.confirm(`Are you sure you want to terminate process "${name}" (PID: ${pid})?`)) {
      return;
    }
    
    setLoadingPid(pid);
    setMessage({ text: '', type: '' });
    try {
      const success = await onKillProcess(pid);
      if (success) {
        setMessage({ text: `Process "${name}" (PID: ${pid}) successfully terminated.`, type: 'success' });
      } else {
        setMessage({ text: `Failed to terminate process ${pid}. Access denied or process stopped.`, type: 'error' });
      }
    } catch (e) {
      setMessage({ text: `Error terminating process: ${e.message}`, type: 'error' });
    } finally {
      setLoadingPid(null);
      // Auto clear message after 5s
      setTimeout(() => setMessage({ text: '', type: '' }), 5000);
    }
  };

  // Filter and sort processes
  const filteredProcs = (processes || [])
    .filter(p => {
      const q = searchTerm.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.pid.toString().includes(q) ||
        p.exe.toLowerCase().includes(q) ||
        p.username.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'cpu_percent' || sortBy === 'memory_percent') {
        return b[sortBy] - a[sortBy];
      } else if (sortBy === 'pid') {
        return a.pid - b.pid;
      } else {
        return a.name.localeCompare(b.name);
      }
    });

  return (
    <div className="page-container">
      {/* 1. Header Toolbar */}
      <div className="cyber-panel" style={{ marginBottom: '1.5rem' }}>
        <div style={styles.headerRow}>
          <div>
            <h3 style={styles.sectionTitle}>ACTIVE HOST PROCESS MONITOR</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
              Real-time CPU & memory consumption profiles for active system processes.
            </p>
          </div>
          <div style={styles.actionGroup}>
            <button onClick={refreshProcesses} className="cyber-button" style={{ padding: '0.4rem 0.75rem' }}>
              <RefreshCw size={14} />
              <span>REFRESH</span>
            </button>
          </div>
        </div>

        {/* Message Banner */}
        {message.text && (
          <div 
            style={{ 
              ...styles.messageBanner, 
              backgroundColor: message.type === 'success' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
              borderColor: message.type === 'success' ? 'var(--severity-low)' : 'var(--severity-critical)',
              color: message.type === 'success' ? 'var(--severity-low)' : 'var(--severity-critical)'
            }}
          >
            {message.type === 'success' ? <CheckCircle size={16} /> : <ShieldAlert size={16} />}
            <span>{message.text}</span>
          </div>
        )}

        {/* Controls */}
        <div style={styles.controlsRow}>
          <div style={styles.searchContainer}>
            <Search size={16} color="var(--text-secondary)" style={styles.searchIcon} />
            <input 
              type="text" 
              placeholder="Filter processes by name, PID, user, binary location..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="cyber-input"
              style={{ paddingLeft: '2.25rem', width: '100%' }}
            />
          </div>

          <div style={styles.filterGroup}>
            <label style={styles.filterLabel}>Sort By:</label>
            <select 
              value={sortBy} 
              onChange={(e) => setSortBy(e.target.value)}
              className="cyber-select"
            >
              <option value="cpu_percent">CPU % UTILIZATION</option>
              <option value="memory_percent">RAM % UTILIZATION</option>
              <option value="name">PROCESS NAME</option>
              <option value="pid">PID (PROCESS ID)</option>
            </select>
          </div>
        </div>
      </div>

      {/* 2. Process Table */}
      <div className="cyber-panel">
        <h3 style={styles.sectionTitle}>SYSTEM PROCESS LIST ({filteredProcs.length})</h3>
        <div className="cyber-table-container" style={{ maxHeight: '550px', overflowY: 'auto' }}>
          <table className="cyber-table">
            <thead>
              <tr>
                <th style={{ width: '80px' }}>PID</th>
                <th>PROCESS NAME</th>
                <th style={{ width: '90px', textAlign: 'right' }}>CPU %</th>
                <th style={{ width: '90px', textAlign: 'right' }}>MEM %</th>
                <th>EXECUTABLE PATH / BINARY</th>
                <th style={{ width: '120px' }}>USER</th>
                <th style={{ width: '120px', textAlign: 'center' }}>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {filteredProcs.length > 0 ? (
                filteredProcs.map((proc) => (
                  <tr key={proc.pid} className={proc.is_suspicious ? 'suspicious' : ''}>
                    <td className="mono" style={{ color: 'var(--text-secondary)' }}>{proc.pid}</td>
                    <td style={{ fontWeight: '500', color: proc.is_suspicious ? 'var(--severity-critical)' : '#ffffff' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        {proc.is_suspicious && <ShieldAlert size={14} color="var(--severity-critical)" title="Threat Blacklist Matched" />}
                        {proc.name}
                      </div>
                    </td>
                    <td className="mono" style={{ textAlign: 'right', color: proc.cpu_percent > 70 ? 'var(--severity-high)' : 'var(--text-primary)' }}>
                      {proc.cpu_percent.toFixed(1)}%
                    </td>
                    <td className="mono" style={{ textAlign: 'right', color: proc.memory_percent > 50 ? 'var(--severity-high)' : 'var(--text-secondary)' }}>
                      {proc.memory_percent.toFixed(1)}%
                    </td>
                    <td className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', maxWidth: '350px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={proc.exe}>
                      {proc.exe || '<System Process>'}
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {proc.username}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        onClick={() => handleKill(proc.pid, proc.name)}
                        disabled={loadingPid === proc.pid}
                        className="cyber-button cyber-button-danger"
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.7rem' }}
                        title="Force kill system process"
                      >
                        <Trash2 size={12} />
                        <span>{loadingPid === proc.pid ? 'KILLING...' : 'TERMINATE'}</span>
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-secondary)' }}>
                    <Cpu size={36} color="var(--text-muted)" style={{ marginBottom: '0.5rem', opacity: 0.5 }} />
                    <p>No active processes matching filters.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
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
  actionGroup: {
    display: 'flex',
    gap: '0.5rem',
  },
  controlsRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    marginTop: '0.75rem',
  },
  searchContainer: {
    position: 'relative',
    flex: 1,
  },
  searchIcon: {
    position: 'absolute',
    left: '0.75rem',
    top: '50%',
    transform: 'translateY(-50%)',
  },
  filterGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  filterLabel: {
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    fontFamily: 'var(--font-mono)',
  },
  messageBanner: {
    border: '1px solid',
    borderRadius: '3px',
    padding: '0.6rem 0.75rem',
    marginTop: '0.75rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.8rem',
    fontWeight: 'bold',
  }
};

export default ProcessMonitor;
