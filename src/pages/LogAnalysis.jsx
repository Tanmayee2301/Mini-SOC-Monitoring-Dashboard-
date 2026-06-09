import React, { useState, useEffect, useRef } from 'react';
import { Terminal, Search, Trash2, ArrowDown, ShieldAlert } from 'lucide-react';

const LogAnalysis = ({ initialLogs, logStream, triggerSimulation }) => {
  const [logs, setLogs] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);
  const terminalEndRef = useRef(null);

  // Load initial logs
  useEffect(() => {
    if (initialLogs) {
      setLogs(initialLogs);
    }
  }, [initialLogs]);

  // Append new logs from WebSocket stream
  useEffect(() => {
    if (logStream) {
      setLogs(prev => [...prev, logStream.details]);
    }
  }, [logStream]);

  // Scroll to bottom
  useEffect(() => {
    if (autoScroll && terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, autoScroll]);

  const handleClearLogs = async () => {
    if (!window.confirm("Purge simulated log file content?")) {
      return;
    }
    // We can simulate log file rotation/clear by clearing logs state
    setLogs([]);
  };

  const handleSimulateLogin = async (success) => {
    try {
      if (success) {
        await triggerSimulation('success-login', { username: 'sec_admin', ip: '10.12.99.8' });
      } else {
        await triggerSimulation('failed-logins', { username: 'root', ip: '192.168.4.200', count: 1 });
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Filter logs by search term
  const filteredLogs = logs.filter(line => {
    if (!searchTerm.trim()) return true;
    return line.toLowerCase().includes(searchTerm.toLowerCase());
  });

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 70px)', paddingBottom: '1.5rem' }}>
      {/* Search and simulation controller */}
      <div className="cyber-panel" style={{ marginBottom: '1rem', flexShrink: 0 }}>
        <div style={styles.headerRow}>
          <div>
            <h3 style={styles.sectionTitle}>REAL-TIME AUTHENTICATION LOG DECK</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
              Inspecting authentication sessions, SSH sockets, and event logs.
            </p>
          </div>
          
          <div style={styles.buttonGroup}>
            <button onClick={() => handleSimulateLogin(true)} className="cyber-button" style={{ padding: '0.4rem 0.75rem' }}>
              <span>INJECT SUCCESS LOG</span>
            </button>
            <button onClick={() => handleSimulateLogin(false)} className="cyber-button cyber-button-danger" style={{ padding: '0.4rem 0.75rem' }}>
              <span>INJECT FAILED LOG</span>
            </button>
            <button onClick={handleClearLogs} className="cyber-button" style={{ padding: '0.4rem 0.75rem' }} title="Truncate active screen logs">
              <Trash2 size={14} />
              <span>CLEAR BOARD</span>
            </button>
          </div>
        </div>

        <div style={styles.filterRow}>
          <div style={styles.searchContainer}>
            <Search size={16} color="var(--text-secondary)" style={styles.searchIcon} />
            <input 
              type="text" 
              placeholder="Grep filter log entries (e.g., FAILED_LOGIN, root, IP address)..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="cyber-input"
              style={{ paddingLeft: '2.25rem', width: '100%' }}
            />
          </div>
          
          <button 
            onClick={() => setAutoScroll(!autoScroll)}
            className="cyber-button"
            style={{ 
              borderColor: autoScroll ? 'var(--cyber-blue)' : 'var(--border-color)',
              color: autoScroll ? 'var(--cyber-blue)' : 'var(--text-secondary)'
            }}
          >
            <ArrowDown size={14} />
            <span>AUTO-SCROLL: {autoScroll ? 'LOCK' : 'OFF'}</span>
          </button>
        </div>
      </div>

      {/* Terminal View */}
      <div className="cyber-panel scanline-effect" style={styles.terminalContainer}>
        <div style={styles.terminalHeader}>
          <Terminal size={14} color="var(--cyber-blue)" />
          <span className="mono" style={styles.terminalTitle}>SECUREWATCH_CONSOLE_SHEET:/var/log/auth_sim.log</span>
          <span style={styles.terminalMeta}>TAIL FEED ONLINE</span>
        </div>
        
        <div style={styles.terminalBody}>
          {filteredLogs.length > 0 ? (
            filteredLogs.map((log, idx) => {
              const isFailed = log.includes('[FAILED_LOGIN]') || log.toLowerCase().includes('failed password');
              const isSuccess = log.includes('[SUCCESS_LOGIN]') || log.toLowerCase().includes('accepted password');
              
              let logColor = 'var(--text-primary)';
              if (isFailed) logColor = 'var(--severity-critical)';
              else if (isSuccess) logColor = 'var(--severity-low)';

              return (
                <div key={idx} className="mono" style={{ ...styles.logLine, color: logColor }}>
                  <span style={styles.lineNumber}>{idx + 1}</span>
                  <span style={styles.logText}>{log}</span>
                </div>
              );
            })
          ) : (
            <div style={styles.emptyTerminal}>
              <Terminal size={32} color="var(--text-muted)" style={{ opacity: 0.3, marginBottom: '0.5rem' }} />
              <span className="mono">NO AUDIT LOG ENTRIES MATCH FILTER</span>
            </div>
          )}
          <div ref={terminalEndRef} />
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
  buttonGroup: {
    display: 'flex',
    gap: '0.5rem',
  },
  filterRow: {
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
  terminalContainer: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    padding: 0,
    backgroundColor: '#020408',
    overflow: 'hidden',
  },
  terminalHeader: {
    height: '35px',
    backgroundColor: '#070c14',
    borderBottom: '1px solid var(--border-color)',
    display: 'flex',
    alignItems: 'center',
    padding: '0 1rem',
    gap: '0.5rem',
    flexShrink: 0,
  },
  terminalTitle: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
  },
  terminalMeta: {
    marginLeft: 'auto',
    fontSize: '0.65rem',
    color: 'var(--severity-low)',
    fontWeight: 'bold',
    fontFamily: 'var(--font-mono)',
  },
  terminalBody: {
    flex: 1,
    overflowY: 'auto',
    padding: '1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
  logLine: {
    fontSize: '0.8rem',
    display: 'flex',
    alignItems: 'flex-start',
    lineHeight: '1.4',
    wordBreak: 'break-all',
  },
  lineNumber: {
    width: '35px',
    color: 'var(--text-muted)',
    userSelect: 'none',
    borderRight: '1px solid var(--border-muted)',
    marginRight: '0.75rem',
    textAlign: 'right',
    paddingRight: '0.5rem',
    flexShrink: 0,
  },
  logText: {
    flex: 1,
  },
  emptyTerminal: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    color: 'var(--text-muted)',
  }
};

export default LogAnalysis;
