export type AccountType = 'Cash' | 'Bank Account' | 'UPI' | 'Credit Card';

export interface Account {
  id: number;
  user_id?: number;
  name: string;
  type: AccountType;
  balance: number | string;
  currency?: string;
  created_at?: string;
  transaction_count?: number;
}

export interface AccountPayload {
  name: string;
  type: AccountType;
  balance: number;
}

export interface AccountSummary {
  accounts: Account[];
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
}
