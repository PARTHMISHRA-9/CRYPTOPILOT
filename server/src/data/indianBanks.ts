export type BankRegion = 'india' | 'international';
export type BankType =
  | 'public'
  | 'private'
  | 'foreign'
  | 'payments'
  | 'small_finance'
  | 'cooperative'
  | 'international';

export interface Bank {
  code: string;
  name: string;
  country: string;
  countryCode: string;
  region: BankRegion;
  domain: string;
  ifscPrefix?: string;
  type: BankType;
}

function inBank(
  code: string,
  name: string,
  domain: string,
  ifscPrefix: string,
  type: BankType
): Bank {
  return {
    code,
    name,
    country: 'India',
    countryCode: 'IN',
    region: 'india',
    domain,
    ifscPrefix,
    type,
  };
}

function worldBank(code: string, name: string, country: string, countryCode: string, domain: string): Bank {
  return {
    code,
    name,
    country,
    countryCode,
    region: 'international',
    domain,
    type: 'international',
  };
}

export const INDIAN_BANKS: Bank[] = [
  inBank('SBIN', 'State Bank of India', 'sbi.co.in', 'SBIN', 'public'),
  inBank('PNB', 'Punjab National Bank', 'pnbindia.in', 'PUNB', 'public'),
  inBank('BOB', 'Bank of Baroda', 'bankofbaroda.in', 'BARB', 'public'),
  inBank('CANB', 'Canara Bank', 'canarabank.com', 'CNRB', 'public'),
  inBank('UNIO', 'Union Bank of India', 'unionbankofindia.co.in', 'UBIN', 'public'),
  inBank('BKID', 'Bank of India', 'bankofindia.co.in', 'BKID', 'public'),
  inBank('INDB', 'Indian Bank', 'indianbank.in', 'IDIB', 'public'),
  inBank('IOBA', 'Indian Overseas Bank', 'iob.in', 'IOBA', 'public'),
  inBank('CBIN', 'Central Bank of India', 'centralbankofindia.co.in', 'CBIN', 'public'),
  inBank('UCOB', 'UCO Bank', 'ucobank.com', 'UCBA', 'public'),
  inBank('BKDN', 'Bank of Maharashtra', 'bankofmaharashtra.in', 'MAHB', 'public'),
  inBank('PSIB', 'Punjab & Sind Bank', 'punjabandsindbank.co.in', 'PSIB', 'public'),
  inBank('HDFC', 'HDFC Bank', 'hdfcbank.com', 'HDFC', 'private'),
  inBank('ICIC', 'ICICI Bank', 'icicibank.com', 'ICIC', 'private'),
  inBank('UTIB', 'Axis Bank', 'axisbank.com', 'UTIB', 'private'),
  inBank('KKBK', 'Kotak Mahindra Bank', 'kotak.com', 'KKBK', 'private'),
  inBank('YESB', 'Yes Bank', 'yesbank.in', 'YESB', 'private'),
  inBank('IDFB', 'IDFC FIRST Bank', 'idfcfirstbank.com', 'IDFB', 'private'),
  inBank('FDRL', 'Federal Bank', 'federalbank.co.in', 'FDRL', 'private'),
  inBank('SIBL', 'South Indian Bank', 'southindianbank.com', 'SIBL', 'private'),
  inBank('KVBL', 'Karur Vysya Bank', 'kvb.co.in', 'KVBL', 'private'),
  inBank('TMBL', 'Tamilnad Mercantile Bank', 'tmb.in', 'TMBL', 'private'),
  inBank('CIUB', 'City Union Bank', 'cityunionbank.com', 'CIUB', 'private'),
  inBank('DCBL', 'DCB Bank', 'dcbbank.com', 'DCBL', 'private'),
  inBank('RBL', 'RBL Bank', 'rblbank.com', 'RATN', 'private'),
  inBank('BAND', 'Bandhan Bank', 'bandhanbank.com', 'BDBL', 'private'),
  inBank('INDBP', 'IndusInd Bank', 'indusind.com', 'INDB', 'private'),
  inBank('CSBK', 'CSB Bank', 'csb.co.in', 'CSBK', 'private'),
  inBank('JAKA', 'Jammu & Kashmir Bank', 'jkbank.com', 'JAKA', 'private'),
  inBank('KARB', 'Karnataka Bank', 'karnatakabank.com', 'KARB', 'private'),
  inBank('DLXB', 'Dhanlaxmi Bank', 'dhanbank.com', 'DLXB', 'private'),
  inBank('NTBL', 'Nainital Bank', 'nainitalbank.co.in', 'NTBL', 'private'),
  inBank('IDBI', 'IDBI Bank', 'idbibank.in', 'IBKL', 'private'),
  inBank('HSBCIN', 'HSBC India', 'hsbc.co.in', 'HSBC', 'foreign'),
  inBank('CITIIN', 'Citibank India', 'citibank.co.in', 'CITI', 'foreign'),
  inBank('SCBL', 'Standard Chartered Bank India', 'sc.com', 'SCBL', 'foreign'),
  inBank('DBSS', 'DBS Bank India', 'dbs.com', 'DBSS', 'foreign'),
  inBank('BARCIN', 'Barclays Bank India', 'barclays.in', 'BARC', 'foreign'),
  inBank('DEUTIN', 'Deutsche Bank India', 'db.com', 'DEUT', 'foreign'),
  inBank('BNPAIN', 'BNP Paribas India', 'bnpparibas.co.in', 'BNPA', 'foreign'),
  inBank('PYTM', 'Paytm Payments Bank', 'paytmbank.com', 'PYTM', 'payments'),
  inBank('AIRP', 'Airtel Payments Bank', 'airtel.in', 'AIRP', 'payments'),
  inBank('IPOS', 'India Post Payments Bank', 'ippbonline.com', 'IPOS', 'payments'),
  inBank('FINO', 'Fino Payments Bank', 'finobank.com', 'FINO', 'payments'),
  inBank('JIOP', 'Jio Payments Bank', 'jiopaymentsbank.com', 'JIOP', 'payments'),
  inBank('NSDL', 'NSDL Payments Bank', 'nsdlbank.com', 'NSPB', 'payments'),
  inBank('AUBL', 'AU Small Finance Bank', 'aubank.in', 'AUBL', 'small_finance'),
  inBank('ESFB', 'Equitas Small Finance Bank', 'equitasbank.com', 'ESFB', 'small_finance'),
  inBank('UTKS', 'Utkarsh Small Finance Bank', 'utkarsh.bank', 'UTKS', 'small_finance'),
  inBank('UJVN', 'Ujjivan Small Finance Bank', 'ujjivansfb.in', 'UJVN', 'small_finance'),
  inBank('SURY', 'Suryoday Small Finance Bank', 'suryodaybank.com', 'SURY', 'small_finance'),
  inBank('JANA', 'Jana Small Finance Bank', 'janabank.com', 'JSFB', 'small_finance'),
  inBank('NESF', 'North East Small Finance Bank', 'nesfb.com', 'NESF', 'small_finance'),
  inBank('ESMF', 'ESAF Small Finance Bank', 'esafbank.com', 'ESMF', 'small_finance'),
  inBank('CLBL', 'Capital Small Finance Bank', 'capitalbank.co.in', 'CLBL', 'small_finance'),
  inBank('UNITY', 'Unity Small Finance Bank', 'theunitybank.com', 'UNBA', 'small_finance'),
  inBank('KCCB', 'Saraswat Co-operative Bank', 'saraswatbank.com', 'SRCB', 'cooperative'),
  inBank('COSB', 'Cosmos Co-operative Bank', 'cosmosbank.com', 'COSB', 'cooperative'),
  inBank('TJSB', 'TJSB Sahakari Bank', 'tjsb.co.in', 'TJSB', 'cooperative'),
];

