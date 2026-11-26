import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CurrencyProvider } from './context/CurrencyContext';
import { ToastProvider } from './components/Toast';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { Market } from './pages/Market';
import { Portfolio } from './pages/Portfolio';
import { CoinDetails } from './pages/CoinDetails';
import { AlertsManager } from './pages/AlertsManager';
import { AdminDashboard } from './pages/AdminDashboard';
import { TradingTerminal } from './pages/TradingTerminal';
import { Settings } from './pages/Settings';
import { Analytics } from './pages/Analytics';
import { SocialTrading } from './pages/SocialTrading';
import { BotTrading } from './pages/BotTrading';
import { LandingPage } from './pages/LandingPage';
import { WalletPage } from './pages/Wallet';
import { PaymentPage } from './pages/PaymentPage';
import { BacktestPage } from './pages/BacktestPage';
import { EntryPlannerPage } from './pages/EntryPlannerPage';
import { IndianStocks } from './pages/IndianStocks';

const App: React.FC = () => {
  return (
    <AuthProvider>
      <CurrencyProvider>
        <ToastProvider>
          <Router>
            <Routes>
              {/* Public Routes */}
              <Route path="/welcome" element={<LandingPage />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Secure Protected Routes */}
              <Route element={<ProtectedRoute />}>
                <Route element={<Layout />}>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/market" element={<Market />} />
                  <Route path="/indian-stocks" element={<IndianStocks />} />
                  <Route path="/market/:coinId" element={<CoinDetails />} />
                  <Route path="/portfolio" element={<Portfolio />} />
                  <Route path="/wallet" element={<WalletPage />} />
                  <Route path="/analytics" element={<Analytics />} />
                  <Route path="/social" element={<SocialTrading />} />
                  <Route path="/bots" element={<BotTrading />} />
                  <Route path="/backtest" element={<BacktestPage />} />
                  <Route path="/entry-planner" element={<EntryPlannerPage />} />
                  <Route path="/alerts" element={<AlertsManager />} />
                  <Route path="/trade" element={<TradingTerminal />} />
                  <Route path="/pricing" element={<PaymentPage />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/admin" element={<AdminDashboard />} />
                </Route>
              </Route>

              {/* Catch-all redirect */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Router>
        </ToastProvider>
      </CurrencyProvider>
    </AuthProvider>
  );
};

export default App;
