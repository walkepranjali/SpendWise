import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { SavingsService } from '../../core/services/savings.service';
import { NotificationService } from '../../core/services/notification.service';
import { SavingsGoal } from '../../core/models/savings.model';

@Component({
  selector: 'app-savings-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  template: `
    <div class="savings-page">
      <div class="page-header">
        <div>
          <h1 class="page-title">Savings Goals</h1>
          <p class="page-subtitle">Track financial aspirations, emergency funds, and long-term milestones</p>
        </div>
        <button class="btn btn-primary" (click)="openAddModal()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          Create Savings Goal
        </button>
      </div>

      <!-- Goals Grid -->
      <div class="goals-grid" *ngIf="!savingsService.loading()">
        <div *ngFor="let g of savingsService.goals()" class="goal-card" [class.completed]="g.is_completed">
          <div class="goal-card-header">
            <div>
              <span class="status-tag" [class.done]="g.is_completed">
                {{ g.is_completed ? '🎉 Completed' : 'In Progress' }}
              </span>
              <h3 class="goal-name">{{ g.name }}</h3>
            </div>
            <button class="btn-delete" (click)="deleteGoal(g.id)" title="Delete Goal">✕</button>
          </div>

          <div class="goal-amounts">
            <div>
              <span class="label">Accumulated</span>
              <div class="amount-val current">₹{{ g.current_amount | number:'1.2-2' }}</div>
            </div>
            <div class="text-right">
              <span class="label">Target</span>
              <div class="amount-val target">₹{{ g.target_amount | number:'1.2-2' }}</div>
            </div>
          </div>

          <!-- Progress Bar -->
          <div class="progress-container">
            <div class="progress-bar-bg">
              <div class="progress-bar-fill" [style.width.%]="g.progress_percentage"></div>
            </div>
            <div class="progress-labels">
              <span>{{ g.progress_percentage }}% saved</span>
              <span *ngIf="g.days_remaining !== undefined && g.days_remaining > 0">{{ g.days_remaining }} days left</span>
              <span *ngIf="g.days_remaining !== undefined && g.days_remaining <= 0 && !g.is_completed" class="text-danger">Overdue</span>
            </div>
          </div>

          <div class="goal-footer">
            <span class="target-date">Target Date: {{ g.target_date }}</span>
            <button class="btn-sm btn-outline" (click)="openContributeModal(g)">+ Contribute</button>
          </div>
        </div>

        <div *ngIf="savingsService.goals().length === 0" class="empty-state">
          <h3>No savings goals created yet</h3>
          <p>Define an emergency fund, travel goal, or electronics upgrade to begin saving.</p>
        </div>
      </div>

      <!-- Create Goal Modal -->
      <div class="modal-backdrop" *ngIf="showAddModal" (click)="onBackdropClick($event)">
        <div class="modal-dialog">
          <div class="modal-header">
            <div>
              <h3 class="modal-title">New Savings Milestone</h3>
              <p class="modal-subtitle">Define target amount and completion deadline</p>
            </div>
            <button type="button" class="close-btn" (click)="showAddModal = false">×</button>
          </div>

          <form [formGroup]="goalForm" (ngSubmit)="onCreateGoal()" class="modal-body">
            <div class="form-group">
              <label for="goalName">Goal Name <span class="required">*</span></label>
              <input id="goalName" type="text" formControlName="name" placeholder="e.g. Vacation Trip to Goa, Car Downpayment" class="form-control" />
            </div>

            <div class="form-row">
              <div class="form-group col">
                <label for="goalTarget">Target (₹) <span class="required">*</span></label>
                <input id="goalTarget" type="number" step="0.01" formControlName="target_amount" placeholder="50000" class="form-control" />
              </div>

              <div class="form-group col">
                <label for="goalCurrent">Initial Savings (₹)</label>
                <input id="goalCurrent" type="number" step="0.01" formControlName="current_amount" placeholder="0" class="form-control" />
              </div>
            </div>

            <div class="form-group">
              <label for="goalDate">Target Deadline <span class="required">*</span></label>
              <input id="goalDate" type="date" formControlName="target_date" class="form-control" />
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="showAddModal = false">Cancel</button>
              <button type="submit" class="btn btn-primary" [disabled]="goalForm.invalid || submitting">
                {{ submitting ? 'Saving...' : 'Create Goal' }}
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Quick Contribute Modal -->
      <div class="modal-backdrop" *ngIf="goalForContribution">
        <div class="modal-dialog contribute-dialog">
          <div class="modal-header">
            <div>
              <h3 class="modal-title">Contribute to "{{ goalForContribution.name }}"</h3>
              <p class="modal-subtitle">Add funds to accelerate your savings target</p>
            </div>
            <button type="button" class="close-btn" (click)="goalForContribution = null">×</button>
          </div>

          <div class="modal-body">
            <div class="form-group">
              <label>Amount to Add (₹)</label>
              <input type="number" [(ngModel)]="contribAmount" placeholder="2500" class="form-control" />
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="goalForContribution = null">Cancel</button>
            <button class="btn btn-primary" (click)="submitContribution()" [disabled]="!contribAmount || contribAmount <= 0">
              Confirm Contribution
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .savings-page { padding: 32px; max-width: 1300px; margin: 0 auto; }
    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
    .page-title { font-size: 24px; font-weight: 700; color: #0f172a; margin: 0 0 6px 0; }
    .page-subtitle { font-size: 14px; color: #64748b; margin: 0; }
    .btn {
      display: inline-flex; align-items: center; gap: 8px; padding: 10px 18px; border-radius: 8px;
      font-size: 13.5px; font-weight: 600; cursor: pointer; border: none; text-decoration: none;
    }
    .btn-primary { background: #4f46e5; color: #ffffff; }
    .btn-secondary { background: #f1f5f9; color: #475569; }
    .btn-sm { padding: 6px 12px; font-size: 12.5px; border-radius: 6px; }
    .btn-outline { background: #ffffff; border: 1px solid #cbd5e1; color: #4f46e5; cursor: pointer; font-weight: 600; }
    .btn-outline:hover { background: #f5f3ff; }

    .goals-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 20px; }
    .goal-card {
      background: #ffffff; border-radius: 12px; padding: 22px; border: 1px solid #e2e8f0;
      box-shadow: 0 1px 3px rgba(0,0,0,0.05); display: flex; flex-direction: column; justify-content: space-between; gap: 16px;
    }
    .goal-card.completed { border-color: #a7f3d0; background: #f0fdf4; }
    .goal-card-header { display: flex; justify-content: space-between; align-items: flex-start; }
    .status-tag { font-size: 11px; font-weight: 700; color: #4f46e5; text-transform: uppercase; }
    .status-tag.done { color: #059669; }
    .goal-name { font-size: 16px; font-weight: 700; color: #0f172a; margin: 4px 0 0 0; }
    .btn-delete { background: none; border: none; color: #94a3b8; font-size: 16px; cursor: pointer; }
    .btn-delete:hover { color: #ef4444; }

    .goal-amounts { display: flex; justify-content: space-between; }
    .label { font-size: 12px; color: #64748b; font-weight: 500; }
    .amount-val { font-size: 20px; font-weight: 700; margin-top: 2px; }
    .amount-val.current { color: #10b981; }
    .amount-val.target { color: #0f172a; }
    .text-right { text-align: right; }

    .progress-bar-bg { height: 8px; background: #e2e8f0; border-radius: 999px; overflow: hidden; margin-bottom: 6px; }
    .progress-bar-fill { height: 100%; background: #10b981; border-radius: 999px; transition: width 0.3s ease; }
    .progress-labels { display: flex; justify-content: space-between; font-size: 12px; color: #64748b; font-weight: 500; }
    .text-danger { color: #ef4444; font-weight: 600; }

    .goal-footer { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #f1f5f9; padding-top: 12px; }
    .target-date { font-size: 12px; color: #94a3b8; }
    .empty-state { grid-column: 1 / -1; padding: 48px; text-align: center; color: #64748b; }

    /* Modal */
    .modal-backdrop {
      position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(15, 23, 42, 0.6);
      backdrop-filter: blur(4px); z-index: 1050; display: flex; align-items: center; justify-content: center; padding: 16px;
    }
    .modal-dialog { background: #ffffff; border-radius: 12px; width: 100%; max-width: 460px; padding: 24px; }
    .modal-header { display: flex; justify-content: space-between; margin-bottom: 16px; }
    .modal-title { font-size: 18px; font-weight: 700; color: #0f172a; margin: 0 0 4px 0; }
    .modal-subtitle { font-size: 13px; color: #64748b; margin: 0; }
    .close-btn { background: none; border: none; font-size: 22px; color: #94a3b8; cursor: pointer; }
    .modal-body { display: flex; flex-direction: column; gap: 14px; }
    .form-group { display: flex; flex-direction: column; gap: 6px; }
    .form-row { display: flex; gap: 14px; }
    .form-group.col { flex: 1; }
    label { font-size: 13px; font-weight: 600; color: #334155; }
    .required { color: #ef4444; }
    .form-control { padding: 9px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 14px; outline: none; }
    .modal-footer { display: flex; justify-content: flex-end; gap: 10px; margin-top: 10px; }
  `]
})
export class SavingsListComponent implements OnInit {
  savingsService = inject(SavingsService);
  private notification = inject(NotificationService);
  private fb = inject(FormBuilder);

  showAddModal = false;
  submitting = false;

  goalForContribution: SavingsGoal | null = null;
  contribAmount: number | null = null;

  goalForm: FormGroup = this.fb.group({
    name: ['', [Validators.required]],
    target_amount: ['', [Validators.required, Validators.min(1)]],
    current_amount: [0],
    target_date: ['', [Validators.required]]
  });

  ngOnInit(): void {
    this.savingsService.loadGoals().subscribe();
  }

  openAddModal(): void {
    this.goalForm.reset({ name: '', target_amount: '', current_amount: 0, target_date: '' });
    this.showAddModal = true;
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop')) {
      this.showAddModal = false;
    }
  }

  onCreateGoal(): void {
    if (this.goalForm.invalid) return;

    this.submitting = true;
    this.savingsService.createGoal(this.goalForm.value).subscribe({
      next: () => {
        this.submitting = false;
        this.notification.success('Savings goal created!');
        this.showAddModal = false;
      },
      error: (err) => {
        this.submitting = false;
        this.notification.error(err.error?.message || 'Failed to create goal.');
      }
    });
  }

  openContributeModal(goal: SavingsGoal): void {
    this.goalForContribution = goal;
    this.contribAmount = null;
  }

  submitContribution(): void {
    if (!this.goalForContribution || !this.contribAmount || this.contribAmount <= 0) return;

    this.savingsService.contribute(this.goalForContribution.id, this.contribAmount).subscribe({
      next: () => {
        this.notification.success(`Added ₹${this.contribAmount} to "${this.goalForContribution?.name}"!`);
        this.goalForContribution = null;
      },
      error: (err) => {
        this.notification.error(err.error?.message || 'Failed to record contribution.');
      }
    });
  }

  deleteGoal(id: number): void {
    this.savingsService.deleteGoal(id).subscribe({
      next: () => {
        this.notification.success('Savings goal removed.');
      },
      error: (err) => {
        this.notification.error(err.error?.message || 'Failed to delete goal.');
      }
    });
  }
}
