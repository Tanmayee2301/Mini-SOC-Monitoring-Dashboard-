import React, { useState } from 'react';
import { Usb, ShieldCheck, History, ArrowUpRight, ArrowDownLeft, ShieldAlert } from 'lucide-react';

const UsbActivity = ({ usbDrives, alerts, triggerSimulation }) => {
  const [loading, setLoading] = useState(false);

  // Filter alerts related to USB
  const usbAlerts = alerts ? alerts.filter(a => a.category === 'USB') : [];

  const handleSimulate = async (type) => {
    setLoading(true);
    try {
      await triggerSimulation('usb', { 
        event_type: type, 
        device: type === 'CONNECTED' ? 'E:' : 'E:' 
      });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      {/* Simulation & Active USB status */}
      <div className="dashboard-grid" style={{ marginBottom: '1.5rem' }}>
        {/* Connected USBs */}
        <div className="cyber-panel col-8">
          <h3 style={styles.sectionTitle}>CURRENTLY CONNECTED REMOVABLE DRIVES</h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px', marginBottom: '1rem' }}>
            Active physical removable storage devices detected by the host system query.
          </p>

          <div style={styles.drivesGrid}>
            {usbDrives && usbDrives.length > 0 ? (
              usbDrives.map((drive, idx) => (
                <div key={idx} style={styles.driveCard}>
                  <div style={styles.driveHeader}>
                    <Usb size={20} color="var(--cyber-blue)" />
                    <span className="mono" style={styles.driveLetter}>{drive.device}</span>
                    <span style={styles.activeBadge}>MOUNTED</span>
                  </div>
                  <div style={styles.driveBody}>
                    <div style={styles.driveField}>
                      <span style={styles.fieldName}>Mount Point:</span>
                      <span className="mono" style={styles.fieldVal}>{drive.mountpoint}</span>
                    </div>
                    <div style={styles.driveField}>
                      <span style={styles.fieldName}>File System:</span>
                      <span className="mono" style={styles.fieldVal}>{drive.fstype || 'FAT32'}</span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div style={styles.emptyDrives}>
                <Usb size={32} color="var(--text-muted)" style={{ opacity: 0.5, marginBottom: '0.5rem' }} />
                <span style={{ fontSize: '0.85rem' }}>No removable drives detected on the host system.</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Use simulation tools on the right to test detection rules.</span>
              </div>
            )}
          </div>
        </div>

        {/* Simulator Panel */}
        <div className="cyber-panel col-4">
          <h3 style={styles.sectionTitle}>USB RADAR SIMULATOR</h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px', marginBottom: '1rem' }}>
            Simulate physical hardware connections to trigger rule alerts.
          </p>
          
          <div style={styles.simBox}>
            <button 
              onClick={() => handleSimulate('CONNECTED')} 
              disabled={loading}
              className="cyber-button"
              style={{ width: '100%' }}
            >
              <ArrowUpRight size={14} color="var(--severity-low)" />
              <span>SIMULATE USB MOUNT (E:)</span>
            </button>
            
            <button 
              onClick={() => handleSimulate('DISCONNECTED')} 
              disabled={loading}
              className="cyber-button"
              style={{ width: '100%', marginTop: '0.75rem' }}
            >
              <ArrowDownLeft size={14} color="var(--text-secondary)" />
              <span>SIMULATE USB UNMOUNT (E:)</span>
            </button>
          </div>
        </div>
      </div>

      {/* USB Logs History */}
      <div className="cyber-panel">
        <h3 style={styles.sectionTitle}>USB DEVICE MOUNT TIMELINE</h3>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px', marginBottom: '1rem' }}>
          Historical records of storage device connections.
        </p>

        <div style={styles.timelineContainer}>
          {usbAlerts.length > 0 ? (
            usbAlerts.map((alert, idx) => {
              const isConnect = alert.message.toLowerCase().includes('connected');
              return (
                <div key={idx} style={styles.timelineItem}>
                  <div style={styles.timelineIconContainer}>
                    {isConnect ? (
                      <ArrowUpRight size={16} color="var(--severity-medium)" />
                    ) : (
                      <ArrowDownLeft size={16} color="var(--text-secondary)" />
                    )}
                  </div>
                  <div style={styles.timelineContent}>
                    <div style={styles.timelineHeader}>
                      <span style={styles.timelineTime}>{new Date(alert.timestamp).toLocaleString()}</span>
                      <span className={`badge badge-${alert.severity.toLowerCase()}`} style={{ scale: '0.9' }}>
                        {alert.severity}
                      </span>
                    </div>
                    <p style={styles.timelineMessage}>{alert.message}</p>
                    {alert.details.mountpoint && (
                      <div className="mono" style={styles.timelineDetails}>
                        Mount: {alert.details.mountpoint} | FS: {alert.details.file_system || 'FAT32'} {alert.details.simulated && '(SIMULATED)'}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-secondary)' }}>
              <History size={36} color="var(--text-muted)" style={{ marginBottom: '0.5rem', opacity: 0.5 }} />
              <p>No USB connection events recorded in the history log.</p>
            </div>
          )}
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
  drivesGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '1rem',
    minHeight: '100px',
  },
  driveCard: {
    background: 'rgba(16, 26, 47, 0.5)',
    border: '1px solid var(--border-color)',
    borderRadius: '4px',
    padding: '1rem',
    width: 'calc(50% - 0.5rem)',
    minWidth: '240px',
  },
  driveHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    borderBottom: '1px solid var(--border-muted)',
    paddingBottom: '0.5rem',
    marginBottom: '0.5rem',
  },
  driveLetter: {
    fontSize: '1.1rem',
    fontWeight: 'bold',
    color: '#ffffff',
  },
  activeBadge: {
    marginLeft: 'auto',
    fontSize: '0.65rem',
    color: 'var(--severity-low)',
    border: '1px solid var(--severity-low)',
    borderRadius: '3px',
    padding: '0.1rem 0.4rem',
    fontWeight: 'bold',
  },
  driveBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.4rem',
  },
  driveField: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.75rem',
  },
  fieldName: {
    color: 'var(--text-secondary)',
  },
  fieldVal: {
    color: '#ffffff',
  },
  emptyDrives: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    color: 'var(--text-secondary)',
    border: '1px dashed var(--border-color)',
    borderRadius: '4px',
    padding: '1.5rem',
    textAlign: 'center',
  },
  simBox: {
    background: 'rgba(16, 26, 47, 0.4)',
    padding: '1rem',
    borderRadius: '4px',
    border: '1px solid var(--border-muted)',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    height: '100%',
  },
  timelineContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
    position: 'relative',
    paddingLeft: '0.5rem',
  },
  timelineItem: {
    display: 'flex',
    gap: '1rem',
    paddingBottom: '0.75rem',
    borderBottom: '1px solid var(--border-muted)',
  },
  timelineIconContainer: {
    width: '28px',
    height: '28px',
    borderRadius: '50%',
    backgroundColor: 'var(--bg-tertiary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '1px solid var(--border-color)',
    flexShrink: 0,
  },
  timelineContent: {
    flex: 1,
  },
  timelineHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  timelineTime: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
  },
  timelineMessage: {
    fontSize: '0.85rem',
    color: '#ffffff',
    marginTop: '0.2rem',
  },
  timelineDetails: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    marginTop: '0.15rem',
  }
};

export default UsbActivity;
