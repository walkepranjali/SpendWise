import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AccountService } from '../../core/services/account.service';
import { NotificationService } from '../../core/services/notification.service';
import { Account, AccountType } from '../../core/models/account.model';

@Component({
  selector: 'app-account-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="accounts-page">
      <div class="page-header">
        <div>
          <h1 class="page-title">Payment Accounts</h1>
          <p class="page-subtitle">Track liquid balances, credit cards, bank accounts, and net portfolio assets</p>
        </div>
        <button class="btn btn-primary" (click)="openAddModal()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          Add Account
        </button>
      </div>

      <!-- Net Worth / Summary Card -->
      <div class="summary-grid" *ngIf="accountService.summary() as sum">
        <div class="summary-card net-worth">
          <span class="sum-label">Net Liquidity / Worth</span>
          <div class="sum-value" [class.negative]="sum.netWorth < 0">
            ₹{{ sum.netWorth | number:'1.2-2' }}
          </div>
          <span class="sum-footer">Total Assets minus Active Liabilities</span>
        </div>

        <div class="summary-card assets">
          <span class="sum-label">Liquid Assets</span>
          <div class="sum-value text-success">
            ₹{{ sum.totalAssets | number:'1.2-2' }}
          </div>
          <span class="sum-footer">Bank, Cash & UPI Balances</span>
        </div>

        <div class="summary-card liabilities">
          <span class="sum-label">Liabilities</span>
          <div class="sum-value text-danger">
            ₹{{ sum.totalLiabilities | number:'1.2-2' }}
          </div>
          <span class="sum-footer">Credit Card & Overdraft Debts</span>
        </div>
      </div>

      <!-- Account Cards Grid -->
      <div class="accounts-grid" *ngIf="!accountService.loading()">
        <div *ngFor="let acc of accountService.accounts()" class="account-card">
          <div class="account-card-header">
            <div class="account-title-group">
              <div class="acc-icon" [ngClass]="acc.type.toLowerCase().replace(' ', '-')">
                <span *ngIf="acc.type === 'Bank Account'">🏦</span>
                <span *ngIf="acc.type === 'Cash'">💵</span>
                <span *ngIf="acc.type === 'UPI'">📱</span>
                <span *ngIf="acc.type === 'Credit Card'">💳</span>
              </div>
              <div>
                <h3 class="account-name">{{ acc.name }}</h3>
                <span class="account-type-tag">{{ acc.type }}</span>
              </div>
            </div>
            <div class="account-actions">
              <button class="btn-action edit" (click)="openEditModal(acc)" title="Edit Account">
                ✎
              </button>
              <button 
                class="btn-action delete" 
                (click)="confirmDelete(acc)"
                [disabled]="(acc.transaction_count || 0) > 0"
                [title]="(acc.transaction_count || 0) > 0 ? 'Cannot delete account with linked transactions' : 'Delete Account'"
              >
                ✕
              </button>
            </div>
          </div>

          <div class="account-card-body">
            <div class="balance-label">Current Balance</div>
            <div class="balance-amount" [class.negative]="Number(acc.balance) < 0">
              ₹{{ acc.balance | number:'1.2-2' }}
            </div>
            <div class="account-footer">
              <span>{{ acc.transaction_count || 0 }} transaction(s) recorded</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Modal for Add/Edit Account -->
      <div class="modal-backdrop" *ngIf="showModal" (click)="onBackdropClick($event)">
        <div class="modal-dialog">
          <div class="modal-header">
            <div>
              <h3 class="modal-title">{{ isEditMode ? 'Edit Account' : 'New Payment Account' }}</h3>
              <p class="modal-subtitle">{{ isEditMode ? 'Modify account details or initial balance' : 'Add a bank, card or wallet' }}</p>
            </div>
            <button type="button" class="close-btn" (click)="closeModal()">×</button>
          </div>

          <form [formGroup]="accountForm" (ngSubmit)="onSubmit()" class="modal-body">
            <div class="form-group">
              <label for="accName">Account Name <span class="required">*</span></label>
              <input 
                id="accName" 
                type="text" 
                formControlName="name" 
                placeholder="e.g. HDFC Salary, ICICI Card, Cash Wallet" 
                class="form-control"
              />
            </div>

            <div class="form-group">
              <label for="accType">Account Type <span class="required">*</span></label>
              <select id="accType" formControlName="type" class="form-control">
                <option *ngFor="let t of accountTypes" [value]="t">{{ t }}</option>
              </select>
            </div>

            <div class="form-group">
              <label for="accBalance">Balance (₹) <span class="required">*</span></label>
              <input 
                id="accBalance" 
                type="number" 
                step="0.01" 
                formControlName="balance" 
                placeholder="0.00" 
                class="form-control"
              />
              <span class="input-hint">For credit cards with dues, you can enter a negative balance (e.g. -5000).</span>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="closeModal()">Cancel</button>
              <button type="submit" class="btn btn-primary" [disabled]="accountForm.invalid || submitting">
                {{ submitting ? 'Saving...' : (isEditMode ? 'Update Account' : 'Create Account') }}
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Delete Confirmation Modal -->
      <div class="modal-backdrop" *ngIf="accountToDelete">
        <div class="confirm-dialog">
          <div class="confirm-icon">⚠️</div>
          <h3 class="confirm-title">Delete Account?</h3>
          <p class="confirm-text">Are you sure you want to delete "{{ accountToDelete.name }}"?</p>
          <div class="confirm-actions">
            <button class="btn btn-secondary" (click)="accountToDelete = null">Cancel</button>
            <button class="btn btn-danger" (click)="executeDelete()">Yes, Delete</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .accounts-page { padding: 32px; max-width: 1300px; margin: 0 auto; }
    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
    .page-title { font-size: 24px; font-weight: 700; color: #0f172a; margin: 0 0 6px 0; }
    .page-subtitle { font-size: 14px; color: #64748b; margin: 0; }
    .btn {
      display: inline-flex; align-items: center; gap: 8px; padding: 10px 18px; border-radius: 8px;
      font-size: 13.5px; font-weight: 600; cursor: pointer; border: none; text-decoration: none;
    }
    .btn-primary { background: #4f46e5; color: #ffffff; }
    .btn-primary:hover { background: #4338ca; }
    .btn-secondary { background: #f1f5f9; color: #475569; }
    .btn-danger { background: #ef4444; color: #ffffff; }

    .summary-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px; margin-bottom: 28px;
    }
    .summary-card {
      background: #ffffff; border-radius: 12px; padding: 22px; border: 1px solid #e2e8f0;
      box-shadow: 0 1px 3px rgba(0,0,0,0.05); display: flex; flex-direction: column; gap: 6px;
    }
    .sum-label { font-size: 12.5px; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }
    .sum-value { font-size: 26px; font-weight: 700; color: #0f172a; }
    .sum-value.text-success { color: #10b981; }
    .sum-value.text-danger { color: #ef4444; }
    .sum-footer { font-size: 12px; color: #94a3b8; }

    .accounts-grid {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 20px;
    }
    .account-card {
      background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; padding: 20px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.05); display: flex; flex-direction: column; justify-content: space-between; gap: 16px;
    }
    .account-card-header { display: flex; justify-content: space-between; align-items: flex-start; }
    .account-title-group { display: flex; align-items: center; gap: 12px; }
    .acc-icon {
      width: 40px; height: 40px; border-radius: 10px; background: #f1f5f9;
      display: flex; align-items: center; justify-content: center; font-size: 18px;
    }
    .account-name { font-size: 15px; font-weight: 700; color: #0f172a; margin: 0 0 2px 0; }
    .account-type-tag { font-size: 11px; color: #64748b; font-weight: 500; }
    .account-actions { display: flex; gap: 6px; }
    .btn-action {
      width: 28px; height: 28px; border-radius: 6px; border: 1px solid #e2e8f0; background: #ffffff;
      cursor: pointer; font-size: 13px; display: flex; align-items: center; justify-content: center;
    }
    .btn-action:disabled { opacity: 0.4; cursor: not-allowed; }
    .balance-label { font-size: 12px; color: #64748b; margin-bottom: 2px; }
    .balance-amount { font-size: 24px; font-weight: 700; color: #0f172a; }
    .balance-amount.negative { color: #ef4444; }
    .account-footer { margin-top: 10px; font-size: 12px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 8px; }

    /* Modals */
    .modal-backdrop {
      position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(15, 23, 42, 0.6);
      backdrop-filter: blur(4px); z-index: 1050; display: flex; align-items: center; justify-content: center; padding: 16px;
    }
    .modal-dialog {
      background: #ffffff; border-radius: 12px; width: 100%; max-width: 440px; padding: 24px;
      box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1);
    }
    .modal-header { display: flex; justify-content: space-between; margin-bottom: 16px; }
    .modal-title { font-size: 18px; font-weight: 700; color: #0f172a; margin: 0 0 4px 0; }
    .modal-subtitle { font-size: 13px; color: #64748b; margin: 0; }
    .close-btn { background: none; border: none; font-size: 22px; color: #94a3b8; cursor: pointer; }
    .modal-body { display: flex; flex-direction: column; gap: 14px; }
    .form-group { display: flex; flex-direction: column; gap: 6px; }
    label { font-size: 13px; font-weight: 600; color: #334155; }
    .required { color: #ef4444; }
    .form-control {
      padding: 9px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 14px; outline: none;
    }
    .input-hint { font-size: 11.5px; color: #94a3b8; }
    .modal-footer { display: flex; justify-content: flex-end; gap: 10px; margin-top: 10px; }
    .confirm-dialog { background: #ffffff; border-radius: 12px; padding: 24px; max-width: 400px; text-align: center; }
    .confirm-icon { font-size: 32px; margin-bottom: 10px; }
    .confirm-title { font-size: 18px; font-weight: 700; margin: 0 0 8px 0; }
    .confirm-text { font-size: 14px; color: #64748b; margin-bottom: 20px; }
    .confirm-actions { display: flex; justify-content: center; gap: 12px; }
  `]
})
export class AccountListComponent implements OnInit {
  accountService = inject(AccountService);
  private notification = inject(NotificationService);
  private fb = inject(FormBuilder);

  Number = Number;
  showModal = false;
  isEditMode = false;
  selectedAccountForEdit: Account | null = null;
  submitting = false;

  accountToDelete: Account | null = null;
  accountTypes: AccountType[] = ['Bank Account', 'Cash', 'UPI', 'Credit Card'];

  accountForm: FormGroup = this.fb.group({
    name: ['', [Validators.required]],
    type: ['Bank Account', [Validators.required]],
    balance: [0, [Validators.required]]
  });

  ngOnInit(): void {
    this.accountService.loadAccounts().subscribe();
    this.accountService.loadSummary().subscribe();
  }

  openAddModal(): void {
    this.isEditMode = false;
    this.selectedAccountForEdit = null;
    this.accountForm.reset({ name: '', type: 'Bank Account', balance: 0 });
    this.showModal = true;
  }

  openEditModal(acc: Account): void {
    this.isEditMode = true;
    this.selectedAccountForEdit = acc;
    this.accountForm.setValue({
      name: acc.name,
      type: acc.type,
      balance: Number(acc.balance)
    });
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.selectedAccountForEdit = null;
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop')) {
      this.closeModal();
    }
  }

  onSubmit(): void {
    if (this.accountForm.invalid) return;

    this.submitting = true;
    const formValue = this.accountForm.value;

    if (this.isEditMode && this.selectedAccountForEdit) {
      this.accountService.updateAccount(this.selectedAccountForEdit.id, formValue).subscribe({
        next: () => {
          this.submitting = false;
          this.notification.success('Account updated successfully!');
          this.closeModal();
        },
        error: (err) => {
          this.submitting = false;
          this.notification.error(err.error?.message || 'Failed to update account.');
        }
      });
    } else {
      this.accountService.createAccount(formValue).subscribe({
        next: () => {
          this.submitting = false;
          this.notification.success('Account created successfully!');
          this.closeModal();
        },
        error: (err) => {
          this.submitting = false;
          this.notification.error(err.error?.message || 'Failed to create account.');
        }
      });
    }
  }

  confirmDelete(acc: Account): void {
    this.accountToDelete = acc;
  }

  executeDelete(): void {
    if (!this.accountToDelete) return;
    this.accountService.deleteAccount(this.accountToDelete.id).subscribe({
      next: () => {
        this.notification.success('Account deleted successfully!');
        this.accountToDelete = null;
      },
      error: (err) => {
        this.notification.error(err.error?.message || 'Failed to delete account.');
      }
    });
  }
}
