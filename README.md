# CryptoPilot – Real-Time Cryptocurrency Portfolio Custody & Management Terminal

CryptoPilot is an institutional-grade, real-time cryptocurrency portfolio custody and ledger tracking system. This repository represents the completed setup of **Phases 1 through 8** of the platform, including user authentication, real-time market data feed from CoinGecko, secure database storage for transaction ledgers, watchlists, alerts, trading bots, and audit logs on MongoDB, interactive financial charts, custom SVG allocations graphs, CSV & PDF exports, heuristic AI Robo-Advisors, role-based Admin terminals, simulated paper trading order tickets, multi-currency conversion (USD, EUR, GBP, INR, JPY), fiat deposit/withdrawal simulator, 30-day PnL performance curves, social copy-trading leaderboards, AI market news sentiment reels, DCA/Grid bot engines, 2FA TOTP security, natural language AI Copilot Chatbot, 1-click AI portfolio rebalancing, technical signal predictors, and multi-container Docker deployments.

---

## 🏗 System Architecture

```mermaid
graph TD
    Client[React Frontend Client] -- HTTP API Calls --> Proxy[Express REST API Gateway]
    Proxy -- In-Memory Cache (TTL: 60s) --> CoinGecko[CoinGecko Public API]
    Proxy -- Read/Write Queries --> MongoDB[(MongoDB Database)]
    
    subgraph Client Application
        AuthCtx[Auth Context Session]
        CurrencyCtx[Currency Context Switcher]
        ToastCtx[Toast Context Manager]
        AICopilotChat[Floating AI Copilot Chatbot]
        DashboardView[Dashboard Dashboard]
        MarketView[Live Market Stats]
        PortfolioView[Portfolio Holdings Table]
        AnalyticsView[PnL & Historical Performance]
        SocialTrading[Social Leaderboards & AI News Reels]
        BotTrading[Automated DCA & Grid Bot Hub]
        CoinDetails[TradingView Candlestick Chart]
        AlertsView[Alerts Trigger Setup]
        AdminDashboard[Admin Stats, Registry & Audits]
        AIAdvisor[AI Advisor Health Score]
        TradingTerminal[Paper Trading Widget]
        SettingsView[Profile & Keys Configurations]
        SecurityManager[2FA Security & Sessions Manager]
        AIRebalancerModal[1-Click AI Rebalancer Modal]
        AIPredictionsWidget[AI Technical Indicator Predictor]
    end
    
    subgraph Server Gateway
        AuthMiddleware[JWT Verify Middleware]
        AdminMiddleware[Admin Authentication Guard]
        AuthController[Auth Service: Register/Login]
        PortfolioController[Portfolio Ledger Service]
        WatchlistController[Watchlist Controller]
        AlertController[Alert Controller]
        AdminController[Admin Stats, Users & Audits Controller]
        TradeController[Simulated Order & Fiat Execution]
        AnalyticsController[Historical Performance & PnL Engine]
        AIController[AI Chat, Rebalance Engine & Technical Forecasts]
        SocialController[Social Leaderboards, Copy Trade & News Feed]
        BotController[Automated DCA & Grid Bot Engine]
        SecurityController[2FA Authenticator & Device Sessions Manager]
        ProfileController[Profile & Password settings Controller]
        MarketService[Resilient Market Service]
    end
    
    Client -.-> AuthCtx
    AuthCtx -.-> AuthMiddleware
    Client -.-> CurrencyCtx
    Client -.-> ToastCtx
    Client -.-> AICopilotChat
```

---

## 🔌 API Endpoint Catalog

All routes are prefixed by `/api`.

### 1. AI Intelligence Suite Routes (Protected)
- `POST /api/ai/chat` -> AI Copilot chat query handler.
- `GET /api/ai/rebalance` -> Get AI rebalancing plan.
- `POST /api/ai/rebalance/execute` -> 1-Click AI rebalancing execution.
- `GET /api/ai/predictions` -> Fetch technical signals & 7-day price forecasts.

### 2. Authentication Routes (Public & Protected)
- `POST /api/auth/register` / `POST /api/auth/login` / `GET /api/auth/me`

### 3. Portfolio & Trading Routes (Protected)
- `GET /api/portfolio` / `POST /api/portfolio`
- `POST /api/portfolio/trade` -> Execute paper trade.
- `POST /api/portfolio/fiat-deposit` / `POST /api/portfolio/fiat-withdraw`
- `GET /api/portfolio/transactions` -> Fetch transaction history list.

### 4. Analytics & Performance Routes (Protected)
- `GET /api/analytics/performance` -> Fetch historical 30-day PnL, net worth curves, and win rates.

### 5. Social Trading & News Signals (Protected)
- `GET /api/social/leaderboard` / `POST /api/social/copy` / `GET /api/news`

### 6. Automated Trading Bots (Protected)
- `GET /api/bots` / `POST /api/bots` / `PUT /api/bots/:botId/toggle` / `DELETE /api/bots/:botId`

### 7. Security & Session Devices (Protected)
- `GET /api/security/2fa` / `POST /api/security/2fa/verify` / `GET /api/security/sessions` / `DELETE /api/security/sessions/:sessionId`

### 8. User Profile Settings (Protected)
- `PUT /api/auth/profile` / `PUT /api/auth/password` / `PUT /api/auth/api-key`

### 9. Admin & Market Routes (Protected/Public)
- `GET /api/admin/stats` / `GET /api/admin/users` / `GET /api/admin/audit-logs`
- `GET /api/market` (top 50 cryptos cache proxy feed).


---

## 🛠 Installation & Execution Guide

### 💻 Option A: Step-by-Step Local Setup

1. **Install dependencies**:
   ```bash
   npm run install:all
   ```
2. **Launch the platform**:
   ```bash
   npm run dev
   ```
   *Express REST API running on port `5000` and React/Vite Dev Server running on port `5173` concurrently.*

### 🐳 Option B: Running with Docker (Production Mode)

1. **Spin up containers**:
   ```bash
   docker-compose up --build -d
   ```
2. **Access App**:
   Navigate to **`http://localhost`** in your browser.
