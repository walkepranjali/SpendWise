import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="toast-container" *ngIf="notificationService.toasts().length > 0">
      <div 
        *ngFor="let toast of notificationService.toasts()" 
        class="toast-card" 
        [ngClass]="toast.type"
      >
        <div class="toast-icon">
          <span *ngIf="toast.type === 'success'">✓</span>
          <span *ngIf="toast.type === 'error'">✕</span>
          <span *ngIf="toast.type === 'info'">ℹ</span>
        </div>
        <div class="toast-message">{{ toast.message }}</div>
        <button class="toast-close" (click)="notificationService.remove(toast.id)">×</button>
      </div>
    </div>
  `,
  styles: [`
    .toast-container {
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 10px;
      max-width: 420px;
      width: calc(100% - 40px);
      pointer-events: none;
    }
    .toast-card {
      pointer-events: auto;
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      border-radius: 8px;
      background: #ffffff;
      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1);
      border-left: 4px solid #4f46e5;
      animation: slideIn 0.2s ease-out;
    }
    .toast-card.success {
      border-left-color: #10b981;
    }
    .toast-card.error {
      border-left-color: #ef4444;
    }
    .toast-card.info {
      border-left-color: #3b82f6;
    }
    .toast-icon {
      font-weight: 700;
      font-size: 14px;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .success .toast-icon { background: #d1fae5; color: #065f46; }
    .error .toast-icon { background: #fee2e2; color: #991b1b; }
    .info .toast-icon { background: #dbeafe; color: #1e40af; }
    .toast-message {
      flex: 1;
      font-size: 13.5px;
      color: #1e293b;
      font-weight: 500;
      line-height: 1.4;
    }
    .toast-close {
      background: none;
      border: none;
      font-size: 18px;
      color: #94a3b8;
      cursor: pointer;
      line-height: 1;
      padding: 0 4px;
    }
    .toast-close:hover {
      color: #475569;
    }
    @keyframes slideIn {
      from { transform: translateX(100%); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }
  `]
})
export class ToastComponent {
  notificationService = inject(NotificationService);
}
