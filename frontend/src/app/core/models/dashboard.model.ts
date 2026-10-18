import { Expense } from './expense.model';
import { Account } from './account.model';

export interface DashboardMetrics {
  totalExpenseMonth: number;
  totalIncomeMonth: number;
  netMonth: number;
  savingsRate: number;
  monthExpenseCount: number;
  monthIncomeCount: number;
  totalExpenseToday: number;
  totalIncomeToday: number;
  avgDailySpending: number;
  momExpenseChange: number;
  totalAllTimeExpense: number;
  totalAllTimeIncome: number;
  totalNetWorth: number;
  totalAssets: number;
  totalLiabilities: number;
  totalTransactions: number;
  daysInMonthElapsed: number;
}

export interface CategoryBreakdown {
  category_id: number;
  category_name: string;
  category_color: string;
  total_amount: number;
  transaction_count: number;
  percentage: number;
}

export interface MonthlyTrendPoint {
  month_label: string;
  month_key: string;
  income: number;
  expense: number;
}

export interface DashboardSummary {
  metrics: DashboardMetrics;
  categoryBreakdown: CategoryBreakdown[];
  monthlyTrend: MonthlyTrendPoint[];
  accounts: Account[];
  recentTransactions: Expense[];
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  count?: number;
  data: T;
  pagination?: any;
  errors?: string[];
}
