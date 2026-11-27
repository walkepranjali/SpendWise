import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { Expense, ExpensePayload, ExpenseFilters, PaginationMetadata } from '../models/expense.model';
import { ApiResponse } from '../models/dashboard.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ExpenseService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/expenses`;

  expenses = signal<Expense[]>([]);
  pagination = signal<PaginationMetadata | null>(null);
  loading = signal<boolean>(false);
  activeFilters = signal<ExpenseFilters>({ page: 1, limit: 15 });

  loadExpenses(filters: ExpenseFilters = {}): Observable<ApiResponse<Expense[]>> {
    this.loading.set(true);
    const mergedFilters = { ...this.activeFilters(), ...filters };
    this.activeFilters.set(mergedFilters);

    let params = new HttpParams();
    if (mergedFilters.search) params = params.set('search', mergedFilters.search);
    if (mergedFilters.category_id) params = params.set('category_id', mergedFilters.category_id.toString());
    if (mergedFilters.account_id) params = params.set('account_id', mergedFilters.account_id.toString());
    if (mergedFilters.type) params = params.set('type', mergedFilters.type);
    if (mergedFilters.start_date) params = params.set('start_date', mergedFilters.start_date);
    if (mergedFilters.end_date) params = params.set('end_date', mergedFilters.end_date);
    if (mergedFilters.sort_by) params = params.set('sort_by', mergedFilters.sort_by);
    if (mergedFilters.sort_order) params = params.set('sort_order', mergedFilters.sort_order);
    if (mergedFilters.page) params = params.set('page', mergedFilters.page.toString());
    if (mergedFilters.limit) params = params.set('limit', mergedFilters.limit.toString());

    return this.http.get<ApiResponse<Expense[]>>(this.apiUrl, { params }).pipe(
      tap({
        next: (res) => {
          this.expenses.set(res.data);
          if (res.pagination) {
            this.pagination.set(res.pagination);
          }
          this.loading.set(false);
        },
        error: () => this.loading.set(false)
      })
    );
  }

  getExpenseById(id: number): Observable<ApiResponse<Expense>> {
    return this.http.get<ApiResponse<Expense>>(`${this.apiUrl}/${id}`);
  }

  createExpense(payload: ExpensePayload): Observable<ApiResponse<Expense>> {
    return this.http.post<ApiResponse<Expense>>(this.apiUrl, payload).pipe(
      tap(() => this.loadExpenses(this.activeFilters()).subscribe())
    );
  }

  updateExpense(id: number, payload: ExpensePayload): Observable<ApiResponse<Expense>> {
    return this.http.put<ApiResponse<Expense>>(`${this.apiUrl}/${id}`, payload).pipe(
      tap(() => this.loadExpenses(this.activeFilters()).subscribe())
    );
  }

  deleteExpense(id: number): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${this.apiUrl}/${id}`).pipe(
      tap(() => this.loadExpenses(this.activeFilters()).subscribe())
    );
  }

  deleteBulk(ids: number[]): Observable<ApiResponse<any>> {
    return this.http.request<ApiResponse<any>>('delete', `${this.apiUrl}/bulk`, { body: { ids } }).pipe(
      tap(() => this.loadExpenses(this.activeFilters()).subscribe())
    );
  }

  exportCsv(filters: ExpenseFilters = {}): void {
    let params = new HttpParams().set('limit', 'all');
    if (filters.search) params = params.set('search', filters.search);
    if (filters.category_id) params = params.set('category_id', filters.category_id.toString());
    if (filters.account_id) params = params.set('account_id', filters.account_id.toString());
    if (filters.type) params = params.set('type', filters.type);
    if (filters.start_date) params = params.set('start_date', filters.start_date);
    if (filters.end_date) params = params.set('end_date', filters.end_date);

    this.http.get<ApiResponse<Expense[]>>(this.apiUrl, { params }).subscribe(res => {
      if (!res.data || res.data.length === 0) return;

      const headers = ['ID', 'Date', 'Type', 'Category', 'Account', 'Amount', 'Payment Method', 'Description', 'Notes', 'Tags'];
      const rows = res.data.map(e => [
        e.id,
        `"${e.expense_date}"`,
        `"${e.type.toUpperCase()}"`,
        `"${e.category_name || ''}"`,
        `"${e.account_name || 'N/A'}"`,
        e.amount,
        `"${e.payment_method}"`,
        `"${(e.description || '').replace(/"/g, '""')}"`,
        `"${(e.notes || '').replace(/"/g, '""')}"`,
        `"${(e.tags || '').replace(/"/g, '""')}"`
      ]);

      const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `SpendWise_Export_${new Date().toISOString().substring(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    });
  }
}
