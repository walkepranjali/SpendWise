export type PaymentMethod = 'Cash' | 'Credit Card' | 'Debit Card' | 'UPI' | 'Net Banking';
export type TransactionType = 'expense' | 'income';

export interface Expense {
  id: number;
  user_id?: number;
  category_id: number;
  category_name?: string;
  category_color?: string;
  account_id?: number | null;
  account_name?: string;
  account_type?: string;
  type: TransactionType;
  amount: number | string;
  expense_date: string;
  payment_method: PaymentMethod;
  description: string;
  notes?: string | null;
  tags?: string | null;
  is_recurring?: boolean | number;
  created_at?: string;
  updated_at?: string;
}

export interface ExpensePayload {
  category_id: number;
  account_id?: number | null;
  type?: TransactionType;
  amount: number;
  expense_date: string;
  payment_method: PaymentMethod;
  description: string;
  notes?: string | null;
  tags?: string | null;
  is_recurring?: boolean | number;
}

export interface ExpenseFilters {
  search?: string;
  category_id?: number | string;
  account_id?: number | string;
  type?: TransactionType | '';
  start_date?: string;
  end_date?: string;
  min_amount?: number;
  max_amount?: number;
  sort_by?: string;
  sort_order?: 'ASC' | 'DESC';
  page?: number;
  limit?: number | string;
}

export interface PaginationMetadata {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  limit: number;
  totalExpense: number;
  totalIncome: number;
  netCashFlow: number;
}
