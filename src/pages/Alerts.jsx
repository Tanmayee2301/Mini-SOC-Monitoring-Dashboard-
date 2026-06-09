import React, { useState, useEffect } from 'react';
import { Search, Download, ShieldAlert, FileText, ChevronDown, ChevronUp } from 'lucide-react';

const Alerts = ({ alerts, onClearAlerts }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSeverity, setFilterSeverity] = useState('ALL');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [expandedAlert, setExpandedAlert] = useState(null);
  const [filteredAlerts, setFilteredAlerts] = useState([]);

  useEffect(() => {
    let result = alerts || [];
    
    if (filterSeverity !== 'ALL') {
      result = result.filter(a => a.severity.toUpperCase() === filterSeverity.toUpperCase());
    }
    
    if (filterCategory !== 'ALL') {
      result = result.filter(a => a.category.toUpperCase() === filterCategory.toUpperCase());
    }
    
    if (searchTerm.trim() !== '') {
      const q = searchTerm.toLowerCase();
      result = result.filter(a => 
        a.message.toLowerCase().includes(q) || 
        a.category.toLowerCase().includes(q) ||
        JSON.stringify(a.details).toLowerCase().includes(q)
      );
    }
    
    setFilteredAlerts(result);
  }, [alerts, searchTerm, filterSeverity, filterCategory]);

  const toggleExpand = (id) => {
    if (expandedAlert === id) {
      setExpandedAlert(null);
    } else {
      setExpandedAlert(id);
    }
  };

  const exportData = (type) => {
    if (filteredAlerts.length === 0) return;
    
    let content = '';
    let mimeType = 'text/plain';
    let filename = `securewatch_alerts_${new Date().toISOString().split('T')[0]}`;
    
    if (type === 'json') {
      content = JSON.stringify(filteredAlerts, null, 2);
      mimeType = 'application/json';
      filename += '.json';
    } else if (type === 'csv') {
      // Build CSV header
      const headers = ['ID', 'Timestamp', 'Severity', 'Category', 'Message', 'Details'];
      const rows = filteredAlerts.map(a => [
        a.id,
        a.timestamp,
        a.severity,
        a.category,
        `"${a.message.replace(/"/g, '""')}"`,
        `"${JSON.stringify(a.details).replace(/"/g, '""')}"`
      ]);
      
      content = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      mimeType = 'text/csv';
      filename += '.csv';
    }
    
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-container">
      <div className="cyber-panel" style={{ marginBottom: '1.5rem' }}>
        <h3 style={styles.sectionTitle}>ALERTS SEARCH & AUDIT FILTER</h3>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
          Query alerts database of threat detections and analyze log entries.
        </p>

        {/* Filter Toolbar */}
        <div style={styles.toolbar}>
          {/* Search bar */}
          <div style={styles.searchContainer}>
            <Search size={16} color="var(--text-secondary)" style={styles.searchIcon} />
            <input 
              type="text" 
              placeholder="Search threat logs, messages, IPs, PIDs..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="cyber-input"
              style={{ paddingLeft: '2.25rem', width: '100%' }}
            />
          </div>

          {/* Severity selector */}
          <div style={styles.filterGroup}>
            <label style={styles.filterLabel}>Severity:</label>
            <select 
              value={filterSeverity} 
              onChange={(e) => setFilterSeverity(e.target.value)}
              className="cyber-select"
            >
              <option value="ALL">ALL SEVERITIES</option>
              <option value="CRITICAL">CRITICAL</option>
              <option value="HIGH">HIGH</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="LOW">LOW</option>
            </select>
          </div>

          {/* Category selector */}
          <div style={styles.filterGroup}>
            <label style={styles.filterLabel}>Category:</label>
            <select 
              value={filterCategory} 
              onChange={(e) => setFilterCategory(e.target.value)}
              className="cyber-select"
            >
              <option value="ALL">ALL CATEGORIES</option>
              <option value="AUTHENTICATION">AUTHENTICATION</option>
              <option value="NETWORK">NETWORK</option>
              <option value="USB">USB</option>
              <option value="FILE INTEGRITY">FILE INTEGRITY</option>
              <option value="PROCESS">PROCESS</option>
              <option value="FIREWALL">FIREWALL</option>
            </select>
          </div>

          {/* Export buttons */}
          <div style={styles.exportGroup}>
            <button onClick={() => exportData('csv')} className="cyber-button" disabled={filteredAlerts.length === 0}>
              <Download size={14} />
              <span>CSV</span>
            </button>
            <button onClick={() => exportData('json')} className="cyber-button" disabled={filteredAlerts.length === 0}>
              <FileText size={14} />
              <span>JSON</span>
            </button>
          </div>
        </div>
      </div>

      {/* Alerts Table */}
      <div className="cyber-panel">
        <div style={styles.tableHeaderRow}>
          <h3 style={styles.sectionTitle}>THREAT DETECTION LOGS ({filteredAlerts.length})</h3>
          {alerts && alerts.length > 0 && (
            <button onClick={onClearAlerts} className="cyber-button cyber-button-danger" style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}>
              PURGE HISTORICAL LOGS
            </button>
          )}
        </div>
        
        <div className="cyber-table-container">
          <table className="cyber-table">
            <thead>
              <tr>
                <th style={{ width: '40px' }}></th>
                <th style={{ width: '180px' }}>TIMESTAMP</th>
                <th style={{ width: '120px' }}>SEVERITY</th>
                <th style={{ width: '150px' }}>CATEGORY</th>
                <th>MESSAGE</th>
              </tr>
            </thead>
            <tbody>
              {filteredAlerts.length > 0 ? (
                filteredAlerts.map((alert) => {
                  const isExpanded = expandedAlert === alert.id;
                  return (
                    <React.Fragment key={alert.id}>
                      <tr 
                        onClick={() => toggleExpand(alert.id)} 
                        style={{ cursor: 'pointer' }}
                        className={alert.severity.toLowerCase() === 'critical' ? 'suspicious' : ''}
                      >
                        <td style={{ textAlign: 'center' }}>
                          {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </td>
                        <td className="mono" style={{ color: 'var(--text-secondary)' }}>
                          {new Date(alert.timestamp).toLocaleString()}
                        </td>
                        <td>
                          <span className={`badge badge-${alert.severity.toLowerCase()}`}>
                            {alert.severity}
                          </span>
                        </td>
                        <td style={{ fontWeight: '500' }}>
                          {alert.category}
                        </td>
                        <td style={{ color: '#ffffff' }}>
                          {alert.message}
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr>
                          <td colSpan={5} style={styles.expandedRowBg}>
                            <div style={styles.expandedContent}>
                              <h4 style={styles.detailsTitle}>ALERT METADATA DETAILS</h4>
                              <div style={styles.detailsGrid}>
                                <div style={styles.detailsLeft}>
                                  <div style={styles.detailsField}>
                                    <span style={styles.fieldName}>Alert ID:</span>
                                    <span className="mono" style={styles.fieldVal}>{alert.id}</span>
                                  </div>
                                  <div style={styles.detailsField}>
                                    <span style={styles.fieldName}>RFC Timestamp:</span>
                                    <span className="mono" style={styles.fieldVal}>{alert.timestamp}</span>
                                  </div>
                                  {alert.details.recommendation && (
                                    <div style={styles.recommendationBox}>
                                      <span style={styles.recTitle}>Mitigation/Recommendation:</span>
                                      <p style={styles.recText}>{alert.details.recommendation}</p>
                                    </div>
                                  )}
                                </div>
                                <div style={styles.detailsRight}>
                                  <span style={styles.fieldName}>Payload Values (JSON):</span>
                                  <pre className="mono" style={styles.jsonPayload}>
                                    {JSON.stringify(alert.details, null, 2)}
                                  </pre>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-secondary)' }}>
                    <ShieldAlert size={36} color="var(--text-muted)" style={{ marginBottom: '0.5rem', opacity: 0.5 }} />
                    <p>No alerts match your filter criteria.</p>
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
  toolbar: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    flexWrap: 'wrap',
    marginTop: '0.5rem',
  },
  searchContainer: {
    position: 'relative',
    flex: 1,
    minWidth: '280px',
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
  exportGroup: {
    display: 'flex',
    gap: '0.5rem',
    marginLeft: 'auto',
  },
  tableHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid var(--border-muted)',
    paddingBottom: '0.75rem',
  },
  expandedRowBg: {
    background: 'rgba(10, 17, 32, 0.95)',
    padding: '1.25rem',
    borderBottom: '1px solid var(--border-color)',
  },
  expandedContent: {
    borderLeft: '2px solid var(--cyber-blue)',
    paddingLeft: '1.25rem',
  },
  detailsTitle: {
    fontSize: '0.75rem',
    fontWeight: 'bold',
    color: 'var(--cyber-blue)',
    letterSpacing: '0.05em',
    marginBottom: '0.75rem',
  },
  detailsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '1.5rem',
  },
  detailsLeft: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  detailsRight: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  detailsField: {
    display: 'flex',
    flexDirection: 'column',
  },
  fieldName: {
    fontSize: '0.7rem',
    color: 'var(--text-secondary)',
    textTransform: 'uppercase',
    marginBottom: '2px',
  },
  fieldVal: {
    fontSize: '0.8rem',
    color: '#ffffff',
  },
  recommendationBox: {
    background: 'rgba(239, 68, 68, 0.05)',
    border: '1px solid rgba(239, 68, 68, 0.2)',
    padding: '0.75rem',
    borderRadius: '4px',
    marginTop: '0.5rem',
  },
  recTitle: {
    fontSize: '0.75rem',
    fontWeight: 'bold',
    color: 'var(--severity-critical)',
    display: 'block',
    marginBottom: '4px',
  },
  recText: {
    fontSize: '0.75rem',
    color: 'var(--text-primary)',
    lineHeight: '1.4',
  },
  jsonPayload: {
    background: 'rgba(5, 8, 17, 0.8)',
    border: '1px solid var(--border-color)',
    padding: '0.75rem',
    borderRadius: '3px',
    color: 'var(--cyber-blue)',
    fontSize: '0.75rem',
    maxHeight: '180px',
    overflowY: 'auto',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-all',
  }
};

export default Alerts;
