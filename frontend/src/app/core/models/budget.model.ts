export type BudgetStatus = 'NORMAL' | 'WARNING' | 'EXCEEDED';

export interface Budget {
  id: number;
  user_id: number;
  category_id: number | null;
  category_name?: string | null;
  category_color?: string | null;
  budget_amount: number;
  total_spent: number;
  remaining_balance: number;
  utilization_percentage: number;
  status: BudgetStatus;
  is_overall: boolean;
  month: string;
}

export interface BudgetSummary {
  month: string;
  totalSpent: number;
  budgets: Budget[];
}

export interface HistoricalBudget {
  month: string;
  overall_budget: number;
  actual_spent: number;
}
