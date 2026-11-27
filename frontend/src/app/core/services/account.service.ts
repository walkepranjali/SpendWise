import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { Account, AccountPayload, AccountSummary } from '../models/account.model';
import { ApiResponse } from '../models/dashboard.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AccountService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/accounts`;

  accounts = signal<Account[]>([]);
  summary = signal<AccountSummary | null>(null);
  loading = signal<boolean>(false);

  loadAccounts(): Observable<ApiResponse<Account[]>> {
    this.loading.set(true);
    return this.http.get<ApiResponse<Account[]>>(this.apiUrl).pipe(
      tap({
        next: (res) => {
          this.accounts.set(res.data);
          this.loading.set(false);
        },
        error: () => this.loading.set(false)
      })
    );
  }

  loadSummary(): Observable<ApiResponse<AccountSummary>> {
    return this.http.get<ApiResponse<AccountSummary>>(`${this.apiUrl}/summary`).pipe(
      tap(res => this.summary.set(res.data))
    );
  }

  createAccount(payload: AccountPayload): Observable<ApiResponse<Account>> {
    return this.http.post<ApiResponse<Account>>(this.apiUrl, payload).pipe(
      tap(() => {
        this.loadAccounts().subscribe();
        this.loadSummary().subscribe();
      })
    );
  }

  updateAccount(id: number, payload: AccountPayload): Observable<ApiResponse<Account>> {
    return this.http.put<ApiResponse<Account>>(`${this.apiUrl}/${id}`, payload).pipe(
      tap(() => {
        this.loadAccounts().subscribe();
        this.loadSummary().subscribe();
      })
    );
  }

  deleteAccount(id: number): Observable<ApiResponse<{ id: number; name: string }>> {
    return this.http.delete<ApiResponse<{ id: number; name: string }>>(`${this.apiUrl}/${id}`).pipe(
      tap(() => {
        this.loadAccounts().subscribe();
        this.loadSummary().subscribe();
      })
    );
  }
}
