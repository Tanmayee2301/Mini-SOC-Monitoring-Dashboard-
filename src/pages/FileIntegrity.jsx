import React, { useState } from 'react';
import { FileWarning, ShieldCheck, Play, Trash2, Edit3, Plus, FileText } from 'lucide-react';

const FileIntegrity = ({ alerts, triggerSimulation }) => {
  const [loading, setLoading] = useState({});
  const [testFilename, setTestFilename] = useState('critical_system_file.cfg');

  // Filter alerts for File Integrity
  const integrityAlerts = alerts ? alerts.filter(a => a.category === 'File Integrity') : [];

  const handleSimulate = async (action) => {
    setLoading(prev => ({ ...prev, [action]: true }));
    try {
      await triggerSimulation('file', { 
        filename: testFilename || 'test_file.txt', 
        action: action 
      });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(prev => ({ ...prev, [action]: false }));
    }
  };

  return (
    <div className="page-container">
      {/* Configuration & Watch Actions */}
      <div className="dashboard-grid" style={{ marginBottom: '1.5rem' }}>
        {/* Watcher Info */}
        <div className="cyber-panel col-7">
          <h3 style={styles.sectionTitle}>INTEGRITY WATCH RULES</h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px', marginBottom: '1rem' }}>
            System files and folder locations monitored for unauthorized write/delete actions.
          </p>

          <div style={styles.watchedPathBox}>
            <div style={styles.pathHeader}>
              <span style={styles.pathLabel}>WATCH DIRECTORY:</span>
              <span style={styles.activeStatusBadge}>ACTIVE MONITOR</span>
            </div>
            <div className="mono" style={styles.pathValue}>
              monitoring/watch_folder/
            </div>
            <p style={styles.pathDesc}>
              Any changes (creation, renaming, contents modified, file deletions) in this directory will trigger an instant alert notification.
            </p>
          </div>
        </div>

        {/* Simulator Control */}
        <div className="cyber-panel col-5">
          <h3 style={styles.sectionTitle}>FIM INTEGRITY INTRUSION TESTING</h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px', marginBottom: '1rem' }}>
            Launch actual filesystem edits inside the watch directory to test watchdog alerts.
          </p>
          
          <div style={styles.simulatorControl}>
            <div style={styles.inputGroup}>
              <label style={styles.inputLabel}>Test Filename:</label>
              <input 
                type="text" 
                value={testFilename}
                onChange={(e) => setTestFilename(e.target.value)}
                className="cyber-input"
                placeholder="e.g. system.conf"
                style={{ width: '100%' }}
              />
            </div>

            <div style={styles.buttonRow}>
              <button 
                onClick={() => handleSimulate('create')} 
                disabled={loading['create']}
                className="cyber-button"
                style={{ flex: 1 }}
              >
                <Plus size={12} />
                <span>{loading['create'] ? 'CREATING...' : 'CREATE'}</span>
              </button>
              
              <button 
                onClick={() => handleSimulate('modify')} 
                disabled={loading['modify']}
                className="cyber-button"
                style={{ flex: 1 }}
              >
                <Edit3 size={12} />
                <span>{loading['modify'] ? 'EDITING...' : 'MODIFY'}</span>
              </button>
              
              <button 
                onClick={() => handleSimulate('delete')} 
                disabled={loading['delete']}
                className="cyber-button cyber-button-danger"
                style={{ flex: 1 }}
              >
                <Trash2 size={12} />
                <span>{loading['delete'] ? 'DELETING...' : 'DELETE'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* File Integrity Alerts Log */}
      <div className="cyber-panel">
        <h3 style={styles.sectionTitle}>INTEGRITY VIOLATION LOGS</h3>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px', marginBottom: '1rem' }}>
          Security alerts logged when unexpected modifications occur in watched folders.
        </p>

        <div className="cyber-table-container">
          <table className="cyber-table">
            <thead>
              <tr>
                <th style={{ width: '180px' }}>TIMESTAMP</th>
                <th style={{ width: '120px' }}>OP TYPE</th>
                <th style={{ width: '200px' }}>FILENAME</th>
                <th>FULL FILE PATH</th>
                <th style={{ width: '120px' }}>SEVERITY</th>
              </tr>
            </thead>
            <tbody>
              {integrityAlerts.length > 0 ? (
                integrityAlerts.map((alert, idx) => {
                  const details = alert.details || {};
                  const op = details.operation || 'Modified';
                  return (
                    <tr key={idx} className={alert.severity.toLowerCase() === 'critical' ? 'suspicious' : ''}>
                      <td className="mono" style={{ color: 'var(--text-secondary)' }}>
                        {new Date(alert.timestamp).toLocaleString()}
                      </td>
                      <td>
                        <span 
                          className="badge" 
                          style={{
                            backgroundColor: op === 'Created' ? 'rgba(0, 255, 136, 0.08)' : 
                                             op === 'Deleted' ? 'rgba(239, 68, 68, 0.08)' : 'rgba(234, 179, 8, 0.08)',
                            color: op === 'Created' ? 'var(--severity-low)' : 
                                   op === 'Deleted' ? 'var(--severity-critical)' : 'var(--severity-medium)',
                            border: op === 'Created' ? '1px solid rgba(0, 255, 136, 0.2)' : 
                                    op === 'Deleted' ? '1px solid rgba(239, 68, 68, 0.2)' : '1px solid rgba(234, 179, 8, 0.2)',
                          }}
                        >
                          {op.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ fontWeight: '500', color: '#ffffff' }}>
                        {details.filename || 'unknown'}
                      </td>
                      <td className="mono" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {details.filepath || 'N/A'}
                      </td>
                      <td>
                        <span className={`badge badge-${alert.severity.toLowerCase()}`}>
                          {alert.severity}
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-secondary)' }}>
                    <ShieldCheck size={36} color="var(--text-muted)" style={{ marginBottom: '0.5rem', opacity: 0.5 }} />
                    <p>No file integrity violations detected.</p>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Files in the watched folder are intact.</span>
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
  watchedPathBox: {
    background: 'rgba(16, 26, 47, 0.4)',
    border: '1px solid var(--border-color)',
    borderRadius: '4px',
    padding: '1rem',
    marginTop: '0.5rem',
  },
  pathHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.5rem',
  },
  pathLabel: {
    fontSize: '0.7rem',
    color: 'var(--text-secondary)',
    fontWeight: 'bold',
  },
  activeStatusBadge: {
    fontSize: '0.65rem',
    color: 'var(--severity-low)',
    fontWeight: 'bold',
    fontFamily: 'var(--font-mono)',
  },
  pathValue: {
    fontSize: '1.25rem',
    color: 'var(--cyber-blue)',
    fontWeight: 'bold',
    marginBottom: '0.5rem',
  },
  pathDesc: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
    lineHeight: '1.4',
  },
  simulatorControl: {
    background: 'rgba(16, 26, 47, 0.4)',
    border: '1px solid var(--border-muted)',
    borderRadius: '4px',
    padding: '1rem',
    marginTop: '0.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
  inputLabel: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
    fontFamily: 'var(--font-mono)',
  },
  buttonRow: {
    display: 'flex',
    gap: '0.5rem',
  }
};

export default FileIntegrity;
