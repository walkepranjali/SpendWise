import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CategoryService } from '../../core/services/category.service';
import { NotificationService } from '../../core/services/notification.service';
import { Category, CategoryType } from '../../core/models/category.model';

@Component({
  selector: 'app-category-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="category-page">
      <!-- Header -->
      <div class="page-header">
        <div>
          <h1 class="page-title">Category Architecture</h1>
          <p class="page-subtitle">Manage user-isolated expense and income categories with referential deletion protection</p>
        </div>
        <button class="btn btn-primary" (click)="openAddModal()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          Add New Category
        </button>
      </div>

      <!-- Categories Grid -->
      <div class="categories-grid" *ngIf="!categoryService.loading()">
        <div *ngFor="let cat of categoryService.categories()" class="category-card">
          <div class="category-card-header">
            <div class="category-title-group">
              <span class="color-preview" [style.background-color]="cat.color"></span>
              <div>
                <h3 class="category-name">{{ cat.name }}</h3>
                <span class="category-type-tag" [ngClass]="cat.type">{{ cat.type }}</span>
              </div>
            </div>
            <span class="status-badge" [class.in-use]="(cat.expense_count || 0) > 0">
              {{ (cat.expense_count || 0) > 0 ? (cat.expense_count + ' in use') : 'Unused' }}
            </span>
          </div>

          <div class="category-metrics">
            <div class="metric-row">
              <span class="metric-label">Transactions Linked:</span>
              <span class="metric-val">{{ cat.expense_count || 0 }}</span>
            </div>
            <div class="metric-row">
              <span class="metric-label">Total Outflow / Inflow:</span>
              <span class="metric-val text-dark font-bold">₹{{ (cat.total_spent || 0) | number:'1.2-2' }}</span>
            </div>
          </div>

          <div class="category-actions">
            <button class="btn btn-sm btn-outline" (click)="openEditModal(cat)">
              Rename / Edit
            </button>
            <button 
              class="btn btn-sm btn-danger-outline" 
              (click)="confirmDelete(cat)"
              [disabled]="(cat.expense_count || 0) > 0"
              [title]="(cat.expense_count || 0) > 0 ? 'Cannot delete category that is currently in use' : 'Delete category'"
            >
              Delete
            </button>
          </div>
        </div>
      </div>

      <!-- Loading State -->
      <div *ngIf="categoryService.loading()" class="loading-state">
        <div class="spinner"></div>
        <p>Loading categories...</p>
      </div>

      <!-- Add/Edit Category Modal -->
      <div class="modal-backdrop" *ngIf="showModal" (click)="onBackdropClick($event)">
        <div class="modal-dialog">
          <div class="modal-header">
            <div>
              <h3 class="modal-title">{{ isEditMode ? 'Rename Category' : 'Create Category' }}</h3>
              <p class="modal-subtitle">{{ isEditMode ? 'Modify category name or theme color' : 'Define an expense or income category' }}</p>
            </div>
            <button type="button" class="close-btn" (click)="closeModal()">×</button>
          </div>

          <form [formGroup]="categoryForm" (ngSubmit)="onSubmit()" class="modal-body">
            <div class="form-group">
              <label>Classification</label>
              <div class="type-selector">
                <button 
                  type="button" 
                  class="type-pill-btn" 
                  [class.active]="categoryForm.get('type')?.value === 'expense'"
                  (click)="categoryForm.patchValue({ type: 'expense' })"
                >
                  Expense
                </button>
                <button 
                  type="button" 
                  class="type-pill-btn" 
                  [class.active]="categoryForm.get('type')?.value === 'income'"
                  (click)="categoryForm.patchValue({ type: 'income' })"
                >
                  Income
                </button>
              </div>
            </div>

            <div class="form-group">
              <label for="name">Category Name <span class="required">*</span></label>
              <input 
                id="name" 
                type="text" 
                formControlName="name" 
                placeholder="e.g. Subscriptions, Fitness, Consulting" 
                class="form-control"
                [class.is-invalid]="isFieldInvalid('name')"
              />
              <div *ngIf="isFieldInvalid('name')" class="invalid-feedback">
                Category name is required (max 50 characters).
              </div>
            </div>

            <div class="form-group">
              <label>Color Palette</label>
              <div class="color-palette">
                <button 
                  type="button" 
                  *ngFor="let c of colorPresets" 
                  class="color-chip" 
                  [style.background-color]="c"
                  [class.selected]="categoryForm.get('color')?.value === c"
                  (click)="categoryForm.patchValue({ color: c })"
                ></button>
                <input 
                  type="color" 
                  formControlName="color" 
                  class="custom-color-picker" 
                  title="Choose custom color"
                />
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="closeModal()" [disabled]="submitting">
                Cancel
              </button>
              <button type="submit" class="btn btn-primary" [disabled]="categoryForm.invalid || submitting">
                {{ submitting ? 'Saving...' : (isEditMode ? 'Save Changes' : 'Create Category') }}
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Delete Confirmation Modal -->
      <div class="modal-backdrop" *ngIf="categoryToDelete">
        <div class="confirm-dialog">
          <div class="confirm-icon">⚠️</div>
          <h3 class="confirm-title">Delete Category?</h3>
          <p class="confirm-text">
            Are you sure you want to delete category <strong>"{{ categoryToDelete.name }}"</strong>? This cannot be undone.
          </p>
          <div class="confirm-actions">
            <button class="btn btn-secondary" (click)="categoryToDelete = null" [disabled]="deleting">Cancel</button>
            <button class="btn btn-danger" (click)="executeDelete()" [disabled]="deleting">
              {{ deleting ? 'Deleting...' : 'Yes, Delete' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .category-page { padding: 32px; max-width: 1300px; margin: 0 auto; }
    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 28px; }
    .page-title { font-size: 24px; font-weight: 700; color: #0f172a; margin: 0 0 6px 0; }
    .page-subtitle { font-size: 14px; color: #64748b; margin: 0; }
    .btn {
      display: inline-flex; align-items: center; gap: 8px; padding: 10px 18px; border-radius: 8px;
      font-size: 13.5px; font-weight: 600; cursor: pointer; border: none; text-decoration: none;
    }
    .btn-primary { background: #4f46e5; color: #ffffff; }
    .btn-secondary { background: #f1f5f9; color: #475569; }
    .btn-sm { padding: 6px 12px; font-size: 12.5px; border-radius: 6px; }
    .btn-outline { background: #ffffff; border: 1px solid #cbd5e1; color: #334155; }
    .btn-danger-outline { background: #ffffff; border: 1px solid #fecaca; color: #ef4444; }
    .btn-danger-outline:disabled { opacity: 0.4; cursor: not-allowed; }
    .btn-danger { background: #ef4444; color: #ffffff; }

    .categories-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 20px; }
    .category-card {
      background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; padding: 20px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05); display: flex; flex-direction: column; justify-content: space-between; gap: 16px;
    }
    .category-card-header { display: flex; justify-content: space-between; align-items: center; }
    .category-title-group { display: flex; align-items: center; gap: 10px; }
    .color-preview { width: 14px; height: 14px; border-radius: 4px; flex-shrink: 0; }
    .category-name { font-size: 15px; font-weight: 700; color: #0f172a; margin: 0; }
    .category-type-tag { font-size: 11px; text-transform: uppercase; font-weight: 600; color: #64748b; }
    .category-type-tag.income { color: #10b981; }
    .status-badge { font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 12px; background: #f1f5f9; color: #64748b; }
    .status-badge.in-use { background: #ecfdf5; color: #059669; }
    .category-metrics { display: flex; flex-direction: column; gap: 8px; background: #f8fafc; padding: 12px; border-radius: 8px; }
    .metric-row { display: flex; justify-content: space-between; font-size: 13px; }
    .metric-label { color: #64748b; }
    .metric-val { font-weight: 600; color: #334155; }
    .text-dark { color: #0f172a; }
    .font-bold { font-weight: 700; }
    .category-actions { display: flex; justify-content: flex-end; gap: 8px; padding-top: 10px; border-top: 1px solid #f1f5f9; }

    .type-selector { display: flex; gap: 8px; }
    .type-pill-btn {
      padding: 6px 14px; border-radius: 6px; border: 1px solid #cbd5e1; background: #ffffff;
      font-size: 12.5px; font-weight: 600; cursor: pointer; color: #475569;
    }
    .type-pill-btn.active { background: #4f46e5; color: #ffffff; border-color: #4f46e5; }

    .modal-backdrop {
      position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(15, 23, 42, 0.6);
      backdrop-filter: blur(4px); z-index: 1050; display: flex; align-items: center; justify-content: center; padding: 16px;
    }
    .modal-dialog { background: #ffffff; border-radius: 12px; width: 100%; max-width: 440px; padding: 24px; }
    .modal-header { display: flex; justify-content: space-between; margin-bottom: 16px; }
    .modal-title { font-size: 18px; font-weight: 700; color: #0f172a; margin: 0 0 4px 0; }
    .modal-subtitle { font-size: 13px; color: #64748b; margin: 0; }
    .close-btn { background: none; border: none; font-size: 22px; color: #94a3b8; cursor: pointer; }
    .modal-body { display: flex; flex-direction: column; gap: 14px; }
    .form-group { display: flex; flex-direction: column; gap: 6px; }
    label { font-size: 13px; font-weight: 600; color: #334155; }
    .required { color: #ef4444; }
    .form-control { padding: 9px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 14px; outline: none; }
    .color-palette { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .color-chip { width: 28px; height: 28px; border-radius: 6px; border: 2px solid transparent; cursor: pointer; }
    .color-chip.selected { border-color: #0f172a; }
    .custom-color-picker { width: 34px; height: 32px; border: 1px solid #cbd5e1; border-radius: 6px; cursor: pointer; }
    .modal-footer { display: flex; justify-content: flex-end; gap: 10px; margin-top: 10px; }
    .confirm-dialog { background: #ffffff; border-radius: 12px; padding: 24px; max-width: 400px; text-align: center; }
    .confirm-icon { font-size: 32px; margin-bottom: 10px; }
    .confirm-title { font-size: 18px; font-weight: 700; margin: 0 0 8px 0; }
    .confirm-text { font-size: 14px; color: #64748b; margin-bottom: 20px; }
    .confirm-actions { display: flex; justify-content: center; gap: 12px; }
    .loading-state { text-align: center; padding: 48px; color: #64748b; }
    .spinner { width: 32px; height: 32px; border: 3px solid #e2e8f0; border-top-color: #4f46e5; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 12px auto; }
    @keyframes spin { to { transform: rotate(360deg); } }
  `]
})
export class CategoryListComponent implements OnInit {
  categoryService = inject(CategoryService);
  private notification = inject(NotificationService);
  private fb = inject(FormBuilder);

  showModal = false;
  isEditMode = false;
  selectedCategoryForEdit: Category | null = null;
  submitting = false;

  categoryToDelete: Category | null = null;
  deleting = false;

  colorPresets = [
    '#ef4444', '#f97316', '#f59e0b', '#10b981', '#06b6d4', 
    '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#64748b'
  ];

  categoryForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(50)]],
    type: ['expense', [Validators.required]],
    color: ['#6366f1', [Validators.required]]
  });

  ngOnInit(): void {
    this.categoryService.loadCategories().subscribe();
  }

  isFieldInvalid(field: string): boolean {
    const ctrl = this.categoryForm.get(field);
    return !!(ctrl && ctrl.invalid && (ctrl.dirty || ctrl.touched));
  }

  openAddModal(): void {
    this.isEditMode = false;
    this.selectedCategoryForEdit = null;
    this.categoryForm.reset({ name: '', type: 'expense', color: '#6366f1' });
    this.showModal = true;
  }

  openEditModal(cat: Category): void {
    this.isEditMode = true;
    this.selectedCategoryForEdit = cat;
    this.categoryForm.setValue({
      name: cat.name,
      type: cat.type || 'expense',
      color: cat.color || '#6366f1'
    });
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.selectedCategoryForEdit = null;
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop')) {
      this.closeModal();
    }
  }

  onSubmit(): void {
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      return;
    }

    this.submitting = true;
    const formVal = this.categoryForm.value;

    if (this.isEditMode && this.selectedCategoryForEdit) {
      this.categoryService.updateCategory(this.selectedCategoryForEdit.id, formVal).subscribe({
        next: () => {
          this.submitting = false;
          this.notification.success('Category updated successfully!');
          this.closeModal();
        },
        error: (err) => {
          this.submitting = false;
          this.notification.error(err.error?.message || 'Failed to update category');
        }
      });
    } else {
      this.categoryService.createCategory(formVal).subscribe({
        next: () => {
          this.submitting = false;
          this.notification.success('Category created successfully!');
          this.closeModal();
        },
        error: (err) => {
          this.submitting = false;
          this.notification.error(err.error?.message || 'Failed to create category');
        }
      });
    }
  }

  confirmDelete(cat: Category): void {
    if ((cat.expense_count || 0) > 0) {
      this.notification.error(`Cannot delete "${cat.name}" because it is currently linked to ${cat.expense_count} transaction(s).`);
      return;
    }
    this.categoryToDelete = cat;
  }

  executeDelete(): void {
    if (!this.categoryToDelete) return;

    this.deleting = true;
    this.categoryService.deleteCategory(this.categoryToDelete.id).subscribe({
      next: () => {
        this.deleting = false;
        this.notification.success('Category deleted successfully!');
        this.categoryToDelete = null;
      },
      error: (err) => {
        this.deleting = false;
        this.notification.error(err.error?.message || 'Failed to delete category');
      }
    });
  }
}
