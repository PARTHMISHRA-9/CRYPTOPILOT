import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { IAuditLog } from '../types';
import { 
  Users, 
  Wallet, 
  Bell, 
  Activity, 
  ShieldAlert, 
  RefreshCw,
  Server,
  Database,
  History,
  Terminal
} from 'lucide-react';

interface AdminStats {
  totalUsers: number;
  totalPortfolios: number;
  totalWatchlist: number;
  totalAlerts: number;
  totalAuditLogs: number;
  systemStatus: string;
  databaseEngine: string;
  timestamp: string;
}

interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  createdAt: string;
}

export const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<IAuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAdminData = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setError(null);

    try {
      const [statsRes, usersRes, logsRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users'),
        api.get('/admin/audit-logs')
      ]);

      setStats(statsRes.data);
      setUsers(usersRes.data);
      setAuditLogs(logsRes.data);
    } catch (err: any) {
      console.error('Error loading admin control metrics:', err);
      setError(err.response?.data?.message || 'Access Forbidden: System resources restricted.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAdminData();
    }
  }, [user]);

  // Authorization Shield Gate
  if (!user || user.role !== 'admin') {
    return (
      <div className="glass-panel rounded-3xl p-8 max-w-lg mx-auto text-center mt-12 relative overflow-hidden">
        <div className="absolute top-[-30px] right-[-30px] w-60 h-60 rounded-full bg-danger/5 blur-[80px] pointer-events-none"></div>
        <div className="h-14 w-14 rounded-2xl bg-danger/10 border border-danger/25 text-danger flex items-center justify-center mx-auto mb-5">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h3 className="text-lg font-bold text-text-primary">Admin Access Required</h3>
        <p className="text-xs text-text-secondary mt-2 leading-relaxed">
          Your current credentials role is <strong>{user?.role || 'guest'}</strong>. Access to this management route requires elevated administrative permissions.
        </p>
        <button
          onClick={() => window.location.href = '/'}
          className="mt-6 px-5 py-2.5 bg-white/5 border border-border hover:bg-white/10 hover:text-text-primary rounded-xl text-xs font-semibold transition-all"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-text-primary">Admin Control Terminal</h2>
          <p className="text-sm text-text-secondary">
            Platform statistics, registered user list, and database monitoring tools.
          </p>
        </div>
        <div>
          <button
            onClick={() => loadAdminData(true)}
            disabled={loading || refreshing}
            className="flex items-center gap-2 px-4 py-2.5 border border-border hover:border-border-hover bg-white/5 hover:bg-white/10 text-xs font-semibold text-text-secondary hover:text-text-primary rounded-xl transition-all disabled:opacity-40"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh Metrics
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-danger/20 bg-danger/5 p-4 text-sm text-danger animate-pulse">
          <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold">Execution Failed</h4>
            <p className="mt-0.5 text-xs opacity-90">{error}</p>
          </div>
        </div>
      )}

      {/* METRICS CARDS GRID */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, idx) => (
            <div key={idx} className="h-28 bg-white/[0.03] rounded-3xl shimmer"></div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* USER COUNT */}
          <div className="glass-panel rounded-3xl p-6 shadow-glass-sm flex items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-medium text-text-secondary">Total Users</span>
              <p className="text-2xl font-bold text-text-primary">{stats?.totalUsers}</p>
              <p className="text-[10px] text-text-muted">Registered accounts</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-indigo-500/10 text-indigo-400">
              <Users className="h-5.5 w-5.5" />
            </div>
          </div>

          {/* PORTFOLIO COUNT */}
          <div className="glass-panel rounded-3xl p-6 shadow-glass-sm flex items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-medium text-text-secondary">Portfolio Assets</span>
              <p className="text-2xl font-bold text-text-primary">{stats?.totalPortfolios}</p>
              <p className="text-[10px] text-text-muted">Total transaction logs</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-indigo-500/10 text-indigo-400">
              <Wallet className="h-5.5 w-5.5" />
            </div>
          </div>

          {/* PRICE ALERTS */}
          <div className="glass-panel rounded-3xl p-6 shadow-glass-sm flex items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-medium text-text-secondary">Active Alert Rules</span>
              <p className="text-2xl font-bold text-text-primary">{stats?.totalAlerts}</p>
              <p className="text-[10px] text-text-muted">Audit Logs: {stats?.totalAuditLogs}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-indigo-500/10 text-indigo-400">
              <Bell className="h-5.5 w-5.5" />
            </div>
          </div>

          {/* SYSTEM HEALTH */}
          <div className="glass-panel rounded-3xl p-6 shadow-glass-sm flex items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-medium text-text-secondary">System Status</span>
              <p className="text-lg font-black text-success uppercase tracking-wider flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-success animate-ping"></span>
                {stats?.systemStatus}
              </p>
              <p className="text-[10px] text-text-muted truncate max-w-[130px]">{stats?.databaseEngine}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-indigo-500/10 text-indigo-400">
              <Activity className="h-5.5 w-5.5" />
            </div>
          </div>
        </div>
      )}

      {/* USER REGISTRY TABLE & DATABASE METRICS CONTAINER */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* USERS LIST TABLE (Col span 2) */}
        <div className="lg:col-span-2 glass-panel rounded-3xl p-6 shadow-glass-md overflow-hidden">
          <h3 className="text-base font-semibold text-text-primary mb-4 pb-4 border-b border-border/40 flex items-center gap-2">
            <Users className="h-4.5 w-4.5 text-indigo-400" />
            Registered User Accounts
          </h3>

          {loading ? (
            <div className="space-y-3.5">
              {[...Array(4)].map((_, idx) => (
                <div key={idx} className="h-10 bg-white/[0.03] rounded-xl shimmer"></div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-[10px] font-bold uppercase tracking-widest text-text-muted">
                    <th className="py-3 px-4">User Name</th>
                    <th className="py-3 px-4">Email Address</th>
                    <th className="py-3 px-4">Joined Date</th>
                    <th className="py-3 px-4 text-right">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40 text-xs">
                  {users.map((u) => (
                    <tr key={u._id} className="hover:bg-white/[0.01] transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-text-primary">{u.name}</td>
                      <td className="py-3.5 px-4 text-text-secondary">{u.email}</td>
                      <td className="py-3.5 px-4 text-text-muted">
                        {new Date(u.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${
                          u.role === 'admin' 
                            ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30' 
                            : 'bg-white/5 text-text-secondary border-border/40'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* DATABASE & HOST STATUS DETAILS (Col span 1) */}
        <div className="glass-panel rounded-3xl p-6 shadow-glass-md flex flex-col justify-between">
          <div>
            <h3 className="text-base font-semibold text-text-primary mb-4 pb-4 border-b border-border/40 flex items-center gap-2">
              <Server className="h-4.5 w-4.5 text-indigo-400" />
              Resource Monitor
            </h3>
            
            <div className="space-y-4 text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase text-text-muted tracking-wider block mb-1">
                  Database Instance
                </span>
                <div className="flex items-center gap-2 text-text-secondary bg-[#121216]/50 border border-border p-3 rounded-xl">
                  <Database className="h-4 w-4 text-indigo-400" />
                  <div>
                    <span className="font-semibold text-text-primary block">Mongoose v8.0</span>
                    <span className="text-[10px] text-text-muted">mongodb://localhost:27017</span>
                  </div>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-text-muted tracking-wider block mb-1">
                  Environment variables
                </span>
                <div className="space-y-2 bg-[#121216]/30 border border-border p-3 rounded-xl">
                  <div className="flex justify-between">
                    <span className="text-text-secondary">JWT Secrets</span>
                    <span className="text-success font-semibold">Configured</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">CoinGecko Keys</span>
                    <span className="text-text-muted">Optional (Demo active)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-border/40 pt-4 mt-6 text-[10px] text-text-muted">
            <span>Last polled timestamp: {stats ? new Date(stats.timestamp).toLocaleString() : '--'}</span>
          </div>
        </div>
      </div>

      {/* COMPLIANCE AUDIT TRAILS */}
      <div className="glass-panel rounded-3xl p-6 md:p-8 shadow-glass-md overflow-hidden">
        <h3 className="text-base font-semibold text-text-primary mb-4 pb-4 border-b border-border/40 flex items-center gap-2">
          <History className="h-4.5 w-4.5 text-indigo-400" />
          Compliance Audit Trails
        </h3>

        {loading ? (
          <div className="space-y-3.5">
            {[...Array(4)].map((_, idx) => (
              <div key={idx} className="h-10 bg-white/[0.03] rounded-xl shimmer"></div>
            ))}
          </div>
        ) : auditLogs.length === 0 ? (
          <div className="text-center py-10 text-text-muted flex flex-col items-center justify-center">
            <Terminal className="h-8 w-8 text-text-muted/40 mb-2.5" />
            <p className="text-xs">No compliance audits recorded.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border text-[10px] font-bold uppercase tracking-widest text-text-muted">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Operator Email</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Audit Details</th>
                  <th className="py-3 px-4 text-right">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 text-xs">
                {auditLogs.map((log) => (
                  <tr key={log._id} className="hover:bg-white/[0.01] transition-colors">
                    <td className="py-3 px-4 text-text-muted whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-semibold text-text-primary">{log.userEmail}</td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${
                        log.action.includes('AUTH')
                          ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20'
                          : log.action.includes('TRADE')
                          ? 'bg-success/10 text-success border-success/20'
                          : 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                      }`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-text-secondary leading-relaxed">{log.details}</td>
                    <td className="py-3 px-4 text-text-muted text-right whitespace-nowrap">{log.ipAddress}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
