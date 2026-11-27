import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="auth-page">
      <div class="auth-card">
        <div class="auth-header">
          <div class="brand-badge">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="12" y1="1" x2="12" y2="23"></line>
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
            </svg>
          </div>
          <h1 class="auth-title">Create an Account</h1>
          <p class="auth-subtitle">Join SpendWise for intelligent financial control</p>
        </div>

        <form [formGroup]="registerForm" (ngSubmit)="onSubmit()" class="auth-form">
          <div class="form-group">
            <label for="name">Full Name</label>
            <input 
              id="name" 
              type="text" 
              formControlName="name" 
              placeholder="Sanjay Sharma" 
              class="form-control"
              [class.is-invalid]="isFieldInvalid('name')"
            />
            <div *ngIf="isFieldInvalid('name')" class="invalid-feedback">
              Full name is required.
            </div>
          </div>

          <div class="form-group">
            <label for="email">Email Address</label>
            <input 
              id="email" 
              type="email" 
              formControlName="email" 
              placeholder="you@domain.com" 
              class="form-control"
              [class.is-invalid]="isFieldInvalid('email')"
            />
            <div *ngIf="isFieldInvalid('email')" class="invalid-feedback">
              A valid email address is required.
            </div>
          </div>

          <div class="form-group">
            <label for="password">Password (min 8 characters)</label>
            <input 
              id="password" 
              type="password" 
              formControlName="password" 
              placeholder="••••••••" 
              class="form-control"
              [class.is-invalid]="isFieldInvalid('password')"
            />
            <div *ngIf="isFieldInvalid('password')" class="invalid-feedback">
              Password must be at least 8 characters long.
            </div>
          </div>

          <button type="submit" class="btn btn-primary" [disabled]="registerForm.invalid || submitting">
            <span *ngIf="submitting" class="button-spinner"></span>
            {{ submitting ? 'Creating Account...' : 'Get Started Free' }}
          </button>
        </form>

        <div class="auth-footer">
          <p>Already have an account? <a routerLink="/login">Sign In</a></p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #0f172a;
      padding: 24px;
    }
    .auth-card {
      background: #ffffff;
      border-radius: 16px;
      padding: 36px 32px;
      width: 100%;
      max-width: 440px;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
    }
    .auth-header {
      text-align: center;
      margin-bottom: 24px;
    }
    .brand-badge {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      background: linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #ffffff;
      margin-bottom: 16px;
      box-shadow: 0 4px 12px rgba(79, 70, 229, 0.4);
    }
    .auth-title {
      font-size: 22px;
      font-weight: 700;
      color: #0f172a;
      margin: 0 0 6px 0;
      letter-spacing: -0.5px;
    }
    .auth-subtitle {
      font-size: 13.5px;
      color: #64748b;
      margin: 0;
    }
    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    label {
      font-size: 13px;
      font-weight: 600;
      color: #334155;
    }
    .form-control {
      padding: 11px 14px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 14px;
      color: #0f172a;
      outline: none;
      transition: all 0.15s ease;
    }
    .form-control:focus {
      border-color: #4f46e5;
      box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.15);
    }
    .form-control.is-invalid {
      border-color: #ef4444;
      background: #fffafa;
    }
    .invalid-feedback {
      font-size: 12px;
      color: #ef4444;
    }
    .btn {
      padding: 12px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      border: none;
      transition: all 0.15s ease;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      margin-top: 6px;
    }
    .btn-primary {
      background: #4f46e5;
      color: #ffffff;
    }
    .btn-primary:hover:not(:disabled) {
      background: #4338ca;
    }
    .btn-primary:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    .auth-footer {
      text-align: center;
      margin-top: 24px;
      font-size: 13px;
      color: #64748b;
    }
    .auth-footer a {
      color: #4f46e5;
      font-weight: 600;
      text-decoration: none;
    }
    .auth-footer a:hover {
      text-decoration: underline;
    }
    .button-spinner {
      width: 14px;
      height: 14px;
      border: 2px solid #ffffff;
      border-top-color: transparent;
      border-radius: 50%;
      animation: spin 0.6s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
  `]
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private notification = inject(NotificationService);

  submitting = false;

  registerForm: FormGroup = this.fb.group({
    name: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]]
  });

  isFieldInvalid(field: string): boolean {
    const ctrl = this.registerForm.get(field);
    return !!(ctrl && ctrl.invalid && (ctrl.dirty || ctrl.touched));
  }

  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.authService.register(this.registerForm.value).subscribe({
      next: (res) => {
        this.submitting = false;
        this.notification.success(`Account created! Welcome to SpendWise, ${res.data.user.name}!`);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.submitting = false;
        const errorMessage = err.error?.errors?.[0] || err.error?.message || 'Registration failed.';
        this.notification.error(errorMessage);
      }
    });
  }
}
