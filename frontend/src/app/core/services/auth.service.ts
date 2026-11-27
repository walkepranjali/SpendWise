import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { User, LoginCredentials, RegisterCredentials, AuthResponse } from '../models/auth.model';
import { ApiResponse } from '../models/dashboard.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private apiUrl = `${environment.apiUrl}/auth`;

  currentUser = signal<User | null>(this.getStoredUser());
  token = signal<string | null>(this.getStoredToken());
  isAuthenticated = computed(() => !!this.currentUser() && !!this.token());

  private getStoredToken(): string | null {
    return localStorage.getItem('spendwise_token');
  }

  private getStoredUser(): User | null {
    const raw = localStorage.getItem('spendwise_user');
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  login(credentials: LoginCredentials): Observable<ApiResponse<AuthResponse>> {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.apiUrl}/login`, credentials).pipe(
      tap(res => {
        if (res.success && res.data) {
          this.setSession(res.data.token, res.data.user);
        }
      })
    );
  }

  register(credentials: RegisterCredentials): Observable<ApiResponse<AuthResponse>> {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.apiUrl}/register`, credentials).pipe(
      tap(res => {
        if (res.success && res.data) {
          this.setSession(res.data.token, res.data.user);
        }
      })
    );
  }

  updateProfile(payload: { name?: string; currency?: string; currentPassword?: string; newPassword?: string }): Observable<ApiResponse<{ user: User; token: string }>> {
    return this.http.put<ApiResponse<{ user: User; token: string }>>(`${this.apiUrl}/profile`, payload).pipe(
      tap(res => {
        if (res.success && res.data?.user) {
          if (res.data.token) {
            this.setSession(res.data.token, res.data.user);
          } else {
            localStorage.setItem('spendwise_user', JSON.stringify(res.data.user));
            this.currentUser.set(res.data.user);
          }
        }
      })
    );
  }

  private setSession(token: string, user: User): void {
    localStorage.setItem('spendwise_token', token);
    localStorage.setItem('spendwise_user', JSON.stringify(user));
    this.token.set(token);
    this.currentUser.set(user);
  }

  logout(): void {
    localStorage.removeItem('spendwise_token');
    localStorage.removeItem('spendwise_user');
    this.token.set(null);
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }
}
