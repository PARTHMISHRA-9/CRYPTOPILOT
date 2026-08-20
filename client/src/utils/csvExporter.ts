/**
 * Utility to convert array data to CSV and trigger browser download
 */
export const exportHoldingsToCSV = (
  holdings: {
    name: string;
    symbol: string;
    quantity: number;
    currentPrice: number;
    value: number;
  }[]
): void => {
  const headers = ['Asset Name', 'Ticker Symbol', 'Quantity Held', 'Live Price (USD)', 'Current Value (USD)'];
  
  const csvRows = [
    headers.join(','), // Header row
    ...holdings.map((h) => {
      const nameEscaped = `"${h.name.replace(/"/g, '""')}"`;
      return [
        nameEscaped,
        h.symbol.toUpperCase(),
        h.quantity,
        h.currentPrice,
        h.value.toFixed(2),
      ].join(',');
    }),
  ];

  const csvContent = csvRows.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `cryptopilot_holdings_ledger_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
