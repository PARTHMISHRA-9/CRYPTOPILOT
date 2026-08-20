import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useToast } from './Toast';
import type { ISessionDevice } from '../types';
import { 
  ShieldCheck, 
  Smartphone, 
  Key, 
  Trash2, 
  CheckCircle
} from 'lucide-react';

export const SecurityManager: React.FC = () => {
  const { showToast } = useToast();
  const [is2FAEnabled, setIs2FAEnabled] = useState(false);
  const [qrUrl, setQrUrl] = useState('');
  const [secret, setSecret] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [sessions, setSessions] = useState<ISessionDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [verifyLoading, setVerifyLoading] = useState(false);

  const loadSecurityData = async () => {
    setLoading(true);
    try {
      const [twoFaRes, sessionsRes] = await Promise.all([
        api.get('/security/2fa'),
        api.get('/security/sessions')
      ]);

      setIs2FAEnabled(twoFaRes.data.is2FAEnabled);
      setQrUrl(twoFaRes.data.qrCodeUrl);
      setSecret(twoFaRes.data.secret);
      setSessions(sessionsRes.data);
    } catch (err) {
      console.error('Error loading security data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSecurityData();
  }, []);

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totpCode.length !== 6) {
      showToast('error', 'Invalid Code', 'Please enter a 6-digit authenticator code.');
      return;
    }

    setVerifyLoading(true);

    try {
      const response = await api.post('/security/2fa/verify', { code: totpCode });
      showToast('success', '2FA Activated', response.data.message);
      setIs2FAEnabled(true);
      setTotpCode('');
    } catch (err: any) {
      showToast('error', 'Verification Failed', err.response?.data?.message || 'Invalid code.');
    } finally {
      setVerifyLoading(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    try {
      const response = await api.delete(`/security/sessions/${sessionId}`);
      showToast('info', 'Session Revoked', response.data.message);
      setSessions(sessions.filter((s) => s.id !== sessionId));
    } catch (err) {
      showToast('error', 'Error', 'Failed to revoke session.');
    }
  };

  return (
    <div className="space-y-6">
      {/* 2FA AUTHENTICATOR WIDGET */}
      <div className="glass-panel rounded-3xl p-6 md:p-8 shadow-glass-md">
        <div className="flex items-center gap-3 border-b border-border/40 pb-4 mb-6">
          <div className="p-2.5 rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-text-primary">Two-Factor Authentication (2FA TOTP)</h3>
            <p className="text-xs text-text-secondary">Protect account login and withdrawals with Google Authenticator</p>
          </div>
        </div>

        {is2FAEnabled ? (
          <div className="flex items-center gap-3 p-4 rounded-2xl bg-success/10 border border-success/20 text-success">
            <CheckCircle className="h-6 w-6 shrink-0" />
            <div>
              <h4 className="font-bold text-sm">2FA Security Active</h4>
              <p className="text-xs opacity-90">Your account is fortified with hardware & app TOTP authentication keys.</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            {/* QR Code */}
            <div className="flex flex-col items-center justify-center p-6 bg-[#121216]/50 border border-border rounded-2xl text-center">
              <div className="p-2 bg-white rounded-xl mb-3">
                <img src={qrUrl} alt="2FA QR Code" className="h-36 w-36" />
              </div>
              <span className="text-[10px] font-bold uppercase text-text-muted tracking-widest block mb-1">
                Manual Setup Key
              </span>
              <code className="text-xs font-mono font-bold text-indigo-400 bg-white/5 px-2.5 py-1 rounded-md">
                {secret}
              </code>
            </div>

            {/* TOTP Verification Input */}
            <form onSubmit={handleVerify2FA} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                  Verify 6-Digit Code
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-text-muted">
                    <Key className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    maxLength={6}
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value)}
                    placeholder="123456"
                    className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 pl-10 pr-4 text-sm font-mono tracking-widest text-text-primary focus:outline-none focus:border-indigo-500/50"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={verifyLoading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-sm font-semibold text-white py-3.5 transition-all shadow-glow-primary disabled:opacity-50"
              >
                {verifyLoading ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-t-2 border-r-2 border-white"></div>
                ) : (
                  'Enable 2FA Protection'
                )}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* ACTIVE DEVICE SESSIONS & IP WHITELIST */}
      <div className="glass-panel rounded-3xl p-6 md:p-8 shadow-glass-md">
        <div className="flex items-center justify-between border-b border-border/40 pb-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Smartphone className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-text-primary">Authorized Session Devices</h3>
              <p className="text-xs text-text-secondary">Inspect and revoke active browser sessions and IP access</p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[...Array(2)].map((_, idx) => (
              <div key={idx} className="h-12 bg-white/[0.03] rounded-xl shimmer"></div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {sessions.map((s) => (
              <div key={s.id} className="flex items-center justify-between p-4 bg-[#121216]/50 border border-border rounded-2xl text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-text-primary">{s.device}</span>
                    {s.isCurrent && (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase bg-success/15 text-success border border-success/20">
                        Current Session
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-text-muted mt-0.5">
                    IP: {s.ipAddress} &bull; {s.location} &bull; Last active: {s.lastActive}
                  </p>
                </div>

                {!s.isCurrent && (
                  <button
                    onClick={() => handleRevokeSession(s.id)}
                    className="flex items-center gap-1 px-3 py-1.5 border border-danger/20 bg-danger/5 hover:bg-danger/10 text-danger rounded-xl text-xs font-semibold transition-all"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
