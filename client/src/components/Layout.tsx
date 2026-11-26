import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCurrency, CURRENCY_MAP } from '../context/CurrencyContext';
import type { CurrencyCode } from '../context/CurrencyContext';
import { useToast } from './Toast';
import { AICopilotChat } from './AICopilotChat';
import { useWebSocket } from '../hooks/useWebSocket';
import { 
  LayoutDashboard, 
  TrendingUp, 
  Wallet, 
  LogOut, 
  Menu, 
  X, 
  Activity,
  User as UserIcon,
  Bell,
  Shield,
  Settings,
  LineChart,
  Globe,
  Zap,
  Cpu,
  Crosshair,
  Landmark,
  Building2,
} from 'lucide-react';

export const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const { currency, setCurrency } = useCurrency();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [marketMode, setMarketMode] = useState<'crypto' | 'india'>(() => localStorage.getItem('cryptopilot_market_mode') === 'india' ? 'india' : 'crypto');
  const { isConnected, onAlertTriggered } = useWebSocket();

  const navigation = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'Live Market', href: '/market', icon: TrendingUp },
    { name: 'Indian Stocks', href: '/indian-stocks', icon: Building2 },
    { name: 'Portfolio', href: '/portfolio', icon: Wallet },
    { name: 'Bank Wallet', href: '/wallet', icon: Landmark },
    { name: 'Analytics & PnL', href: '/analytics', icon: LineChart },
    { name: 'Social & Signals', href: '/social', icon: Zap },
    { name: 'AI Trading Bots', href: '/bots', icon: Cpu },
    { name: 'AI Entry Planner', href: '/entry-planner', icon: Crosshair },
    { name: 'Backtesting', href: '/backtest', icon: Activity },
    { name: 'Paper Trading', href: '/trade', icon: Activity },
    { name: 'Alerts', href: '/alerts', icon: Bell },
    { name: 'Pricing', href: '/pricing', icon: Landmark },
    { name: 'Settings', href: '/settings', icon: Settings },
    { name: 'Admin Panel', href: '/admin', icon: Shield },
  ];

  // Alerts are pushed from the server, avoiding background market/alert polling.
  useEffect(() => {
    if (!user) return;
    return onAlertTriggered((alert: any) => showToast('alert', 'Price Level Triggered', `${alert.symbol?.toUpperCase() || 'Asset'} went ${alert.condition} $${Number(alert.targetPrice).toLocaleString()}`));
  }, [user, onAlertTriggered, showToast]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const switchMarket = (next: 'crypto' | 'india') => {
    setMarketMode(next);
    localStorage.setItem('cryptopilot_market_mode', next);
    navigate(next === 'india' ? '/indian-stocks' : '/market');
  };

  const getPageTitle = () => {
    const current = navigation.find(item => item.href === location.pathname);
    return current ? current.name : 'CryptoPilot';
  };

  const filteredNavigation = navigation.filter(
    (item) => item.name !== 'Admin Panel' || user?.role === 'admin'
  );

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* BACKGROUND GLOWS */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-800/10 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-gold-900/10 blur-[120px] pointer-events-none"></div>

      {/* DESKTOP SIDEBAR */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 z-20">
        <div className="flex flex-col flex-grow glass-panel border-r border-border h-full p-6">
          {/* Logo */}
          <div className="flex items-center gap-3 px-2 py-4 mb-8">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-background-dark shadow-glow-primary">
              <Activity className="h-6 w-6" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-wider bg-gradient-to-r from-gold-200 to-gold-400 bg-clip-text text-transparent">
                CRYPTOPILOT
              </span>
              <span className="block text-[10px] font-medium text-gold-500/80 tracking-widest uppercase">
                Enterprise v2.0
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 space-y-1.5 overflow-y-auto">
            {filteredNavigation.map((item) => {
              const isActive = location.pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 ${
                    isActive
                      ? 'bg-primary/10 text-gold-300 border-l-2 border-primary shadow-glow-primary'
                      : 'text-text-secondary hover:bg-gold-500/5 hover:text-text-primary'
                  }`}
                >
                  <Icon className={`h-5 w-5 ${isActive ? 'text-gold-400' : 'text-text-muted'}`} />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* User Profile Footer */}
          <div className="border-t border-border pt-4 mt-auto">
            <div className="flex items-center justify-between px-2 py-2">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-zinc-800 flex items-center justify-center border border-border">
                  <UserIcon className="h-4 w-4 text-text-secondary" />
                </div>
                <div className="overflow-hidden">
                  <p className="text-xs font-semibold text-text-primary truncate">{user?.name}</p>
                  <p className="text-[10px] text-text-muted truncate">{user?.email}</p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="text-text-muted hover:text-danger p-1.5 rounded-lg hover:bg-white/5 transition-all"
                title="Log Out"
              >
                <LogOut className="h-4.5 w-4.5" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* MOBILE HEADER */}
      <div className="flex flex-col flex-1 md:pl-64 overflow-hidden h-full">
        {/* TOP NAVBAR */}
        <header className="glass-panel border-b border-border h-16 flex items-center justify-between px-6 z-10 shrink-0">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden text-text-secondary hover:text-text-primary focus:outline-none"
            >
              <Menu className="h-6 w-6" />
            </button>
            <h1 className="text-lg font-semibold tracking-wide text-text-primary">
              {getPageTitle()}
            </h1>
          </div>

          <div className="flex items-center gap-3 md:gap-4">
            <select value={marketMode} onChange={(e) => switchMarket(e.target.value as 'crypto' | 'india')} className="hidden md:block bg-[#121216]/60 border border-border rounded-xl px-2.5 py-1.5 text-xs font-bold text-text-primary focus:outline-none">
              <option value="crypto">Crypto</option>
              <option value="india">Indian Stocks</option>
            </select>
            {/* Currency Switcher */}
            <div className="flex items-center gap-1.5 bg-[#121216]/60 border border-border px-2.5 py-1 rounded-xl text-xs">
              <Globe className="h-3.5 w-3.5 text-indigo-400" />
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="bg-transparent text-text-primary font-bold focus:outline-none cursor-pointer text-xs"
              >
                {Object.keys(CURRENCY_MAP).map((code) => (
                  <option key={code} value={code} className="bg-[#09090b] text-text-primary">
                    {code} ({CURRENCY_MAP[code as CurrencyCode].symbol})
                  </option>
                ))}
              </select>
            </div>

            {/* Status bar */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-border text-xs">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
              </span>
              <span className="text-text-secondary font-medium">{isConnected ? 'Live WebSocket' : 'Connecting…'}</span>
            </div>

            <div className="h-8 w-px bg-border hidden sm:block"></div>

            {/* Profile trigger */}
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-xs">
                {user?.name ? user.name.split(' ').map(n => n[0]).join('').toUpperCase() : 'U'}
              </div>
              <span className="text-xs font-medium text-text-secondary hidden md:block">
                {user?.name}
              </span>
            </div>
          </div>
        </header>

        {/* MAIN VIEWPORT */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-[#09090b]">
          <Outlet />
        </main>
      </div>

      {/* MOBILE NAVIGATION OVERLAY */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-30 md:hidden flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)}></div>
          <div className="relative flex flex-col w-72 max-w-xs bg-[#09090b] border-r border-border p-6 h-full shadow-2xl z-10 transition-transform duration-300">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-2">
                <Activity className="h-6 w-6 text-indigo-500" />
                <span className="text-md font-bold tracking-wider text-text-primary">CRYPTOPILOT</span>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="text-text-muted hover:text-text-primary focus:outline-none"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto">
              {filteredNavigation.map((item) => {
                const isActive = location.pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-indigo-500/10 text-indigo-300 border-l-2 border-indigo-500 shadow-glow-primary'
                        : 'text-text-secondary hover:bg-white/5 hover:text-text-primary'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    {item.name}
                  </Link>
                );
              })}
            </nav>

            <div className="border-t border-border pt-4 mt-auto">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-9 w-9 rounded-full bg-zinc-800 flex items-center justify-center">
                  <UserIcon className="h-4 w-4 text-text-secondary" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-text-primary">{user?.name}</p>
                  <p className="text-[10px] text-text-muted truncate max-w-[150px]">{user?.email}</p>
                </div>
              </div>
              <button
                onClick={
                  () => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }
                }
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-danger/20 bg-danger/5 hover:bg-danger/10 text-danger text-xs font-semibold transition-all duration-300"
              >
                <LogOut className="h-4.5 w-4.5" />
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING AI COPILOT CHATBOT */}
      <AICopilotChat />
    </div>
  );
};
