import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { Category, CategoryPayload } from '../models/category.model';
import { ApiResponse } from '../models/dashboard.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CategoryService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/categories`;

  // Signals
  categories = signal<Category[]>([]);
  loading = signal<boolean>(false);

  loadCategories(): Observable<ApiResponse<Category[]>> {
    this.loading.set(true);
    return this.http.get<ApiResponse<Category[]>>(this.apiUrl).pipe(
      tap({
        next: (res) => {
          this.categories.set(res.data);
          this.loading.set(false);
        },
        error: () => this.loading.set(false)
      })
    );
  }

  createCategory(payload: CategoryPayload): Observable<ApiResponse<Category>> {
    return this.http.post<ApiResponse<Category>>(this.apiUrl, payload).pipe(
      tap(() => this.loadCategories().subscribe())
    );
  }

  updateCategory(id: number, payload: CategoryPayload): Observable<ApiResponse<Category>> {
    return this.http.put<ApiResponse<Category>>(`${this.apiUrl}/${id}`, payload).pipe(
      tap(() => this.loadCategories().subscribe())
    );
  }

  deleteCategory(id: number): Observable<ApiResponse<{ id: number; name: string }>> {
    return this.http.delete<ApiResponse<{ id: number; name: string }>>(`${this.apiUrl}/${id}`).pipe(
      tap(() => this.loadCategories().subscribe())
    );
  }
}
