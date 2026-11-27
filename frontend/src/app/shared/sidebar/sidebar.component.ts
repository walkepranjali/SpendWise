import { Component, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  template: `
    <aside class="sidebar">
      <div class="brand">
        <div class="brand-logo">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="12" y1="1" x2="12" y2="23"></line>
            <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
          </svg>
        </div>
        <div class="brand-info">
          <h2>SpendWise</h2>
          <span>Personal Finance</span>
        </div>
      </div>

      <nav class="nav-links">
        <a routerLink="/dashboard" routerLinkActive="active" class="nav-item">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="7" height="9"></rect>
            <rect x="14" y="3" width="7" height="5"></rect>
            <rect x="14" y="12" width="7" height="9"></rect>
            <rect x="3" y="16" width="7" height="5"></rect>
          </svg>
          <span>Dashboard</span>
        </a>

        <a routerLink="/expenses" routerLinkActive="active" class="nav-item">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="8" y1="6" x2="21" y2="6"></line>
            <line x1="8" y1="12" x2="21" y2="12"></line>
            <line x1="8" y1="18" x2="21" y2="18"></line>
            <line x1="3" y1="6" x2="3.01" y2="6"></line>
            <line x1="3" y1="12" x2="3.01" y2="12"></line>
            <line x1="3" y1="18" x2="3.01" y2="18"></line>
          </svg>
          <span>Transactions</span>
        </a>

        <a routerLink="/accounts" routerLinkActive="active" class="nav-item">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="2" y="4" width="20" height="16" rx="2"></rect>
            <line x1="2" y1="10" x2="22" y2="10"></line>
          </svg>
          <span>Accounts</span>
        </a>

        <a routerLink="/budgets" routerLinkActive="active" class="nav-item">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <path d="M12 6v6l4 2"></path>
          </svg>
          <span>Budgets & Limits</span>
        </a>

        <a routerLink="/savings" routerLinkActive="active" class="nav-item">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
          </svg>
          <span>Savings Goals</span>
        </a>

        <a routerLink="/categories" routerLinkActive="active" class="nav-item">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path>
            <line x1="7" y1="7" x2="7.01" y2="7"></line>
          </svg>
          <span>Categories</span>
        </a>
      </nav>

      <div class="sidebar-footer">
        <!-- Theme Toggle -->
        <button class="theme-toggle" (click)="themeService.toggleTheme()">
          <span>{{ themeService.isDark() ? '🌙 Dark Mode' : '☀️ Light Mode' }}</span>
          <span class="toggle-pill">{{ themeService.isDark() ? 'ON' : 'OFF' }}</span>
        </button>

        <!-- Popover Options Menu (appears on clicking bottom left name option) -->
        <div class="profile-popover" *ngIf="showProfileMenu && authService.currentUser() as user" (click)="$event.stopPropagation()">
          <div class="popover-user-header">
            <div class="popover-avatar">{{ user.name.charAt(0).toUpperCase() }}</div>
            <div class="popover-meta">
              <div class="popover-name">{{ user.name }}</div>
              <div class="popover-email">{{ user.email }}</div>
              <div class="popover-currency">
                <span class="currency-tag">{{ user.currency || 'INR' }}</span>
              </div>
            </div>
          </div>
          <div class="popover-divider"></div>
          <button class="popover-item edit-btn" (click)="openEditProfileModal()">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
            <span>Edit Profile</span>
          </button>
          <button class="popover-item logout-menu-btn" (click)="onLogout()">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
              <polyline points="16 17 21 12 16 7"></polyline>
              <line x1="21" y1="12" x2="9" y2="12"></line>
            </svg>
            <span>Sign Out</span>
          </button>
        </div>

        <!-- Current User Profile Pill -->
        <div class="user-pill" *ngIf="authService.currentUser() as user">
          <div class="user-info-trigger" (click)="toggleProfileMenu($event)" title="Click to view options / Edit Profile">
            <div class="avatar">{{ user.name.charAt(0).toUpperCase() }}</div>
            <div class="user-meta">
              <div class="user-name">
                <span>{{ user.name }}</span>
                <svg class="edit-badge-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
              </div>
              <div class="user-email">{{ user.email }}</div>
            </div>
            <div class="menu-chevron" [class.open]="showProfileMenu">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="18 15 12 9 6 15"></polyline>
              </svg>
            </div>
          </div>
          <button class="btn-logout" (click)="authService.logout()" title="Sign Out">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
              <polyline points="16 17 21 12 16 7"></polyline>
              <line x1="21" y1="12" x2="9" y2="12"></line>
            </svg>
          </button>
        </div>
      </div>
    </aside>

    <!-- Edit Profile Modal -->
    <div class="modal-backdrop" *ngIf="showEditModal" (click)="onBackdropClick($event)">
      <div class="modal-dialog">
        <div class="modal-header">
          <div>
            <h3 class="modal-title">Edit Profile</h3>
            <p class="modal-subtitle">Update your personal account details and currency</p>
          </div>
          <button type="button" class="close-btn" (click)="closeEditModal()">&times;</button>
        </div>

        <form [formGroup]="profileForm" (ngSubmit)="saveProfile()" class="modal-body">
          <!-- Readonly Email Address -->
          <div class="form-group">
            <label>Email Address</label>
            <input 
              type="email" 
              class="form-control disabled-input" 
              [value]="authService.currentUser()?.email" 
              disabled 
            />
            <span class="input-hint">Email address cannot be modified</span>
          </div>

          <!-- Full Name -->
          <div class="form-group">
            <label for="profileName">Full Name <span class="required">*</span></label>
            <input 
              id="profileName" 
              type="text" 
              formControlName="name" 
              class="form-control"
              placeholder="e.g. Sanjay Sharma"
              [class.is-invalid]="profileForm.get('name')?.invalid && profileForm.get('name')?.touched"
            />
            <div *ngIf="profileForm.get('name')?.invalid && profileForm.get('name')?.touched" class="invalid-feedback">
              Full name is required.
            </div>
          </div>

          <!-- Preferred Currency -->
          <div class="form-group">
            <label for="profileCurrency">Default Currency <span class="required">*</span></label>
            <select id="profileCurrency" formControlName="currency" class="form-control">
              <option value="INR">INR (₹) - Indian Rupee</option>
              <option value="USD">USD ($) - US Dollar</option>
              <option value="EUR">EUR (€) - Euro</option>
              <option value="GBP">GBP (£) - British Pound</option>
              <option value="CAD">CAD ($) - Canadian Dollar</option>
              <option value="AUD">AUD ($) - Australian Dollar</option>
              <option value="JPY">JPY (¥) - Japanese Yen</option>
              <option value="AED">AED (د.إ) - UAE Dirham</option>
              <option value="SGD">SGD ($) - Singapore Dollar</option>
            </select>
            <span class="input-hint">Currency used across dashboards and ledgers</span>
          </div>

          <!-- Optional Password Update Section -->
          <div class="section-divider">
            <span>Change Password (optional)</span>
          </div>

          <div class="form-group">
            <label for="currentPassword">Current Password</label>
            <input 
              id="currentPassword" 
              type="password" 
              formControlName="currentPassword" 
              class="form-control"
              placeholder="Enter current password to verify"
            />
          </div>

          <div class="form-group">
            <label for="newPassword">New Password</label>
            <input 
              id="newPassword" 
              type="password" 
              formControlName="newPassword" 
              class="form-control"
              placeholder="Minimum 8 characters"
              [class.is-invalid]="profileForm.get('newPassword')?.invalid && profileForm.get('newPassword')?.touched"
            />
            <div *ngIf="profileForm.get('newPassword')?.invalid && profileForm.get('newPassword')?.touched" class="invalid-feedback">
              New password must be at least 8 characters long.
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" (click)="closeEditModal()" [disabled]="saving">Cancel</button>
            <button type="submit" class="btn btn-primary" [disabled]="profileForm.invalid || saving">
              <span *ngIf="saving" class="button-spinner"></span>
              {{ saving ? 'Saving Changes...' : 'Save Profile' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .sidebar {
      width: 250px; height: 100vh; background: #0f172a; color: #f8fafc;
      display: flex; flex-direction: column; flex-shrink: 0; position: sticky; top: 0;
      border-right: 1px solid #1e293b;
    }
    .brand { padding: 24px 20px; display: flex; align-items: center; gap: 12px; border-bottom: 1px solid #1e293b; }
    .brand-logo {
      width: 38px; height: 38px; border-radius: 10px; background: linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%);
      display: flex; align-items: center; justify-content: center; color: #ffffff;
      box-shadow: 0 4px 6px -1px rgba(79, 70, 229, 0.4);
    }
    .brand-info h2 { font-size: 16px; font-weight: 700; margin: 0; color: #ffffff; }
    .brand-info span { font-size: 11px; color: #94a3b8; font-weight: 500; }
    .nav-links { padding: 20px 12px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
    .nav-item {
      display: flex; align-items: center; gap: 12px; padding: 10px 14px; color: #94a3b8;
      text-decoration: none; font-size: 13.5px; font-weight: 500; border-radius: 8px; transition: all 0.15s ease;
    }
    .nav-item:hover { background: #1e293b; color: #ffffff; }
    .nav-item.active { background: #4f46e5; color: #ffffff; box-shadow: 0 4px 12px -2px rgba(79, 70, 229, 0.4); }

    .sidebar-footer {
      padding: 16px 12px; border-top: 1px solid #1e293b; display: flex; flex-direction: column; gap: 12px;
      position: relative;
    }
    .theme-toggle {
      background: #1e293b; border: 1px solid #334155; border-radius: 8px; padding: 8px 12px;
      color: #cbd5e1; font-size: 12px; font-weight: 600; cursor: pointer; display: flex; justify-content: space-between; align-items: center;
    }
    .toggle-pill { background: #334155; padding: 2px 6px; border-radius: 4px; font-size: 10px; }

    /* Popover Options Menu */
    .profile-popover {
      position: absolute;
      bottom: calc(100% - 8px);
      left: 12px;
      right: 12px;
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 12px;
      padding: 12px;
      box-shadow: 0 12px 28px -4px rgba(0, 0, 0, 0.5);
      z-index: 100;
      display: flex;
      flex-direction: column;
      gap: 4px;
      animation: popoverFadeIn 0.18s ease-out;
    }
    @keyframes popoverFadeIn {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .popover-user-header {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 4px 6px 8px 6px;
    }
    .popover-avatar {
      width: 36px; height: 36px; background: linear-gradient(135deg, #4f46e5, #3b82f6);
      border-radius: 8px; display: flex; align-items: center; justify-content: center;
      font-weight: 700; font-size: 15px; color: #ffffff; flex-shrink: 0;
    }
    .popover-meta { flex: 1; min-width: 0; }
    .popover-name { font-size: 13px; font-weight: 700; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .popover-email { font-size: 11px; color: #94a3b8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .popover-currency { margin-top: 3px; }
    .currency-tag {
      background: rgba(79, 70, 229, 0.25); color: #a5b4fc; font-size: 10px; font-weight: 600;
      padding: 1px 6px; border-radius: 4px; border: 1px solid rgba(99, 102, 241, 0.3);
    }
    .popover-divider { height: 1px; background: #334155; margin: 6px 0; }
    .popover-item {
      display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px 10px;
      background: transparent; border: none; border-radius: 6px; color: #cbd5e1;
      font-size: 12.5px; font-weight: 500; cursor: pointer; transition: all 0.15s ease;
      text-align: left;
    }
    .popover-item:hover { background: #334155; color: #ffffff; }
    .popover-item.edit-btn:hover { background: rgba(79, 70, 229, 0.25); color: #c7d2fe; }
    .popover-item.logout-menu-btn:hover { background: rgba(239, 68, 68, 0.15); color: #fca5a5; }

    /* Current User Profile Pill */
    .user-pill {
      display: flex; align-items: center; gap: 6px; padding: 6px 8px; border-radius: 8px; background: #1e293b;
      border: 1px solid transparent; transition: all 0.15s ease;
    }
    .user-pill:hover { border-color: #334155; }
    .user-info-trigger {
      display: flex; align-items: center; gap: 10px; flex: 1; min-width: 0;
      cursor: pointer; padding: 4px; border-radius: 6px; transition: background 0.15s ease;
    }
    .user-info-trigger:hover { background: rgba(255, 255, 255, 0.05); }
    .avatar {
      width: 32px; height: 32px; background: #4f46e5; border-radius: 6px; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 13px; color: #ffffff;
    }
    .user-meta { flex: 1; min-width: 0; }
    .user-name {
      font-size: 12px; font-weight: 700; color: #ffffff; white-space: nowrap; overflow: hidden;
      text-overflow: ellipsis; display: flex; align-items: center; gap: 5px;
    }
    .edit-badge-icon { color: #818cf8; opacity: 0.8; flex-shrink: 0; }
    .user-email { font-size: 11px; color: #94a3b8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .menu-chevron {
      color: #94a3b8; display: flex; align-items: center; transition: transform 0.2s ease;
    }
    .menu-chevron.open { transform: rotate(180deg); color: #ffffff; }
    .btn-logout {
      background: none; border: none; color: #94a3b8; cursor: pointer; padding: 6px; display: flex;
      border-radius: 6px; transition: all 0.15s ease;
    }
    .btn-logout:hover { color: #ef4444; background: rgba(239, 68, 68, 0.1); }

    /* Modals */
    .modal-backdrop {
      position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(4px); z-index: 1050; display: flex; align-items: center; justify-content: center; padding: 16px;
    }
    .modal-dialog {
      background: #ffffff; border-radius: 14px; width: 100%; max-width: 450px; padding: 26px;
      box-shadow: 0 20px 25px -5px rgba(0,0,0,0.25); color: #0f172a;
    }
    .modal-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 18px; }
    .modal-title { font-size: 18px; font-weight: 700; color: #0f172a; margin: 0 0 4px 0; }
    .modal-subtitle { font-size: 13px; color: #64748b; margin: 0; }
    .close-btn { background: none; border: none; font-size: 24px; color: #94a3b8; cursor: pointer; line-height: 1; }
    .modal-body { display: flex; flex-direction: column; gap: 14px; }
    .form-group { display: flex; flex-direction: column; gap: 6px; }
    label { font-size: 13px; font-weight: 600; color: #334155; }
    .required { color: #ef4444; }
    .form-control {
      padding: 9px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 13.5px; outline: none;
      transition: all 0.15s ease;
    }
    .form-control:focus { border-color: #4f46e5; box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.15); }
    .form-control.is-invalid { border-color: #ef4444; }
    .disabled-input { background: #f1f5f9; cursor: not-allowed; color: #64748b; }
    .input-hint { font-size: 11.5px; color: #94a3b8; }
    .invalid-feedback { font-size: 12px; color: #ef4444; }
    .section-divider {
      display: flex; align-items: center; margin: 12px 0 6px 0; font-size: 12px; font-weight: 600;
      color: #64748b; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px;
    }
    .modal-footer { display: flex; justify-content: flex-end; gap: 10px; margin-top: 10px; }
    .btn {
      padding: 9px 16px; border-radius: 8px; font-size: 13.5px; font-weight: 600; cursor: pointer;
      border: none; display: flex; align-items: center; justify-content: center; gap: 8px; transition: all 0.15s ease;
    }
    .btn-secondary { background: #f1f5f9; color: #475569; }
    .btn-secondary:hover { background: #e2e8f0; }
    .btn-primary { background: #4f46e5; color: #ffffff; }
    .btn-primary:hover:not(:disabled) { background: #4338ca; }
    .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
    .button-spinner {
      width: 14px; height: 14px; border: 2px solid #ffffff; border-top-color: transparent;
      border-radius: 50%; animation: spin 0.6s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
  `]
})
export class SidebarComponent {
  authService = inject(AuthService);
  themeService = inject(ThemeService);
  private fb = inject(FormBuilder);
  private notification = inject(NotificationService);

