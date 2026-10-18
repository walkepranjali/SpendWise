import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { ExpenseService } from '../../core/services/expense.service';
import { CategoryService } from '../../core/services/category.service';
import { AccountService } from '../../core/services/account.service';
import { NotificationService } from '../../core/services/notification.service';
import { Expense, ExpenseFilters, TransactionType } from '../../core/models/expense.model';
import { ExpenseFormComponent } from './expense-form.component';

@Component({
  selector: 'app-expense-list',
  standalone: true,
  imports: [CommonModule, FormsModule, ExpenseFormComponent],
  template: `
    <div class="expense-list-page">
      <div class="page-header">
        <div>
          <h1 class="page-title">Transactions Ledger</h1>
          <p class="page-subtitle">Multi-account financial records with advanced filtering, pagination, and CSV export</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary" (click)="onExportCsv()">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7 10 12 15 17 10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
            Export CSV
          </button>
          <button class="btn btn-primary" (click)="openAddModal()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            Record Transaction
          </button>
        </div>
      </div>

      <!-- Quick Type Tabs (All / Expenses / Income) -->
      <div class="tabs-bar">
        <button class="tab-btn" [class.active]="selectedType === ''" (click)="setTypeFilter('')">
          All Transactions
        </button>
        <button class="tab-btn" [class.active]="selectedType === 'expense'" (click)="setTypeFilter('expense')">
          💸 Outflows / Expenses
        </button>
        <button class="tab-btn" [class.active]="selectedType === 'income'" (click)="setTypeFilter('income')">
          💰 Inflows / Income
        </button>
      </div>

      <!-- Filters Card -->
      <div class="filter-card">
        <div class="filter-grid">
          <div class="filter-field search-field">
            <label>Search Description & Tags</label>
            <input 
              type="text" 
              [ngModel]="searchQuery" 
              (ngModelChange)="onSearchInput($event)" 
              placeholder="Search keywords, notes, tags..." 
              class="form-control"
            />
          </div>

          <div class="filter-field">
            <label>Category</label>
            <select [(ngModel)]="selectedCategory" (ngModelChange)="onFilterChange()" class="form-control">
              <option value="">All Categories</option>
              <option *ngFor="let cat of categoryService.categories()" [value]="cat.id">
                {{ cat.name }} ({{ cat.type }})
              </option>
            </select>
          </div>

          <div class="filter-field">
            <label>Payment Account</label>
            <select [(ngModel)]="selectedAccount" (ngModelChange)="onFilterChange()" class="form-control">
              <option value="">All Accounts</option>
              <option *ngFor="let acc of accountService.accounts()" [value]="acc.id">
                {{ acc.name }}
              </option>
            </select>
          </div>

          <div class="filter-field">
            <label>From Date</label>
            <input type="date" [(ngModel)]="startDate" (ngModelChange)="onFilterChange()" class="form-control" />
          </div>

          <div class="filter-field">
            <label>To Date</label>
            <input type="date" [(ngModel)]="endDate" (ngModelChange)="onFilterChange()" class="form-control" />
          </div>

          <div class="filter-field filter-actions">
            <label>&nbsp;</label>
            <button class="btn btn-secondary" (click)="resetFilters()" [disabled]="!isFiltered()">
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      <!-- Transactions Table Card -->
      <div class="content-card">
        <div class="table-header" *ngIf="expenseService.pagination() as p">
          <div class="table-stats">
            Showing Page <strong>{{ p.currentPage }}</strong> of <strong>{{ p.totalPages }}</strong> ({{ p.totalItems }} total transactions)
          </div>
          <div class="stats-pills">
            <span class="pill income">Income: ₹{{ p.totalIncome | number:'1.2-2' }}</span>
            <span class="pill expense">Expense: ₹{{ p.totalExpense | number:'1.2-2' }}</span>
            <span class="pill net" [class.negative]="p.netCashFlow < 0">Net: ₹{{ p.netCashFlow | number:'1.2-2' }}</span>
          </div>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th>Type</th>
                <th>Category</th>
                <th>Account</th>
                <th class="text-right">Amount</th>
                <th class="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let exp of expenseService.expenses()">
                <td class="font-medium text-muted date-cell">{{ exp.expense_date }}</td>
                <td class="font-semibold text-dark">
                  {{ exp.description }}
                  <span *ngIf="exp.tags" class="tag-badge">{{ exp.tags }}</span>
                </td>
                <td>
                  <span class="type-pill" [ngClass]="exp.type">{{ exp.type }}</span>
                </td>
                <td>
                  <span class="badge" [style.color]="exp.category_color" [style.background-color]="exp.category_color + '18'">
                    {{ exp.category_name }}
                  </span>
                </td>
                <td>
                  <span class="account-pill">{{ exp.account_name || 'N/A' }}</span>
                </td>
                <td class="text-right font-bold" [class.text-success]="exp.type === 'income'" [class.text-danger]="exp.type === 'expense'">
                  {{ exp.type === 'income' ? '+ ' : '- ' }}₹{{ exp.amount | number:'1.2-2' }}
                </td>
                <td class="text-center action-buttons">
                  <button class="btn-action edit" (click)="openEditModal(exp)" title="Edit">✎</button>
                  <button class="btn-action delete" (click)="confirmDelete(exp)" title="Delete">✕</button>
                </td>
              </tr>

              <tr *ngIf="expenseService.loading()">
                <td colspan="7" class="loading-cell">Loading transactions...</td>
              </tr>

              <tr *ngIf="!expenseService.loading() && expenseService.expenses().length === 0">
                <td colspan="7" class="empty-cell">No transactions found matching your filters.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Pagination Controls -->
        <div class="pagination-footer" *ngIf="expenseService.pagination() as p">
          <button class="page-btn" [disabled]="p.currentPage <= 1" (click)="changePage(p.currentPage - 1)">
            ← Previous
          </button>
          <span class="page-indicator">Page {{ p.currentPage }} of {{ p.totalPages }}</span>
          <button class="page-btn" [disabled]="p.currentPage >= p.totalPages" (click)="changePage(p.currentPage + 1)">
            Next →
          </button>
        </div>
      </div>

      <!-- Add / Edit Modal -->
      <app-expense-form 
        *ngIf="showFormModal" 
        [expenseToEdit]="selectedExpenseForEdit"
        (close)="closeFormModal()"
        (saved)="loadExpenses()"
      ></app-expense-form>

      <!-- Delete Confirmation Modal -->
      <div class="modal-backdrop" *ngIf="expenseToDelete">
        <div class="confirm-dialog">
          <div class="confirm-icon">⚠️</div>
          <h3 class="confirm-title">Delete Transaction?</h3>
          <p class="confirm-text">
            Are you sure you want to delete "{{ expenseToDelete.description }}" (₹{{ expenseToDelete.amount }})?
            Its balance impact will be automatically restored on {{ expenseToDelete.account_name || 'the linked account' }}.
          </p>
          <div class="confirm-actions">
            <button class="btn btn-secondary" (click)="expenseToDelete = null" [disabled]="deleting">Cancel</button>
            <button class="btn btn-danger" (click)="executeDelete()" [disabled]="deleting">
              {{ deleting ? 'Deleting...' : 'Yes, Delete' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .expense-list-page { padding: 32px; max-width: 1300px; margin: 0 auto; }
    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
    .page-title { font-size: 24px; font-weight: 700; color: #0f172a; margin: 0 0 6px 0; }
    .page-subtitle { font-size: 14px; color: #64748b; margin: 0; }
    .header-actions { display: flex; gap: 10px; }
    .btn {
      display: inline-flex; align-items: center; gap: 8px; padding: 10px 16px; border-radius: 8px;
      font-size: 13.5px; font-weight: 600; cursor: pointer; border: none; text-decoration: none;
    }
    .btn-primary { background: #4f46e5; color: #ffffff; }
    .btn-secondary { background: #ffffff; border: 1px solid #cbd5e1; color: #334155; }
    .btn-danger { background: #ef4444; color: #ffffff; }

    .tabs-bar { display: flex; gap: 8px; margin-bottom: 20px; }
    .tab-btn {
      padding: 8px 16px; border-radius: 8px; border: 1px solid #e2e8f0; background: #ffffff;
      font-size: 13px; font-weight: 600; color: #64748b; cursor: pointer;
    }
    .tab-btn.active { background: #0f172a; color: #ffffff; border-color: #0f172a; }

    .filter-card {
      background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; padding: 18px; margin-bottom: 24px;
    }
    .filter-grid { display: grid; grid-template-columns: 2fr 1.2fr 1.2fr 1fr 1fr auto; gap: 14px; align-items: flex-end; }
    @media (max-width: 1024px) { .filter-grid { grid-template-columns: 1fr 1fr; } }
    .filter-field { display: flex; flex-direction: column; gap: 6px; }
    .filter-field label { font-size: 11.5px; font-weight: 600; color: #64748b; text-transform: uppercase; }
    .form-control {
      padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 13px; outline: none; height: 38px;
    }

    .content-card { background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; overflow: hidden; }
    .table-header {
      padding: 14px 20px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; background: #fafafa;
    }
    .table-stats { font-size: 13px; color: #475569; }
    .stats-pills { display: flex; gap: 8px; }
    .pill { font-size: 12px; font-weight: 700; padding: 3px 8px; border-radius: 6px; }
    .pill.income { background: #d1fae5; color: #065f46; }
    .pill.expense { background: #fee2e2; color: #991b1b; }
    .pill.net { background: #ede9fe; color: #5b21b6; }
    .pill.net.negative { background: #fee2e2; color: #991b1b; }

    .table-responsive { overflow-x: auto; }
    .data-table { width: 100%; border-collapse: collapse; text-align: left; }
    .data-table th { padding: 11px 16px; font-size: 11.5px; font-weight: 700; text-transform: uppercase; color: #64748b; background: #f8fafc; }
    .data-table td { padding: 12px 16px; font-size: 13px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
    .text-right { text-align: right; }
    .text-center { text-align: center; }
    .text-success { color: #10b981 !important; }
    .text-danger { color: #ef4444 !important; }
    .tag-badge { font-size: 11px; color: #94a3b8; display: block; margin-top: 2px; }
    .type-pill { font-size: 11px; text-transform: uppercase; font-weight: 700; padding: 2px 6px; border-radius: 4px; }
    .type-pill.expense { background: #fee2e2; color: #991b1b; }
    .type-pill.income { background: #d1fae5; color: #065f46; }
    .badge { display: inline-block; padding: 3px 8px; border-radius: 12px; font-size: 11.5px; font-weight: 600; }
    .account-pill { font-size: 12px; color: #475569; font-weight: 500; }
    .action-buttons { display: flex; justify-content: center; gap: 6px; }
    .btn-action {
      width: 28px; height: 28px; border-radius: 6px; border: 1px solid #e2e8f0; background: #ffffff;
      cursor: pointer; font-size: 13px; display: inline-flex; align-items: center; justify-content: center;
    }
    .btn-action.edit { color: #3b82f6; }
    .btn-action.delete { color: #ef4444; }

    .pagination-footer {
      display: flex; justify-content: space-between; align-items: center; padding: 14px 20px; border-top: 1px solid #e2e8f0; background: #fafafa;
    }
    .page-btn {
      padding: 6px 14px; border-radius: 6px; border: 1px solid #cbd5e1; background: #ffffff;
      font-size: 12.5px; font-weight: 600; cursor: pointer;
    }
    .page-btn:disabled { opacity: 0.4; cursor: not-allowed; }
    .page-indicator { font-size: 13px; color: #64748b; font-weight: 500; }

    .modal-backdrop {
      position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(15, 23, 42, 0.6);
      backdrop-filter: blur(4px); z-index: 1060; display: flex; align-items: center; justify-content: center; padding: 16px;
    }
    .confirm-dialog { background: #ffffff; border-radius: 12px; padding: 24px; max-width: 400px; text-align: center; }
    .confirm-icon { font-size: 32px; margin-bottom: 10px; }
    .confirm-title { font-size: 18px; font-weight: 700; margin: 0 0 8px 0; }
    .confirm-text { font-size: 13.5px; color: #64748b; margin-bottom: 20px; line-height: 1.4; }
    .confirm-actions { display: flex; justify-content: center; gap: 12px; }
  `]
})
export class ExpenseListComponent implements OnInit, OnDestroy {
  expenseService = inject(ExpenseService);
  categoryService = inject(CategoryService);
  accountService = inject(AccountService);
  private notification = inject(NotificationService);

