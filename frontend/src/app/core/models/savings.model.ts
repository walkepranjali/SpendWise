export interface SavingsGoal {
  id: number;
  user_id: number;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date: string;
  days_remaining?: number;
  progress_percentage: number;
  is_completed: boolean;
  created_at?: string;
}

export interface SavingsGoalPayload {
  name: string;
  target_amount: number;
  current_amount?: number;
  target_date: string;
}