export const INTERNATIONAL_BANKS: Bank[] = [
  worldBank('JPM', 'JPMorgan Chase', 'United States', 'US', 'jpmorganchase.com'),
  worldBank('BOA', 'Bank of America', 'United States', 'US', 'bankofamerica.com'),
  worldBank('WFC', 'Wells Fargo', 'United States', 'US', 'wellsfargo.com'),
  worldBank('CITIUS', 'Citibank', 'United States', 'US', 'citi.com'),
  worldBank('USB', 'U.S. Bank', 'United States', 'US', 'usbank.com'),
  worldBank('PNC', 'PNC Bank', 'United States', 'US', 'pnc.com'),
  worldBank('GS', 'Goldman Sachs', 'United States', 'US', 'goldmansachs.com'),
  worldBank('MS', 'Morgan Stanley', 'United States', 'US', 'morganstanley.com'),
  worldBank('HSBC', 'HSBC', 'United Kingdom', 'GB', 'hsbc.com'),
  worldBank('BARC', 'Barclays', 'United Kingdom', 'GB', 'barclays.co.uk'),
  worldBank('LLOYDS', 'Lloyds Bank', 'United Kingdom', 'GB', 'lloydsbank.com'),
  worldBank('NWBK', 'NatWest', 'United Kingdom', 'GB', 'natwest.com'),
  worldBank('STAN', 'Standard Chartered', 'United Kingdom', 'GB', 'sc.com'),
  worldBank('DBK', 'Deutsche Bank', 'Germany', 'DE', 'db.com'),
  worldBank('CBK', 'Commerzbank', 'Germany', 'DE', 'commerzbank.com'),
  worldBank('BNPA', 'BNP Paribas', 'France', 'FR', 'bnpparibas.com'),
  worldBank('SOGE', 'Société Générale', 'France', 'FR', 'societegenerale.com'),
  worldBank('SANT', 'Santander', 'Spain', 'ES', 'santander.com'),
  worldBank('BBVA', 'BBVA', 'Spain', 'ES', 'bbva.com'),
  worldBank('INGB', 'ING', 'Netherlands', 'NL', 'ing.com'),
  worldBank('RABO', 'Rabobank', 'Netherlands', 'NL', 'rabobank.com'),
  worldBank('UBS', 'UBS', 'Switzerland', 'CH', 'ubs.com'),
  worldBank('CS', 'Credit Suisse', 'Switzerland', 'CH', 'credit-suisse.com'),
  worldBank('UCG', 'UniCredit', 'Italy', 'IT', 'unicreditgroup.eu'),
  worldBank('ISP', 'Intesa Sanpaolo', 'Italy', 'IT', 'intesasanpaolo.com'),
  worldBank('RBC', 'Royal Bank of Canada', 'Canada', 'CA', 'rbc.com'),
  worldBank('TD', 'TD Bank', 'Canada', 'CA', 'td.com'),
  worldBank('BMO', 'BMO', 'Canada', 'CA', 'bmo.com'),
  worldBank('ANZ', 'ANZ', 'Australia', 'AU', 'anz.com'),
  worldBank('CBA', 'Commonwealth Bank', 'Australia', 'AU', 'commbank.com.au'),
  worldBank('NAB', 'NAB', 'Australia', 'AU', 'nab.com.au'),
  worldBank('WBC', 'Westpac', 'Australia', 'AU', 'westpac.com.au'),
  worldBank('DBS', 'DBS Bank', 'Singapore', 'SG', 'dbs.com'),
  worldBank('OCBC', 'OCBC', 'Singapore', 'SG', 'ocbc.com'),
  worldBank('UOB', 'UOB', 'Singapore', 'SG', 'uob.com.sg'),
  worldBank('ENBD', 'Emirates NBD', 'United Arab Emirates', 'AE', 'emiratesnbd.com'),
  worldBank('ADCB', 'ADCB', 'United Arab Emirates', 'AE', 'adcb.com'),
  worldBank('MASH', 'Mashreq', 'United Arab Emirates', 'AE', 'mashreqbank.com'),
  worldBank('QNB', 'QNB', 'Qatar', 'QA', 'qnb.com'),
  worldBank('MUFG', 'MUFG Bank', 'Japan', 'JP', 'mufg.jp'),
  worldBank('MIZU', 'Mizuho Bank', 'Japan', 'JP', 'mizuhobank.com'),
  worldBank('SMBC', 'SMBC', 'Japan', 'JP', 'smbc.co.jp'),
  worldBank('ICBC', 'ICBC', 'China', 'CN', 'icbc.com.cn'),
  worldBank('CCB', 'China Construction Bank', 'China', 'CN', 'ccb.com'),
  worldBank('BOC', 'Bank of China', 'China', 'CN', 'boc.cn'),
  worldBank('ABC', 'Agricultural Bank of China', 'China', 'CN', 'abchina.com'),
  worldBank('HANGS', 'Hang Seng Bank', 'Hong Kong', 'HK', 'hangseng.com'),
  worldBank('BOK', 'Bank of Korea / KB Kookmin', 'South Korea', 'KR', 'kbfg.com'),
  worldBank('SHB', 'Shinhan Bank', 'South Korea', 'KR', 'shinhan.com'),
  worldBank('ITAU', 'Itaú Unibanco', 'Brazil', 'BR', 'itau.com.br'),
  worldBank('BBD', 'Banco do Brasil', 'Brazil', 'BR', 'bb.com.br'),
  worldBank('STDZA', 'Standard Bank', 'South Africa', 'ZA', 'standardbank.co.za'),
];

export const BANKS: Bank[] = [...INDIAN_BANKS, ...INTERNATIONAL_BANKS];

export function bankLogoUrl(domain: string): string {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;
}

export function withBankLogo<T extends Bank>(bank: T) {
  return {
    ...bank,
    logoUrl: bankLogoUrl(bank.domain),
  };
}

export function findBankByCode(code: string): Bank | undefined {
  return BANKS.find((b) => b.code === code.toUpperCase());
}

export function searchBanks(query?: string, region?: string): Bank[] {
  let list = BANKS;
  if (region === 'india' || region === 'international') {
    list = list.filter((b) => b.region === region);
  }
  if (!query || !query.trim()) return list.map(withBankLogo);
  const q = query.trim().toLowerCase();
  return list
    .filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.code.toLowerCase().includes(q) ||
        b.country.toLowerCase().includes(q) ||
        (b.ifscPrefix && b.ifscPrefix.toLowerCase().includes(q))
    )
    .map(withBankLogo);
}
