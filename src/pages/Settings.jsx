import React, { useState } from 'react';
import { Settings as SettingsIcon, Save, Volume2, Bell, Sliders, Folder } from 'lucide-react';

const Settings = ({ thresholdSettings, onSaveSettings }) => {
  const [bruteForceLimit, setBruteForceLimit] = useState(thresholdSettings?.bruteForceLimit || 5);
  const [cpuAlertLimit, setCpuAlertLimit] = useState(thresholdSettings?.cpuAlertLimit || 90);
  const [enableSound, setEnableSound] = useState(thresholdSettings?.enableSound ?? true);
  const [enableNotifications, setEnableNotifications] = useState(thresholdSettings?.enableNotifications ?? true);
  const [watchDirectory, setWatchDirectory] = useState(thresholdSettings?.watchDirectory || 'monitoring/watch_folder/');
  const [isSaved, setIsSaved] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSaveSettings({
      bruteForceLimit: parseInt(bruteForceLimit),
      cpuAlertLimit: parseInt(cpuAlertLimit),
      enableSound,
      enableNotifications,
      watchDirectory
    });
    
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  return (
    <div className="page-container">
      <form onSubmit={handleSubmit}>
        <div className="dashboard-grid">
          {/* Rules Configuration */}
          <div className="cyber-panel col-6">
            <div style={styles.panelHeader}>
              <Sliders size={18} color="var(--cyber-blue)" />
              <h3 style={styles.sectionTitle}>DETECTION ENGINE THRESHOLDS</h3>
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              Adjust threat detection trigger parameters for the background parser.
            </p>

            <div style={styles.formGroup}>
              <div style={styles.sliderLabelRow}>
                <span style={styles.label}>Brute Force Trigger Limit:</span>
                <span className="mono" style={styles.sliderVal}>{bruteForceLimit} failed attempts</span>
              </div>
              <input 
                type="range" 
                min="3" 
                max="15" 
                value={bruteForceLimit}
                onChange={(e) => setBruteForceLimit(e.target.value)}
                style={styles.slider}
              />
              <span style={styles.helperText}>Number of consecutive failed logons within a 30s window to trigger a CRITICAL brute-force alert.</span>
            </div>

            <div style={styles.formGroup}>
              <div style={styles.sliderLabelRow}>
                <span style={styles.label}>Suspicious CPU Limit:</span>
                <span className="mono" style={styles.sliderVal}>{cpuAlertLimit}% usage</span>
              </div>
              <input 
                type="range" 
                min="50" 
                max="98" 
                value={cpuAlertLimit}
                onChange={(e) => setCpuAlertLimit(e.target.value)}
                style={styles.slider}
              />
              <span style={styles.helperText}>CPU usage percentage threshold maintained for 3 consecutive cycles (9s) to trigger a process warning.</span>
            </div>
          </div>

          {/* Preferences Settings */}
          <div className="cyber-panel col-6">
            <div style={styles.panelHeader}>
              <Bell size={18} color="var(--cyber-blue)" />
              <h3 style={styles.sectionTitle}>NOTIFICATION & SYSTEM PREFERENCES</h3>
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              Enable alerts routing options, browser sounds, and custom directories.
            </p>

            <div style={styles.checkboxGroup}>
              <input 
                type="checkbox" 
                id="enableNotifications" 
                checked={enableNotifications}
                onChange={(e) => setEnableNotifications(e.target.checked)}
                style={styles.checkbox}
              />
              <div>
                <label htmlFor="enableNotifications" style={styles.checkboxLabel}>Enable Desktop Notifications</label>
                <span style={styles.checkboxHelper}>Display toast banner warnings on the top right when new threats arrive.</span>
              </div>
            </div>

            <div style={styles.checkboxGroup}>
              <input 
                type="checkbox" 
                id="enableSound" 
                checked={enableSound}
                onChange={(e) => setEnableSound(e.target.checked)}
                style={styles.checkbox}
              />
              <div>
                <label htmlFor="enableSound" style={styles.checkboxLabel}>Enable Warning Alert Sound (Beep)</label>
                <span style={styles.checkboxHelper}>Play a brief electronic warning tone on critical risk events.</span>
              </div>
            </div>

            <div style={styles.formGroup} style={{ ...styles.formGroup, marginTop: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.25rem' }}>
                <Folder size={14} color="var(--text-secondary)" />
                <span style={styles.label}>File Integrity Watch Directory:</span>
              </div>
              <input 
                type="text" 
                value={watchDirectory}
                onChange={(e) => setWatchDirectory(e.target.value)}
                className="cyber-input"
                style={{ width: '100%', fontFamily: 'var(--font-mono)' }}
                placeholder="monitoring/watch_folder/"
              />
              <span style={styles.helperText}>Custom location for FIM watchdog (relative path to project folder). Requires backend restart to apply folder change.</span>
            </div>
          </div>
          
          {/* Save Action */}
          <div className="col-12" style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', alignItems: 'center' }}>
            {isSaved && (
              <span style={{ color: 'var(--severity-low)', fontSize: '0.85rem', fontWeight: 'bold' }}>
                CONFIGURATION SAVED SUCCESSFULLY!
              </span>
            )}
            
            <button type="submit" className="cyber-button" style={{ width: '180px' }}>
              <Save size={14} />
              <span>SAVE SETTINGS</span>
            </button>
          </div>
        </div>
      </form>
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
  panelHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '0.25rem',
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    marginBottom: '1.25rem',
  },
  label: {
    fontSize: '0.85rem',
    color: '#ffffff',
    fontWeight: '500',
  },
  sliderLabelRow: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '0.5rem',
  },
  sliderVal: {
    fontSize: '0.8rem',
    color: 'var(--cyber-blue)',
    fontWeight: 'bold',
  },
  slider: {
    width: '100%',
    height: '6px',
    backgroundColor: 'var(--bg-tertiary)',
    borderRadius: '3px',
    outline: 'none',
    WebkitAppearance: 'none',
    border: '1px solid var(--border-color)',
    cursor: 'pointer',
    accentColor: 'var(--cyber-blue)',
  },
  helperText: {
    fontSize: '0.7rem',
    color: 'var(--text-secondary)',
    marginTop: '0.35rem',
  },
  checkboxGroup: {
    display: 'flex',
    gap: '0.75rem',
    alignItems: 'flex-start',
    marginBottom: '1rem',
  },
  checkbox: {
    marginTop: '0.25rem',
    width: '16px',
    height: '16px',
    accentColor: 'var(--cyber-blue)',
    cursor: 'pointer',
  },
  checkboxLabel: {
    fontSize: '0.85rem',
    color: '#ffffff',
    fontWeight: '500',
    display: 'block',
    cursor: 'pointer',
  },
  checkboxHelper: {
    fontSize: '0.7rem',
    color: 'var(--text-secondary)',
    display: 'block',
    marginTop: '2px',
  }
};

export default Settings;
