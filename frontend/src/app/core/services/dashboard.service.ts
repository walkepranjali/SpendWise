import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { DashboardSummary, ApiResponse } from '../models/dashboard.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/dashboard/summary`;

  summary = signal<DashboardSummary | null>(null);
  loading = signal<boolean>(false);

  loadSummary(): Observable<ApiResponse<DashboardSummary>> {
    this.loading.set(true);
    return this.http.get<ApiResponse<DashboardSummary>>(this.apiUrl).pipe(
      tap({
        next: (res) => {
          this.summary.set(res.data);
          this.loading.set(false);
        },
        error: () => this.loading.set(false)
      })
    );
  }
}
