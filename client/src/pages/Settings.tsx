import React, { useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { SecurityManager } from '../components/SecurityManager';
import { 
  User, 
  Lock, 
  Key, 
  AlertCircle,
  Save,
  ShieldCheck
} from 'lucide-react';

export const Settings: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  // Profile Form States
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Security Form States
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [securityLoading, setSecurityLoading] = useState(false);
  const [securityError, setSecurityError] = useState<string | null>(null);

  // API Key States
  const [apiKey, setApiKey] = useState(user?.coingeckoApiKey || '');
  const [apiLoading, setApiLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileLoading(true);
    setProfileError(null);

    try {
      await api.put('/auth/profile', { name, email });
      showToast('success', 'Profile Updated', 'Name and email settings saved successfully. Reloading session...');
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err: any) {
      setProfileError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setProfileLoading(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityLoading(true);
    setSecurityError(null);

    try {
      await api.put('/auth/password', { oldPassword, newPassword });
      showToast('success', 'Password Changed', 'Security credentials updated successfully.');
      setOldPassword('');
      setNewPassword('');
    } catch (err: any) {
      setSecurityError(err.response?.data?.message || 'Failed to change password');
    } finally {
      setSecurityLoading(false);
    }
  };

  const handleUpdateApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiLoading(true);
    setApiError(null);

    try {
      await api.put('/auth/api-key', { coingeckoApiKey: apiKey });
      showToast('success', 'API Key Saved', 'Custom CoinGecko developer credentials mapped successfully.');
    } catch (err: any) {
      setApiError(err.response?.data?.message || 'Failed to update API key');
    } finally {
      setApiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-text-primary">Account & Security Configurations</h2>
        <p className="text-sm text-text-secondary">
          Manage profile parameters, modify security passwords, setup 2FA TOTP authenticators, and inspect active sessions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* PROFILE INFORMATION */}
        <div className="glass-panel rounded-3xl p-6 md:p-8 shadow-glass-md flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-border/40">
              <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                <User className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-text-primary">Profile Details</h3>
                <p className="text-xs text-text-secondary">Update personal display settings</p>
              </div>
            </div>

            {profileError && (
              <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-danger/20 bg-danger/5 p-3 text-xs text-danger">
                <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
                <span>{profileError}</span>
              </div>
            )}

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                  Display Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 px-4 text-sm text-text-primary focus:outline-none focus:border-indigo-500/50 transition-colors"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 px-4 text-sm text-text-primary focus:outline-none focus:border-indigo-500/50 transition-colors"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={profileLoading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-xs font-semibold text-white py-3.5 mt-6 transition-all duration-300 shadow-glow-primary disabled:opacity-50"
              >
                {profileLoading ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-t-2 border-r-2 border-white"></div>
                ) : (
                  <>
                    <Save className="h-4 w-4" /> Save Profile Details
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* SECURITY CREDENTIALS */}
        <div className="glass-panel rounded-3xl p-6 md:p-8 shadow-glass-md flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-border/40">
              <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-text-primary">Account Credentials</h3>
                <p className="text-xs text-text-secondary">Modify sign-in passwords</p>
              </div>
            </div>

            {securityError && (
              <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-danger/20 bg-danger/5 p-3 text-xs text-danger">
                <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
                <span>{securityError}</span>
              </div>
            )}

            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                  Current Password
                </label>
                <input
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 px-4 text-sm text-text-primary focus:outline-none focus:border-indigo-500/50 transition-colors"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                  New Password
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 px-4 text-sm text-text-primary focus:outline-none focus:border-indigo-500/50 transition-colors"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={securityLoading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-xs font-semibold text-white py-3.5 mt-6 transition-all duration-300 shadow-glow-primary disabled:opacity-50"
              >
                {securityLoading ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-t-2 border-r-2 border-white"></div>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" /> Reset Sign-In Password
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* DEVELOPER SETTINGS (API KEY) */}
        <div className="glass-panel rounded-3xl p-6 md:p-8 shadow-glass-md flex flex-col justify-between lg:col-span-2">
          <div>
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-border/40">
              <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                <Key className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-text-primary">Developer API Integrations</h3>
                <p className="text-xs text-text-secondary">Configure customized CoinGecko rate-limits override keys</p>
              </div>
            </div>

            {apiError && (
              <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-danger/20 bg-danger/5 p-3 text-xs text-danger">
                <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
                <span>{apiError}</span>
              </div>
            )}

            <form onSubmit={handleUpdateApiKey} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                  CoinGecko API key (Demo or Pro API key)
                </label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="e.g. CG-xxxxxxxxxxxxxxxxxx"
                  className="w-full bg-[#121216]/50 border border-border rounded-xl py-3.5 px-4 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-indigo-500/50 transition-colors"
                />
                <p className="text-[10px] text-text-muted mt-2 leading-relaxed">
                  If left empty, CryptoPilot proxy-requests CoinGecko automatically using shared rate pools. Adding your personal Demo API key isolates rate configurations on this monorepo server.
                </p>
              </div>

              <button
                type="submit"
                disabled={apiLoading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-xs font-semibold text-white py-3.5 mt-4 transition-all duration-300 shadow-glow-primary disabled:opacity-50"
              >
                {apiLoading ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-t-2 border-r-2 border-white"></div>
                ) : (
                  <>
                    <Save className="h-4 w-4" /> Save API Configurations
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* INSTITUTIONAL 2FA & ACTIVE SESSIONS MANAGER */}
      <SecurityManager />
    </div>
  );
};
