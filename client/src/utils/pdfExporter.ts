export interface StatementData {
  userName: string;
  userEmail: string;
  date: string;
  totalPortfolioValue: number;
  cashBalance: number;
  totalNetWorth: number;
  holdings: {
    name: string;
    symbol: string;
    quantity: number;
    currentPrice: number;
    value: number;
  }[];
  transactions: {
    createdAt: string;
    type: string;
    name: string;
    symbol: string;
    quantity: number;
    price: number;
    total: number;
  }[];
}

export const exportPortfolioToPDF = (data: StatementData): void => {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups to generate your PDF portfolio statement.');
    return;
  }

  const holdingsRows = data.holdings.map((h) => `
    <tr>
      <td style="padding: 10px; border-bottom: 1px solid #e4e4e7; font-weight: 600;">${h.name} (${h.symbol.toUpperCase()})</td>
      <td style="padding: 10px; border-bottom: 1px solid #e4e4e7; text-align: right;">${h.quantity.toLocaleString('en-US', { maximumFractionDigits: 6 })}</td>
      <td style="padding: 10px; border-bottom: 1px solid #e4e4e7; text-align: right;">$${h.currentPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
      <td style="padding: 10px; border-bottom: 1px solid #e4e4e7; text-align: right; font-weight: 700;">$${h.value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
    </tr>
  `).join('');

  const transactionsRows = data.transactions.slice(0, 10).map((t) => `
    <tr>
      <td style="padding: 8px; border-bottom: 1px solid #f4f4f5; font-size: 11px;">${new Date(t.createdAt).toLocaleDateString()}</td>
      <td style="padding: 8px; border-bottom: 1px solid #f4f4f5; font-size: 11px; text-transform: uppercase; font-weight: 700; color: ${t.type === 'buy' ? '#10b981' : t.type === 'sell' ? '#f43f5e' : '#6366f1'};">${t.type}</td>
      <td style="padding: 8px; border-bottom: 1px solid #f4f4f5; font-size: 11px;">${t.name} (${t.symbol.toUpperCase()})</td>
      <td style="padding: 8px; border-bottom: 1px solid #f4f4f5; font-size: 11px; text-align: right;">${t.quantity.toLocaleString()}</td>
      <td style="padding: 8px; border-bottom: 1px solid #f4f4f5; font-size: 11px; text-align: right;">$${t.total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
    </tr>
  `).join('');

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>CryptoPilot Portfolio Statement - ${data.userName}</title>
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #18181b; margin: 40px; background: #ffffff; }
        .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #6366f1; padding-bottom: 20px; margin-bottom: 30px; }
        .brand { font-size: 24px; font-weight: 900; color: #4f46e5; letter-spacing: 1px; }
        .brand span { font-size: 11px; display: block; color: #71717a; text-transform: uppercase; font-weight: 600; letter-spacing: 2px; }
        .statement-info { text-align: right; font-size: 12px; color: #52525b; }
        .section-title { font-size: 14px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: #3f3f46; margin-top: 30px; margin-bottom: 12px; border-left: 3px solid #6366f1; padding-left: 10px; }
        .summary-box { display: flex; justify-content: space-between; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 30px; }
        .summary-item { text-align: center; flex: 1; }
        .summary-item:not(:last-child) { border-right: 1px solid #e2e8f0; }
        .summary-label { font-size: 10px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-bottom: 4px; }
        .summary-val { font-size: 20px; font-weight: 800; color: #0f172a; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
        th { background: #f1f5f9; padding: 10px; text-align: left; font-size: 11px; text-transform: uppercase; color: #475569; font-weight: 700; }
        .footer { margin-top: 50px; border-top: 1px solid #e2e8f0; pt: 15px; font-size: 10px; color: #94a3b8; text-align: center; }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="brand">
          CRYPTOPILOT
          <span>Enterprise Custody & Portfolio Terminal</span>
        </div>
        <div class="statement-info">
          <strong>Official Account Statement</strong><br />
          Account Holder: ${data.userName}<br />
          Email: ${data.userEmail}<br />
          Generated: ${data.date}
        </div>
      </div>

      <div class="summary-box">
        <div class="summary-item">
          <div class="summary-label">Portfolio Value</div>
          <div class="summary-val">$${data.totalPortfolioValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        </div>
        <div class="summary-item">
          <div class="summary-label">Cash Balance</div>
          <div class="summary-val">$${data.cashBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        </div>
        <div class="summary-item">
          <div class="summary-label">Total Net Worth</div>
          <div class="summary-val" style="color: #4f46e5;">$${data.totalNetWorth.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        </div>
      </div>

      <div class="section-title">Asset Allocation Ledger</div>
      <table>
        <thead>
          <tr>
            <th>Asset</th>
            <th style="text-align: right;">Holding Quantity</th>
            <th style="text-align: right;">Live Rate</th>
            <th style="text-align: right;">Total Valuation</th>
          </tr>
        </thead>
        <tbody>
          ${holdingsRows.length > 0 ? holdingsRows : '<tr><td colspan="4" style="text-align:center; padding:15px; color:#a1a1aa;">No active asset holdings logged.</td></tr>'}
        </tbody>
      </table>

      <div class="section-title">Recent Transactions Activity (Top 10)</div>
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Type</th>
            <th>Asset</th>
            <th style="text-align: right;">Quantity</th>
            <th style="text-align: right;">Total (USD)</th>
          </tr>
        </thead>
        <tbody>
          ${transactionsRows.length > 0 ? transactionsRows : '<tr><td colspan="5" style="text-align:center; padding:15px; color:#a1a1aa;">No transaction activity recorded.</td></tr>'}
        </tbody>
      </table>

      <div class="footer">
        CryptoPilot Custody Terminal &bull; Verified Cryptographic Account Record &bull; Confidential
      </div>

      <script>
        window.onload = function() {
          window.print();
        };
      </script>
    </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(htmlContent);
  printWindow.document.close();
};
