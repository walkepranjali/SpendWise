import { Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Expense, PaymentMethod, TransactionType } from '../../core/models/expense.model';
import { CategoryService } from '../../core/services/category.service';
import { AccountService } from '../../core/services/account.service';
import { ExpenseService } from '../../core/services/expense.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-expense-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="modal-backdrop" (click)="onBackdropClick($event)">
      <div class="modal-dialog">
        <div class="modal-header">
          <div>
            <h3 class="modal-title">{{ isEditMode ? 'Edit Transaction' : 'Record Transaction' }}</h3>
            <p class="modal-subtitle">{{ isEditMode ? 'Modify transaction details' : 'Log an income or expenditure with account linkage' }}</p>
          </div>
          <button type="button" class="close-btn" (click)="close.emit()">×</button>
        </div>

        <form [formGroup]="expenseForm" (ngSubmit)="onSubmit()" class="modal-body">
          <!-- Type Selector (Income vs Expense) -->
          <div class="type-toggle-group">
            <button 
              type="button" 
              class="type-btn expense" 
              [class.active]="expenseForm.get('type')?.value === 'expense'"
              (click)="setType('expense')"
            >
              💸 Outflow / Expense
            </button>
            <button 
              type="button" 
              class="type-btn income" 
              [class.active]="expenseForm.get('type')?.value === 'income'"
              (click)="setType('income')"
            >
              💰 Inflow / Income
            </button>
          </div>

          <!-- Description -->
          <div class="form-group">
            <label for="description">Description <span class="required">*</span></label>
            <input 
              id="description" 
              type="text" 
              formControlName="description" 
              placeholder="e.g. Monthly Salary, Zepto Grocery, Client invoice" 
              class="form-control"
              [class.is-invalid]="isFieldInvalid('description')"
            />
          </div>

          <!-- Amount & Date (2 columns) -->
          <div class="form-row">
            <div class="form-group col">
              <label for="amount">Amount (₹) <span class="required">*</span></label>
              <input 
                id="amount" 
                type="number" 
                step="0.01" 
                formControlName="amount" 
                placeholder="0.00" 
                class="form-control"
                [class.is-invalid]="isFieldInvalid('amount')"
              />
            </div>

            <div class="form-group col">
              <label for="expense_date">Date <span class="required">*</span></label>
              <input 
                id="expense_date" 
                type="date" 
                formControlName="expense_date" 
                class="form-control"
                [class.is-invalid]="isFieldInvalid('expense_date')"
              />
            </div>
          </div>

          <!-- Category & Payment Account (2 columns) -->
          <div class="form-row">
            <div class="form-group col">
              <label for="category_id">Category <span class="required">*</span></label>
              <select 
                id="category_id" 
                formControlName="category_id" 
                class="form-control"
                [class.is-invalid]="isFieldInvalid('category_id')"
              >
                <option value="" disabled>Select category</option>
                <option *ngFor="let cat of filteredCategories" [value]="cat.id">
                  {{ cat.name }}
                </option>
              </select>
            </div>

            <div class="form-group col">
              <label for="account_id">Payment Account</label>
              <select id="account_id" formControlName="account_id" class="form-control">
                <option [ngValue]="null">None / Unlinked</option>
                <option *ngFor="let acc of accountService.accounts()" [value]="acc.id">
                  {{ acc.name }} (₹{{ acc.balance }})
                </option>
              </select>
            </div>
          </div>

          <!-- Payment Method & Tags -->
          <div class="form-row">
            <div class="form-group col">
              <label for="payment_method">Payment Method</label>
              <select id="payment_method" formControlName="payment_method" class="form-control">
                <option *ngFor="let pm of paymentMethods" [value]="pm">{{ pm }}</option>
              </select>
            </div>

            <div class="form-group col">
              <label for="tags">Tags (comma-separated)</label>
              <input id="tags" type="text" formControlName="tags" placeholder="e.g. food, work, recurring" class="form-control" />
            </div>
          </div>

          <!-- Notes -->
          <div class="form-group">
            <label for="notes">Notes / Memo (optional)</label>
            <textarea id="notes" formControlName="notes" rows="2" placeholder="Additional details..." class="form-control"></textarea>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" (click)="close.emit()" [disabled]="submitting">
              Cancel
            </button>
            <button type="submit" class="btn btn-primary" [disabled]="expenseForm.invalid || submitting">
              {{ submitting ? 'Saving...' : (isEditMode ? 'Update Transaction' : 'Record Transaction') }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .modal-backdrop {
      position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(15, 23, 42, 0.6);
      backdrop-filter: blur(4px); z-index: 1050; display: flex; align-items: center; justify-content: center; padding: 16px;
    }
    .modal-dialog {
      background: #ffffff; border-radius: 14px; width: 100%; max-width: 540px; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1);
      overflow: hidden; max-height: 90vh; overflow-y: auto;
    }
    .modal-header { padding: 20px 24px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: flex-start; }
    .modal-title { font-size: 18px; font-weight: 700; color: #0f172a; margin: 0 0 4px 0; }
    .modal-subtitle { font-size: 13px; color: #64748b; margin: 0; }
    .close-btn { background: none; border: none; font-size: 22px; color: #94a3b8; cursor: pointer; }
    .modal-body { padding: 24px; display: flex; flex-direction: column; gap: 14px; }

    .type-toggle-group { display: flex; gap: 10px; background: #f1f5f9; padding: 4px; border-radius: 10px; }
    .type-btn {
      flex: 1; padding: 10px; border-radius: 8px; border: none; font-size: 13px; font-weight: 600; cursor: pointer;
      background: transparent; color: #64748b; transition: all 0.15s ease;
    }
    .type-btn.expense.active { background: #ef4444; color: #ffffff; }
    .type-btn.income.active { background: #10b981; color: #ffffff; }

    .form-group { display: flex; flex-direction: column; gap: 6px; }
    .form-row { display: flex; gap: 14px; }
    .form-group.col { flex: 1; }
    label { font-size: 13px; font-weight: 600; color: #334155; }
    .required { color: #ef4444; }
    .form-control {
      padding: 9px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 13.5px; outline: none; background: #ffffff;
    }
    .form-control:focus { border-color: #4f46e5; box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.15); }
    .modal-footer { display: flex; justify-content: flex-end; gap: 10px; margin-top: 10px; border-top: 1px solid #f1f5f9; padding-top: 14px; }
    .btn { padding: 10px 18px; border-radius: 8px; font-size: 13.5px; font-weight: 600; cursor: pointer; border: none; }
    .btn-secondary { background: #f1f5f9; color: #475569; }
    .btn-primary { background: #4f46e5; color: #ffffff; }
    .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
  `]
})
export class ExpenseFormComponent implements OnInit {
  @Input() expenseToEdit: Expense | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() saved = new EventEmitter<void>();

  private fb = inject(FormBuilder);
  categoryService = inject(CategoryService);
  accountService = inject(AccountService);
  private expenseService = inject(ExpenseService);
  private notification = inject(NotificationService);

  expenseForm!: FormGroup;
  isEditMode = false;
  submitting = false;

  paymentMethods: PaymentMethod[] = ['UPI', 'Debit Card', 'Credit Card', 'Net Banking', 'Cash'];

  get filteredCategories() {
    const currentType = this.expenseForm?.get('type')?.value || 'expense';
    return this.categoryService.categories().filter(c => c.type === currentType);
  }

  ngOnInit(): void {
    this.isEditMode = !!this.expenseToEdit;

    this.categoryService.loadCategories().subscribe();
    this.accountService.loadAccounts().subscribe();

    const todayStr = new Date().toISOString().split('T')[0];

    this.expenseForm = this.fb.group({
      type: [this.expenseToEdit?.type || 'expense', [Validators.required]],
      description: [this.expenseToEdit?.description || '', [Validators.required, Validators.maxLength(255)]],
      amount: [this.expenseToEdit ? Number(this.expenseToEdit.amount) : '', [Validators.required, Validators.min(0.01)]],
      expense_date: [this.expenseToEdit?.expense_date || todayStr, [Validators.required]],
      category_id: [this.expenseToEdit?.category_id || '', [Validators.required]],
      account_id: [this.expenseToEdit?.account_id || null],
      payment_method: [this.expenseToEdit?.payment_method || 'UPI', [Validators.required]],
      tags: [this.expenseToEdit?.tags || ''],
      notes: [this.expenseToEdit?.notes || '']
    });
  }

  setType(type: TransactionType): void {
    this.expenseForm.patchValue({ type, category_id: '' });
  }

  isFieldInvalid(field: string): boolean {
    const ctrl = this.expenseForm.get(field);
    return !!(ctrl && ctrl.invalid && (ctrl.dirty || ctrl.touched));
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop')) {
      this.close.emit();
    }
  }

  onSubmit(): void {
    if (this.expenseForm.invalid) {
      this.expenseForm.markAllAsTouched();
      return;
    }

    this.submitting = true;
    const formVal = this.expenseForm.value;

    const payload = {
      type: formVal.type,
      category_id: Number(formVal.category_id),
      account_id: formVal.account_id ? Number(formVal.account_id) : null,
      amount: Number(formVal.amount),
      expense_date: formVal.expense_date,
      payment_method: formVal.payment_method,
      description: formVal.description,
      notes: formVal.notes || null,
      tags: formVal.tags || null
    };

    if (this.isEditMode && this.expenseToEdit) {
      this.expenseService.updateExpense(this.expenseToEdit.id, payload).subscribe({
        next: () => {
          this.submitting = false;
          this.notification.success('Transaction updated successfully!');
          this.saved.emit();
          this.close.emit();
        },
        error: (err) => {
          this.submitting = false;
          this.notification.error(err.error?.message || 'Failed to update transaction');
        }
      });
    } else {
      this.expenseService.createExpense(payload).subscribe({
        next: () => {
          this.submitting = false;
          this.notification.success('Transaction recorded successfully!');
          this.saved.emit();
          this.close.emit();
        },
        error: (err) => {
          this.submitting = false;
          this.notification.error(err.error?.message || 'Failed to record transaction');
        }
      });
    }
  }
}
