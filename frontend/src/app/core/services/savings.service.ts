import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { SavingsGoal, SavingsGoalPayload } from '../models/savings.model';
import { ApiResponse } from '../models/dashboard.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class SavingsService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/savings`;

  goals = signal<SavingsGoal[]>([]);
  loading = signal<boolean>(false);

  loadGoals(): Observable<ApiResponse<SavingsGoal[]>> {
    this.loading.set(true);
    return this.http.get<ApiResponse<SavingsGoal[]>>(this.apiUrl).pipe(
      tap({
        next: (res) => {
          this.goals.set(res.data);
          this.loading.set(false);
        },
        error: () => this.loading.set(false)
      })
    );
  }

  createGoal(payload: SavingsGoalPayload): Observable<ApiResponse<{ id: number }>> {
    return this.http.post<ApiResponse<{ id: number }>>(this.apiUrl, payload).pipe(
      tap(() => this.loadGoals().subscribe())
    );
  }

  contribute(id: number, amount: number): Observable<ApiResponse<{ id: number; added: number }>> {
    return this.http.post<ApiResponse<{ id: number; added: number }>>(`${this.apiUrl}/${id}/contribute`, { amount }).pipe(
      tap(() => this.loadGoals().subscribe())
    );
  }

  deleteGoal(id: number): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${this.apiUrl}/${id}`).pipe(
      tap(() => this.loadGoals().subscribe())
    );
  }
}
