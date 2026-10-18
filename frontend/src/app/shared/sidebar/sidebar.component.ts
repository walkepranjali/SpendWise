import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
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
          <span>Pro Financial Suite</span>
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

        <!-- Current User Profile Pill -->
        <div class="user-pill" *ngIf="authService.currentUser() as user">
          <div class="avatar">{{ user.name.charAt(0).toUpperCase() }}</div>
          <div class="user-meta">
            <div class="user-name">{{ user.name }}</div>
            <div class="user-email">{{ user.email }}</div>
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

    .sidebar-footer { padding: 16px 12px; border-top: 1px solid #1e293b; display: flex; flex-direction: column; gap: 12px; }
    .theme-toggle {
      background: #1e293b; border: 1px solid #334155; border-radius: 8px; padding: 8px 12px;
      color: #cbd5e1; font-size: 12px; font-weight: 600; cursor: pointer; display: flex; justify-content: space-between; align-items: center;
    }
    .toggle-pill { background: #334155; padding: 2px 6px; border-radius: 4px; font-size: 10px; }
    .user-pill {
      display: flex; align-items: center; gap: 10px; padding: 10px; border-radius: 8px; background: #1e293b;
    }
    .avatar {
      width: 32px; height: 32px; background: #4f46e5; border-radius: 6px;
      display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 13px; color: #ffffff;
    }
    .user-meta { flex: 1; min-width: 0; }
    .user-name { font-size: 12px; font-weight: 700; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .user-email { font-size: 11px; color: #94a3b8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .btn-logout {
      background: none; border: none; color: #94a3b8; cursor: pointer; padding: 4px; display: flex;
    }
    .btn-logout:hover { color: #ef4444; }
  `]
})
export class SidebarComponent {
  authService = inject(AuthService);
  themeService = inject(ThemeService);
}
