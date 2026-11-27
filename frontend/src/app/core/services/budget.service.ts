import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { BudgetSummary, HistoricalBudget } from '../models/budget.model';
import { ApiResponse } from '../models/dashboard.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class BudgetService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/budgets`;

  summary = signal<BudgetSummary | null>(null);
  history = signal<HistoricalBudget[]>([]);
  loading = signal<boolean>(false);

  loadBudgets(month?: string): Observable<ApiResponse<BudgetSummary>> {
    this.loading.set(true);
    const url = month ? `${this.apiUrl}?month=${month}` : this.apiUrl;
    return this.http.get<ApiResponse<BudgetSummary>>(url).pipe(
      tap({
        next: (res) => {
          this.summary.set(res.data);
          this.loading.set(false);
        },
        error: () => this.loading.set(false)
      })
    );
  }

  loadHistory(): Observable<ApiResponse<HistoricalBudget[]>> {
    return this.http.get<ApiResponse<HistoricalBudget[]>>(`${this.apiUrl}/history`).pipe(
      tap(res => this.history.set(res.data))
    );
  }

  setBudget(payload: { category_id: number | null; amount: number; month: string }): Observable<ApiResponse<BudgetSummary>> {
    return this.http.post<ApiResponse<BudgetSummary>>(this.apiUrl, payload).pipe(
      tap(res => this.summary.set(res.data))
    );
  }

  deleteBudget(id: number): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${this.apiUrl}/${id}`).pipe(
      tap(() => this.loadBudgets().subscribe())
    );
  }
}
