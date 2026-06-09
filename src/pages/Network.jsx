import React, { useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Activity, ShieldAlert, Globe, Server, User, Search } from 'lucide-react';

const Network = ({ netStats, metrics }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const formatBytes = (bps) => {
    if (bps === undefined || bps === null) return '0 bps';
    if (bps < 1000) return `${bps.toFixed(0)} bps`;
    if (bps < 1000000) return `${(bps / 1000).toFixed(1)} Kbps`;
    return `${(bps / 1000000).toFixed(1)} Mbps`;
  };

  const connections = netStats?.connections || [];
  const bps_in = netStats?.bps_in || 0;
  const bps_out = netStats?.bps_out || 0;

  // Filter connections
  const filteredConns = connections.filter(conn => {
    const q = searchTerm.toLowerCase();
    return (
      conn.process_name.toLowerCase().includes(q) ||
      conn.local_ip.toLowerCase().includes(q) ||
      conn.remote_ip.toLowerCase().includes(q) ||
      conn.status.toLowerCase().includes(q) ||
      conn.pid.toString().includes(q) ||
      conn.local_port.toString().includes(q) ||
      conn.remote_port.toString().includes(q)
    );
  });

  return (
    <div className="page-container">
      {/* 1. Bandwidth Header */}
      <div className="dashboard-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="cyber-panel col-6" style={styles.trafficCard}>
          <div style={styles.cardHeader}>
            <Globe size={18} color="var(--cyber-blue)" />
            <span style={styles.cardTitle}>INBOUND TRAFFIC RATE</span>
          </div>
          <div className="mono" style={{ ...styles.cardValue, color: 'var(--cyber-blue)' }}>
            {formatBytes(bps_in)}
          </div>
        </div>

        <div className="cyber-panel col-6" style={styles.trafficCard}>
          <div style={styles.cardHeader}>
            <Server size={18} color="var(--severity-high)" />
            <span style={styles.cardTitle}>OUTBOUND TRAFFIC RATE</span>
          </div>
          <div className="mono" style={{ ...styles.cardValue, color: 'var(--severity-high)' }}>
            {formatBytes(bps_out)}
          </div>
        </div>
      </div>

      {/* 2. Connections Table */}
      <div className="cyber-panel">
        <div style={styles.tableHeaderRow}>
          <div>
            <h3 style={styles.sectionTitle}>ACTIVE SOCKET CONNECTIONS</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
              Real-time ESTABLISHED, LISTENING, and CLOSE_WAIT sockets mapped to running PIDs.
            </p>
          </div>
          
          <div style={styles.searchContainer}>
            <Search size={16} color="var(--text-secondary)" style={styles.searchIcon} />
            <input 
              type="text" 
              placeholder="Search by PID, IP, port, process name..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="cyber-input"
              style={{ paddingLeft: '2.25rem', width: '260px' }}
            />
          </div>
        </div>

        <div className="cyber-table-container" style={{ maxHeight: '500px', overflowY: 'auto' }}>
          <table className="cyber-table">
            <thead>
              <tr>
                <th>PID</th>
                <th>PROCESS NAME</th>
                <th>PROTOCOL</th>
                <th>LOCAL ADDRESS</th>
                <th>REMOTE ADDRESS</th>
                <th>STATE</th>
              </tr>
            </thead>
            <tbody>
              {filteredConns.length > 0 ? (
                filteredConns.map((conn, idx) => {
                  const isExternal = conn.remote_ip && conn.remote_ip !== '0.0.0.0' && conn.remote_ip !== '127.0.0.1' && conn.remote_ip !== '::';
                  return (
                    <tr key={idx}>
                      <td className="mono" style={{ color: 'var(--text-secondary)' }}>{conn.pid || 'N/A'}</td>
                      <td style={{ fontWeight: '500', color: isExternal ? 'var(--cyber-blue)' : '#fff' }}>
                        {conn.process_name}
                      </td>
                      <td className="mono" style={{ fontSize: '0.8rem' }}>{conn.type}</td>
                      <td className="mono">
                        {conn.local_ip}:{conn.local_port}
                      </td>
                      <td className="mono" style={{ color: isExternal ? 'var(--severity-high)' : 'var(--text-secondary)' }}>
                        {conn.remote_ip ? `${conn.remote_ip}:${conn.remote_port}` : '*:*'}
                      </td>
                      <td>
                        <span 
                          className="badge" 
                          style={{
                            backgroundColor: conn.status === 'ESTABLISHED' ? 'rgba(0, 240, 255, 0.08)' : 'rgba(255, 255, 255, 0.03)',
                            color: conn.status === 'ESTABLISHED' ? 'var(--cyber-blue)' : 'var(--text-secondary)',
                            border: conn.status === 'ESTABLISHED' ? '1px solid rgba(0, 240, 255, 0.2)' : '1px solid rgba(255, 255, 255, 0.05)',
                          }}
                        >
                          {conn.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-secondary)' }}>
                    <Activity size={36} color="var(--text-muted)" style={{ marginBottom: '0.5rem', opacity: 0.5 }} />
                    <p>No active network connections found matching search.</p>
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
  trafficCard: {
    height: '110px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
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
    fontSize: '2.2rem',
    fontWeight: 'bold',
    lineHeight: '1.2',
  },
  tableHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid var(--border-muted)',
    paddingBottom: '0.75rem',
  },
  sectionTitle: {
    fontSize: '0.9rem',
    fontWeight: 'bold',
    color: 'var(--cyber-blue)',
    letterSpacing: '0.05em',
    textTransform: 'uppercase',
  },
  searchContainer: {
    position: 'relative',
  },
  searchIcon: {
    position: 'absolute',
    left: '0.75rem',
    top: '50%',
    transform: 'translateY(-50%)',
  }
};

export default Network;
