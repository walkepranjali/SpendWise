import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { BudgetService } from '../../core/services/budget.service';
import { CategoryService } from '../../core/services/category.service';
import { NotificationService } from '../../core/services/notification.service';
import { Budget } from '../../core/models/budget.model';

@Component({
  selector: 'app-budget-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  template: `
    <div class="budgets-page">
      <div class="page-header">
        <div>
          <h1 class="page-title">Budgets & Limits</h1>
          <p class="page-subtitle">Set monthly targets, track spending utilization, and prevent budget overruns</p>
        </div>
        <div class="header-actions">
          <input 
            type="month" 
            [(ngModel)]="selectedMonth" 
            (ngModelChange)="onMonthChange()" 
            class="form-control month-input"
          />
          <button class="btn btn-primary" (click)="openSetModal()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            Set Budget
          </button>
        </div>
      </div>

      <!-- Budget Cards / Content -->
      <div *ngIf="budgetService.summary() as summary" class="budget-content">
        <!-- Overall Monthly Budget Card -->
        <div class="overall-card" *ngIf="getOverallBudget(summary.budgets) as overall; else noOverall">
          <div class="overall-header">
            <div>
              <span class="pill-badge">Overall Monthly Budget</span>
              <h2 class="overall-title">Month of {{ summary.month }}</h2>
            </div>
            <div class="status-pill" [ngClass]="overall.status.toLowerCase()">
              {{ overall.status }} ({{ overall.utilization_percentage }}%)
            </div>
          </div>

          <div class="overall-metrics">
            <div class="metric">
              <span class="m-label">Target Budget</span>
              <span class="m-val">₹{{ overall.budget_amount | number:'1.2-2' }}</span>
            </div>
            <div class="metric">
              <span class="m-label">Total Outflow</span>
              <span class="m-val text-dark">₹{{ overall.total_spent | number:'1.2-2' }}</span>
            </div>
            <div class="metric">
              <span class="m-label">Remaining Balance</span>
              <span class="m-val" [class.negative]="overall.remaining_balance < 0">
                ₹{{ overall.remaining_balance | number:'1.2-2' }}
              </span>
            </div>
          </div>

          <div class="progress-wrapper">
            <div class="progress-bar-bg">
              <div 
                class="progress-bar-fill" 
                [style.width.%]="Math.min(100, overall.utilization_percentage)"
                [ngClass]="overall.status.toLowerCase()"
              ></div>
            </div>
          </div>
        </div>

        <ng-template #noOverall>
          <div class="no-overall-card">
            <div>
              <h3>No Overall Monthly Budget Defined</h3>
              <p>Set a master budget target for {{ selectedMonth }} to monitor total monthly outflow.</p>
            </div>
            <button class="btn btn-secondary" (click)="openSetModal(null)">Set Master Budget</button>
          </div>
        </ng-template>

        <!-- Category Budgets Grid -->
        <h3 class="section-title">Category-Specific Budgets</h3>
        <div class="category-budgets-grid">
          <div *ngFor="let b of getCategoryBudgets(summary.budgets)" class="cat-budget-card">
            <div class="card-top">
              <div class="cat-title-group">
                <span class="cat-dot" [style.background-color]="b.category_color || '#6366f1'"></span>
                <h4>{{ b.category_name }}</h4>
              </div>
              <span class="status-badge" [ngClass]="b.status.toLowerCase()">{{ b.status }}</span>
            </div>

            <div class="cat-metrics">
              <div class="metric-line">
                <span>Budget:</span>
                <strong>₹{{ b.budget_amount | number:'1.2-2' }}</strong>
              </div>
              <div class="metric-line">
                <span>Spent:</span>
                <strong>₹{{ b.total_spent | number:'1.2-2' }}</strong>
              </div>
              <div class="metric-line">
                <span>Remaining:</span>
                <strong [class.negative]="b.remaining_balance < 0">₹{{ b.remaining_balance | number:'1.2-2' }}</strong>
              </div>
            </div>

            <div class="progress-bar-bg">
              <div 
                class="progress-bar-fill" 
                [style.width.%]="Math.min(100, b.utilization_percentage)"
                [ngClass]="b.status.toLowerCase()"
              ></div>
            </div>

            <div class="card-actions">
              <span class="util-text">{{ b.utilization_percentage }}% utilized</span>
              <button class="btn-delete" (click)="deleteBudget(b.id)">Delete</button>
            </div>
          </div>

          <div *ngIf="getCategoryBudgets(summary.budgets).length === 0" class="empty-state">
            <p>No category budgets defined for this month. Click "Set Budget" to define category thresholds.</p>
          </div>
        </div>
      </div>

      <!-- Set Budget Modal -->
      <div class="modal-backdrop" *ngIf="showModal" (click)="onBackdropClick($event)">
        <div class="modal-dialog">
          <div class="modal-header">
            <div>
              <h3 class="modal-title">Configure Budget</h3>
              <p class="modal-subtitle">Define spending limits for {{ selectedMonth }}</p>
            </div>
            <button type="button" class="close-btn" (click)="showModal = false">×</button>
          </div>

          <form [formGroup]="budgetForm" (ngSubmit)="onSubmit()" class="modal-body">
            <div class="form-group">
              <label for="budgetCategory">Scope</label>
              <select id="budgetCategory" formControlName="category_id" class="form-control">
                <option value="">● Master Monthly Budget (All Categories)</option>
                <option *ngFor="let cat of categoryService.categories()" [value]="cat.id">
                  {{ cat.name }} ({{ cat.type }})
                </option>
              </select>
            </div>

            <div class="form-group">
              <label for="budgetAmount">Budget Amount (₹) <span class="required">*</span></label>
              <input 
                id="budgetAmount" 
                type="number" 
                step="0.01" 
                formControlName="amount" 
                placeholder="10000.00" 
                class="form-control"
              />
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="showModal = false">Cancel</button>
              <button type="submit" class="btn btn-primary" [disabled]="budgetForm.invalid || submitting">
                {{ submitting ? 'Saving...' : 'Set Budget Target' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .budgets-page { padding: 32px; max-width: 1300px; margin: 0 auto; }
    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
    .page-title { font-size: 24px; font-weight: 700; color: #0f172a; margin: 0 0 6px 0; }
    .page-subtitle { font-size: 14px; color: #64748b; margin: 0; }
    .header-actions { display: flex; align-items: center; gap: 12px; }
    .month-input { height: 38px; padding: 4px 10px; font-size: 13.5px; border-radius: 8px; border: 1px solid #cbd5e1; }
    .btn {
      display: inline-flex; align-items: center; gap: 8px; padding: 9px 16px; border-radius: 8px;
      font-size: 13.5px; font-weight: 600; cursor: pointer; border: none; text-decoration: none;
    }
    .btn-primary { background: #4f46e5; color: #ffffff; }
    .btn-secondary { background: #f1f5f9; color: #475569; }

    .overall-card {
      background: #ffffff; border-radius: 12px; padding: 24px; border: 1px solid #e2e8f0;
      box-shadow: 0 1px 3px rgba(0,0,0,0.05); margin-bottom: 28px;
    }
    .overall-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
    .pill-badge { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #4f46e5; background: #ede9fe; padding: 3px 8px; border-radius: 4px; }
    .overall-title { font-size: 20px; font-weight: 700; color: #0f172a; margin: 6px 0 0 0; }
    .status-pill { font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 20px; }
    .status-pill.normal { background: #d1fae5; color: #065f46; }
    .status-pill.warning { background: #fef3c7; color: #92400e; }
    .status-pill.exceeded { background: #fee2e2; color: #991b1b; }

    .overall-metrics { display: flex; gap: 40px; margin-bottom: 20px; }
    .metric { display: flex; flex-direction: column; gap: 4px; }
    .m-label { font-size: 12.5px; color: #64748b; font-weight: 500; }
    .m-val { font-size: 24px; font-weight: 700; color: #0f172a; }
    .m-val.negative { color: #ef4444; }

    .no-overall-card {
      background: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 12px; padding: 28px;
      display: flex; justify-content: space-between; align-items: center; margin-bottom: 28px;
    }
    .no-overall-card h3 { margin: 0 0 4px 0; font-size: 16px; color: #1e293b; }
    .no-overall-card p { margin: 0; font-size: 13.5px; color: #64748b; }

    .progress-bar-bg { height: 8px; background: #f1f5f9; border-radius: 999px; overflow: hidden; }
    .progress-bar-fill { height: 100%; border-radius: 999px; transition: width 0.3s ease; }
    .progress-bar-fill.normal { background: #10b981; }
    .progress-bar-fill.warning { background: #f59e0b; }
    .progress-bar-fill.exceeded { background: #ef4444; }

    .section-title { font-size: 18px; font-weight: 700; color: #0f172a; margin: 0 0 16px 0; }
    .category-budgets-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 18px; }
    .cat-budget-card {
      background: #ffffff; border-radius: 12px; padding: 18px; border: 1px solid #e2e8f0;
      box-shadow: 0 1px 3px rgba(0,0,0,0.05); display: flex; flex-direction: column; gap: 12px;
    }
    .card-top { display: flex; justify-content: space-between; align-items: center; }
    .cat-title-group { display: flex; align-items: center; gap: 8px; }
    .cat-dot { width: 10px; height: 10px; border-radius: 50%; }
    .cat-budget-card h4 { margin: 0; font-size: 14.5px; font-weight: 700; color: #0f172a; }
    .status-badge { font-size: 10.5px; font-weight: 700; padding: 2px 6px; border-radius: 4px; }
    .status-badge.normal { background: #d1fae5; color: #065f46; }
    .status-badge.warning { background: #fef3c7; color: #92400e; }
    .status-badge.exceeded { background: #fee2e2; color: #991b1b; }

    .cat-metrics { display: flex; flex-direction: column; gap: 4px; font-size: 13px; }
    .metric-line { display: flex; justify-content: space-between; color: #64748b; }
    .metric-line strong { color: #0f172a; }
    .metric-line strong.negative { color: #ef4444; }
    .card-actions { display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: #64748b; }
    .btn-delete { background: none; border: none; color: #ef4444; font-size: 12px; cursor: pointer; }
    .empty-state { grid-column: 1 / -1; padding: 32px; text-align: center; color: #94a3b8; }

    /* Modal */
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
    .modal-footer { display: flex; justify-content: flex-end; gap: 10px; margin-top: 10px; }
  `]
})
export class BudgetListComponent implements OnInit {
  budgetService = inject(BudgetService);
  categoryService = inject(CategoryService);
  private notification = inject(NotificationService);
  private fb = inject(FormBuilder);

  Math = Math;
  selectedMonth = new Date().toISOString().substring(0, 7);
  showModal = false;
  submitting = false;

  budgetForm: FormGroup = this.fb.group({
    category_id: [''],
    amount: ['', [Validators.required, Validators.min(1)]]
  });

  ngOnInit(): void {
    this.categoryService.loadCategories().subscribe();
    this.loadBudgets();
  }

  loadBudgets(): void {
    this.budgetService.loadBudgets(this.selectedMonth).subscribe();
  }

  onMonthChange(): void {
    this.loadBudgets();
  }

  getOverallBudget(budgets: Budget[]): Budget | undefined {
    return budgets.find(b => b.is_overall);
  }

  getCategoryBudgets(budgets: Budget[]): Budget[] {
    return budgets.filter(b => !b.is_overall);
  }

  openSetModal(categoryId: number | null = null): void {
    this.budgetForm.reset({
      category_id: categoryId !== null ? categoryId : '',
      amount: ''
    });
    this.showModal = true;
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop')) {
      this.showModal = false;
    }
  }

  onSubmit(): void {
    if (this.budgetForm.invalid) return;

    this.submitting = true;
    const { category_id, amount } = this.budgetForm.value;

    this.budgetService.setBudget({
      category_id: category_id ? Number(category_id) : null,
      amount: Number(amount),
      month: this.selectedMonth
    }).subscribe({
      next: () => {
        this.submitting = false;
        this.notification.success('Budget saved successfully!');
        this.showModal = false;
      },
      error: (err) => {
        this.submitting = false;
        this.notification.error(err.error?.message || 'Failed to save budget.');
      }
    });
  }

  deleteBudget(id: number): void {
    this.budgetService.deleteBudget(id).subscribe({
      next: () => {
        this.notification.success('Budget deleted.');
      },
      error: (err) => {
        this.notification.error(err.error?.message || 'Failed to delete budget.');
      }
    });
  }
}