  selectedType: TransactionType | '' = '';
  searchQuery = '';
  selectedCategory = '';
  selectedAccount = '';
  startDate = '';
  endDate = '';
  currentPage = 1;

  showFormModal = false;
  selectedExpenseForEdit: Expense | null = null;
  expenseToDelete: Expense | null = null;
  deleting = false;

  private searchSubject = new Subject<string>();
  private searchSubscription?: Subscription;

  ngOnInit(): void {
    this.categoryService.loadCategories().subscribe();
    this.accountService.loadAccounts().subscribe();

    this.searchSubscription = this.searchSubject.pipe(
      debounceTime(350),
      distinctUntilChanged()
    ).subscribe(query => {
      this.searchQuery = query;
      this.currentPage = 1;
      this.loadExpenses();
    });

    this.loadExpenses();
  }

  ngOnDestroy(): void {
    if (this.searchSubscription) {
      this.searchSubscription.unsubscribe();
    }
    this.searchSubject.complete();
  }

  onSearchInput(value: string): void {
    this.searchSubject.next(value);
  }

  loadExpenses(): void {
    const filters: ExpenseFilters = {
      page: this.currentPage,
      limit: 15
    };
    if (this.selectedType) filters.type = this.selectedType;
    if (this.searchQuery.trim()) filters.search = this.searchQuery.trim();
    if (this.selectedCategory) filters.category_id = this.selectedCategory;
    if (this.selectedAccount) filters.account_id = this.selectedAccount;
    if (this.startDate) filters.start_date = this.startDate;
    if (this.endDate) filters.end_date = this.endDate;

    this.expenseService.loadExpenses(filters).subscribe();
  }

