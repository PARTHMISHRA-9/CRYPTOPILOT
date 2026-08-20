import React, { createContext, useContext, useState } from 'react';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'INR' | 'JPY';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  rate: number; // multiplier from USD
  name: string;
}

export const CURRENCY_MAP: Record<CurrencyCode, CurrencyConfig> = {
  USD: { code: 'USD', symbol: '$', rate: 1.0, name: 'US Dollar' },
  EUR: { code: 'EUR', symbol: '€', rate: 0.92, name: 'Euro' },
  GBP: { code: 'GBP', symbol: '£', rate: 0.79, name: 'British Pound' },
  INR: { code: 'INR', symbol: '₹', rate: 83.5, name: 'Indian Rupee' },
  JPY: { code: 'JPY', symbol: '¥', rate: 155.0, name: 'Japanese Yen' },
};

interface CurrencyContextType {
  currency: CurrencyCode;
  currencyConfig: CurrencyConfig;
  setCurrency: (code: CurrencyCode) => void;
  convert: (amountUSD: number) => number;
  format: (amountUSD: number, minDecimals?: number, maxDecimals?: number) => string;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currency, setCurrencyState] = useState<CurrencyCode>('USD');

  const setCurrency = (code: CurrencyCode) => {
    if (CURRENCY_MAP[code]) {
      setCurrencyState(code);
    }
  };

  const currencyConfig = CURRENCY_MAP[currency];

  const convert = (amountUSD: number): number => {
    return amountUSD * currencyConfig.rate;
  };

  const format = (amountUSD: number, minDecimals = 2, maxDecimals = 2): string => {
    const converted = convert(amountUSD);
    // For JPY, default to 0 decimals unless specified
    const minDec = currency === 'JPY' ? 0 : minDecimals;
    const maxDec = currency === 'JPY' ? 0 : maxDecimals;

    return `${currencyConfig.symbol}${converted.toLocaleString('en-US', {
      minimumFractionDigits: minDec,
      maximumFractionDigits: maxDec,
    })}`;
  };

  return (
    <CurrencyContext.Provider value={{ currency, currencyConfig, setCurrency, convert, format }}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = (): CurrencyContextType => {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
};
