import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Activity, Mail, Lock, AlertCircle, ArrowRight } from 'lucide-react';

export const Login: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }

    setFormLoading(true);
    setError(null);

    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Failed to sign in. Please verify your credentials.');
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background px-4 overflow-hidden">
      {/* Background glow meshes */}
      <div className="absolute top-1/4 left-1/4 h-80 w-80 rounded-full bg-gold-500/10 blur-[100px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 h-80 w-80 rounded-full bg-emerald-500/5 blur-[100px] pointer-events-none"></div>

      <div className="w-full max-w-md z-10">
        {/* LOGO AREA */}
        <div className="flex flex-col items-center mb-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-background-dark shadow-glow-primary mb-3">
            <Activity className="h-7 w-7" />
          </div>
          <h2 className="text-2xl font-bold tracking-wider text-text-primary">
            Welcome back to CryptoPilot
          </h2>
          <p className="text-sm text-text-secondary mt-1">
            Access your secure institutional-grade dashboard
          </p>
        </div>

        {/* LOGIN CARD */}
        <div className="glass-panel rounded-3xl p-8 shadow-glass-md border border-border">
          {error && (
            <div className="mb-6 flex items-start gap-3 rounded-xl border border-danger/20 bg-danger/5 p-4 text-sm text-danger animate-pulse">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* EMAIL FIELD */}
            <div>
              <label htmlFor="email" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                Email Address
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-text-muted pointer-events-none">
                  <Mail className="h-4 w-4" />
                </span>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. name@company.com"
                  className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 pl-10 pr-4 text-sm text-text-primary placeholder:text-text-muted input-glow transition-all duration-300"
                  required
                />
              </div>
            </div>

            {/* PASSWORD FIELD */}
            <div>
              <label htmlFor="password" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-text-muted pointer-events-none">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter secure password"
                  className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 pl-10 pr-4 text-sm text-text-primary placeholder:text-text-muted input-glow transition-all duration-300"
                  required
                />
              </div>
            </div>

            {/* SUBMIT BUTTON */}
            <button
              type="submit"
              disabled={formLoading}
              className="relative w-full flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-hover active:scale-[0.98] py-3.5 text-sm font-semibold text-background-dark shadow-glow-primary transition-all duration-300 disabled:opacity-50 disabled:pointer-events-none mt-6 group"
            >
              {formLoading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-t-2 border-r-2 border-background-dark"></div>
              ) : (
                <>
                  Sign In to Terminal
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </>
              )}
            </button>
          </form>

          {/* REDIRECT LINK */}
          <div className="mt-8 text-center text-sm text-text-secondary">
            Don't have an enterprise account?{' '}
            <Link to="/register" className="font-semibold text-gold-400 hover:text-gold-300 transition-colors">
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