  showProfileMenu = false;
  showEditModal = false;
  saving = false;

  profileForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    currency: ['INR', [Validators.required]],
    currentPassword: [''],
    newPassword: ['']
  });

  toggleProfileMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.showProfileMenu = !this.showProfileMenu;
  }

  openEditProfileModal(): void {
    this.showProfileMenu = false;
    const user = this.authService.currentUser();
    if (user) {
      this.profileForm.reset({
        name: user.name,
        currency: user.currency || 'INR',
        currentPassword: '',
        newPassword: ''
      });
    }
    this.showEditModal = true;
  }

  closeEditModal(): void {
    this.showEditModal = false;
    this.profileForm.reset();
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop')) {
      this.closeEditModal();
    }
  }

  onLogout(): void {
    this.showProfileMenu = false;
    this.authService.logout();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.showProfileMenu) {
      const target = event.target as HTMLElement;
      if (!target.closest('.user-pill') && !target.closest('.profile-popover')) {
        this.showProfileMenu = false;
      }
    }
  }

  saveProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    const { name, currency, currentPassword, newPassword } = this.profileForm.value;

    if (newPassword && newPassword.trim().length > 0) {
      if (!currentPassword || currentPassword.trim().length === 0) {
        this.notification.error('Current password is required to set a new password.');
        return;
      }
      if (newPassword.trim().length < 8) {
        this.notification.error('New password must be at least 8 characters long.');
        return;
      }
    }

    this.saving = true;
    this.authService.updateProfile({
      name: name?.trim(),
      currency: currency?.trim(),
      currentPassword: currentPassword ? currentPassword : undefined,
      newPassword: (newPassword && newPassword.trim().length > 0) ? newPassword.trim() : undefined
    }).subscribe({
      next: () => {
        this.saving = false;
        this.notification.success('Profile updated successfully!');
        this.closeEditModal();
      },
      error: (err) => {
        this.saving = false;
        const msg = err.error?.message || 'Failed to update profile.';
        this.notification.error(msg);
      }
    });
  }
}
