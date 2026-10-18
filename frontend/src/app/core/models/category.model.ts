export type CategoryType = 'expense' | 'income';

export interface Category {
  id: number;
  user_id?: number | null;
  name: string;
  type?: CategoryType;
  color: string;
  created_at?: string;
  expense_count?: number;
  total_spent?: number;
}

export interface CategoryPayload {
  name: string;
  type?: CategoryType;
  color?: string;
}