  setTypeFilter(type: TransactionType | ''): void {
    this.selectedType = type;
    this.currentPage = 1;
    this.loadExpenses();
  }

  onFilterChange(): void {
    this.currentPage = 1;
    this.loadExpenses();
  }

  changePage(newPage: number): void {
    this.currentPage = newPage;
    this.loadExpenses();
  }

  isFiltered(): boolean {
    return !!(this.selectedType || this.searchQuery || this.selectedCategory || this.selectedAccount || this.startDate || this.endDate);
  }

  resetFilters(): void {
    this.selectedType = '';
    this.searchQuery = '';
    this.selectedCategory = '';
    this.selectedAccount = '';
    this.startDate = '';
    this.endDate = '';
    this.currentPage = 1;
    this.loadExpenses();
  }

  onExportCsv(): void {
    const filters: ExpenseFilters = {};
    if (this.selectedType) filters.type = this.selectedType;
    if (this.searchQuery.trim()) filters.search = this.searchQuery.trim();
    if (this.selectedCategory) filters.category_id = this.selectedCategory;
    if (this.selectedAccount) filters.account_id = this.selectedAccount;
    if (this.startDate) filters.start_date = this.startDate;
    if (this.endDate) filters.end_date = this.endDate;

    this.expenseService.exportCsv(filters);
    this.notification.info('Generating CSV download...');
  }

  openAddModal(): void {
    this.selectedExpenseForEdit = null;
    this.showFormModal = true;
  }

  openEditModal(exp: Expense): void {
    this.selectedExpenseForEdit = exp;
    this.showFormModal = true;
  }

  closeFormModal(): void {
    this.showFormModal = false;
    this.selectedExpenseForEdit = null;
  }

  confirmDelete(exp: Expense): void {
    this.expenseToDelete = exp;
  }

  executeDelete(): void {
    if (!this.expenseToDelete) return;
    this.deleting = true;
    this.expenseService.deleteExpense(this.expenseToDelete.id).subscribe({
      next: () => {
        this.deleting = false;
        this.notification.success('Transaction deleted and account balance updated!');
        this.expenseToDelete = null;
      },
      error: (err) => {
        this.deleting = false;
        this.notification.error(err.error?.message || 'Failed to delete transaction.');
      }
    });
  }
}
