import { Component, OnInit, OnDestroy, inject, ElementRef, ViewChild, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { DashboardService } from '../../core/services/dashboard.service';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="dashboard-page">
      <!-- Header -->
      <div class="page-header">
        <div>
          <h1 class="page-title">Executive Financial Overview</h1>
          <p class="page-subtitle">Real-time cash flow, net savings, account balances, and categorized spending analytics</p>
        </div>
        <div class="header-actions">
          <a routerLink="/expenses" class="btn btn-primary">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            Record Transaction
          </a>
        </div>
      </div>

      <!-- Loading State -->
      <div *ngIf="dashboardService.loading() && !dashboardService.summary()" class="loading-state">
        <div class="spinner"></div>
        <p>Calculating financial metrics from database...</p>
      </div>

      <!-- Content -->
      <div *ngIf="dashboardService.summary() as summary" class="dashboard-content">
        <!-- 4 Key Financial Metric Cards -->
        <div class="metrics-grid">
          <!-- Monthly Income -->
          <div class="metric-card success">
            <div class="metric-header">
              <span class="metric-label">Monthly Income</span>
              <div class="metric-icon">💰</div>
            </div>
            <div class="metric-value text-success">₹{{ summary.metrics.totalIncomeMonth | number:'1.2-2' }}</div>
            <div class="metric-footer">
              <span>{{ summary.metrics.monthIncomeCount }} incoming credit(s)</span>
            </div>
          </div>

          <!-- Monthly Outflow -->
          <div class="metric-card danger">
            <div class="metric-header">
              <span class="metric-label">Monthly Outflow</span>
              <div class="metric-icon">💳</div>
            </div>
            <div class="metric-value text-danger">₹{{ summary.metrics.totalExpenseMonth | number:'1.2-2' }}</div>
            <div class="metric-footer">
              <span *ngIf="summary.metrics.momExpenseChange !== 0" [class.text-danger]="summary.metrics.momExpenseChange > 0">
                {{ summary.metrics.momExpenseChange > 0 ? '▲ +' : '▼ ' }}{{ summary.metrics.momExpenseChange }}% vs last month
              </span>
              <span *ngIf="summary.metrics.momExpenseChange === 0">Baseline month spending</span>
            </div>
          </div>

          <!-- Net Savings Balance -->
          <div class="metric-card primary">
            <div class="metric-header">
              <span class="metric-label">Net Monthly Balance</span>
              <div class="metric-icon">📈</div>
            </div>
            <div class="metric-value" [class.text-danger]="summary.metrics.netMonth < 0">
              ₹{{ summary.metrics.netMonth | number:'1.2-2' }}
            </div>
            <div class="metric-footer">
              <span class="savings-pill">Savings Rate: {{ summary.metrics.savingsRate }}%</span>
            </div>
          </div>

          <!-- Total Net Worth -->
          <div class="metric-card info">
            <div class="metric-header">
              <span class="metric-label">Portfolio Net Worth</span>
              <div class="metric-icon">🏛️</div>
            </div>
            <div class="metric-value">₹{{ summary.metrics.totalNetWorth | number:'1.2-2' }}</div>
            <div class="metric-footer">
              <span>Assets: ₹{{ summary.metrics.totalAssets | number:'1.0-0' }} | Liab: ₹{{ summary.metrics.totalLiabilities | number:'1.0-0' }}</span>
            </div>
          </div>
        </div>

        <!-- Dual Chart Section -->
        <div class="analytics-grid">
          <!-- 6-Month Cash Flow Trend Chart -->
          <div class="content-card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Cash Flow Trend (Income vs Outflow)</h3>
                <span class="card-subtitle">Historical 6-month monthly financial trajectory</span>
              </div>
            </div>
            <div class="chart-container">
              <canvas #trendChart></canvas>
            </div>
          </div>

          <!-- Category Spending Breakdown Chart -->
          <div class="content-card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Category Spending Distribution</h3>
                <span class="card-subtitle">Relative expenditure across assigned categories</span>
              </div>
            </div>
            <div class="chart-container">
              <canvas #categoryChart></canvas>
            </div>
          </div>
        </div>

        <!-- Accounts & Recent Transactions Two-Column Grid -->
        <div class="split-grid">
          <!-- Linked Accounts Overview -->
          <div class="content-card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Payment Accounts</h3>
                <span class="card-subtitle">Real-time balances across wallets and banks</span>
              </div>
              <a routerLink="/accounts" class="card-action">Manage →</a>
            </div>

            <div class="accounts-summary-list">
              <div *ngFor="let acc of summary.accounts" class="acc-summary-row">
                <div class="acc-name-group">
                  <span class="acc-badge">{{ acc.type }}</span>
                  <span class="acc-title">{{ acc.name }}</span>
                </div>
                <div class="acc-balance font-bold" [class.text-danger]="Number(acc.balance) < 0">
                  ₹{{ acc.balance | number:'1.2-2' }}
                </div>
              </div>
              <div *ngIf="summary.accounts.length === 0" class="empty-state">
                No accounts configured. <a routerLink="/accounts">Add your first account</a>.
              </div>
            </div>
          </div>

          <!-- Recent Transactions Feed -->
          <div class="content-card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Recent Transactions</h3>
                <span class="card-subtitle">Latest 6 financial operations</span>
              </div>
              <a routerLink="/expenses" class="card-action">View All →</a>
            </div>

            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Category</th>
                    <th class="text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let exp of summary.recentTransactions">
                    <td class="font-medium text-muted date-cell">{{ exp.expense_date }}</td>
                    <td class="font-semibold text-dark">
                      {{ exp.description }}
                      <span *ngIf="exp.account_name" class="account-tag">via {{ exp.account_name }}</span>
                    </td>
                    <td>
                      <span class="badge" [style.color]="exp.category_color" [style.background-color]="exp.category_color + '18'">
                        {{ exp.category_name }}
                      </span>
                    </td>
                    <td class="text-right font-bold" [class.text-success]="exp.type === 'income'" [class.text-danger]="exp.type === 'expense'">
                      {{ exp.type === 'income' ? '+ ' : '- ' }}₹{{ exp.amount | number:'1.2-2' }}
                    </td>
                  </tr>
                  <tr *ngIf="summary.recentTransactions.length === 0">
                    <td colspan="4" class="empty-cell">No transactions recorded yet.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dashboard-page { padding: 32px; max-width: 1300px; margin: 0 auto; }
    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 28px; }
    .page-title { font-size: 24px; font-weight: 700; color: #0f172a; margin: 0 0 6px 0; }
    .page-subtitle { font-size: 14px; color: #64748b; margin: 0; }
    .btn {
      display: inline-flex; align-items: center; gap: 8px; padding: 10px 18px; border-radius: 8px;
      font-size: 13.5px; font-weight: 600; cursor: pointer; border: none; text-decoration: none;
    }
    .btn-primary { background: #4f46e5; color: #ffffff; box-shadow: 0 4px 12px -2px rgba(79, 70, 229, 0.4); }

    .metrics-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px; margin-bottom: 28px; }
    .metric-card {
      background: #ffffff; border-radius: 12px; padding: 22px; border: 1px solid #e2e8f0;
      box-shadow: 0 1px 3px rgba(0,0,0,0.05); position: relative; overflow: hidden;
    }
    .metric-card::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 4px; }
    .metric-card.success::before { background: #10b981; }
    .metric-card.danger::before { background: #ef4444; }
    .metric-card.primary::before { background: #4f46e5; }
    .metric-card.info::before { background: #3b82f6; }

    .metric-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
    .metric-label { font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }
    .metric-icon { width: 32px; height: 32px; border-radius: 8px; background: #f8fafc; display: flex; align-items: center; justify-content: center; font-size: 16px; }
    .metric-value { font-size: 26px; font-weight: 700; color: #0f172a; margin-bottom: 8px; }
    .text-success { color: #10b981 !important; }
    .text-danger { color: #ef4444 !important; }
    .metric-footer { font-size: 12px; color: #94a3b8; }
    .savings-pill { background: #d1fae5; color: #065f46; padding: 3px 8px; border-radius: 12px; font-weight: 700; }

    .analytics-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 28px; }
    @media (max-width: 960px) { .analytics-grid { grid-template-columns: 1fr; } }
    .split-grid { display: grid; grid-template-columns: 1fr 1.4fr; gap: 20px; }
    @media (max-width: 960px) { .split-grid { grid-template-columns: 1fr; } }

    .content-card {
      background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; padding: 22px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    }
    .card-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 18px; }
    .card-title { font-size: 16px; font-weight: 700; color: #0f172a; margin: 0 0 4px 0; }
    .card-subtitle { font-size: 12.5px; color: #64748b; }
    .card-action { font-size: 13px; color: #4f46e5; font-weight: 600; text-decoration: none; }
    .chart-container { position: relative; height: 260px; width: 100%; }

    .accounts-summary-list { display: flex; flex-direction: column; gap: 12px; }
    .acc-summary-row {
      display: flex; justify-content: space-between; align-items: center; padding: 10px 12px;
      background: #f8fafc; border-radius: 8px; border: 1px solid #f1f5f9;
    }
    .acc-name-group { display: flex; align-items: center; gap: 10px; }
    .acc-badge { font-size: 11px; padding: 2px 6px; background: #e2e8f0; border-radius: 4px; font-weight: 600; color: #475569; }
    .acc-title { font-size: 13.5px; font-weight: 600; color: #1e293b; }
    .acc-balance { font-size: 14.5px; color: #0f172a; }

    .table-responsive { overflow-x: auto; }
    .data-table { width: 100%; border-collapse: collapse; text-align: left; }
    .data-table th { padding: 10px 12px; font-size: 11.5px; font-weight: 700; text-transform: uppercase; color: #64748b; background: #f8fafc; }
    .data-table td { padding: 12px; font-size: 13px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
    .text-right { text-align: right; }
    .font-semibold { font-weight: 600; }
    .font-bold { font-weight: 700; }
    .text-muted { color: #64748b; }
    .text-dark { color: #0f172a; }
    .account-tag { display: block; font-size: 11px; color: #94a3b8; font-weight: 400; margin-top: 2px; }
    .badge { display: inline-block; padding: 3px 8px; border-radius: 12px; font-size: 11.5px; font-weight: 600; }
    .empty-cell { text-align: center; padding: 28px !important; color: #94a3b8; }
    .loading-state { text-align: center; padding: 48px; color: #64748b; }
    .spinner {
      width: 32px; height: 32px; border: 3px solid #e2e8f0; border-top-color: #4f46e5;
      border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 12px auto;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
  `]
})
export class DashboardComponent implements OnInit, OnDestroy {
  dashboardService = inject(DashboardService);
  Number = Number;

  @ViewChild('trendChart') trendCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('categoryChart') categoryCanvas!: ElementRef<HTMLCanvasElement>;

  trendChartInstance: Chart | null = null;
  categoryChartInstance: Chart | null = null;

  constructor() {
    effect(() => {
      const summary = this.dashboardService.summary();
      if (summary) {
        setTimeout(() => {
          this.renderTrendChart(summary.monthlyTrend);
          this.renderCategoryChart(summary.categoryBreakdown);
        }, 50);
      }
    });
  }

  ngOnInit(): void {
    this.dashboardService.loadSummary().subscribe();
  }

  renderTrendChart(trend: any[]): void {
    if (!this.trendCanvas || !this.trendCanvas.nativeElement || !trend || trend.length === 0) return;
    if (this.trendChartInstance) this.trendChartInstance.destroy();

    const ctx = this.trendCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    this.trendChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: trend.map(t => t.month_label),
        datasets: [
          {
            label: 'Income',
            data: trend.map(t => t.income),
            backgroundColor: '#10b981',
            borderRadius: 6
          },
          {
            label: 'Outflow',
            data: trend.map(t => t.expense),
            backgroundColor: '#ef4444',
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', labels: { boxWidth: 12 } }
        },
        scales: {
          x: { grid: { display: false } },
          y: {
            ticks: {
              callback: (val) => '₹' + val
            }
          }
        }
      }
    });
  }

  renderCategoryChart(breakdown: any[]): void {
    if (!this.categoryCanvas || !this.categoryCanvas.nativeElement || !breakdown || breakdown.length === 0) return;
    if (this.categoryChartInstance) this.categoryChartInstance.destroy();

    const ctx = this.categoryCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    this.categoryChartInstance = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: breakdown.map(b => b.category_name),
        datasets: [{
          data: breakdown.map(b => b.total_amount),
          backgroundColor: breakdown.map(b => b.category_color),
          borderWidth: 2,
          borderColor: '#ffffff',
          hoverOffset: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 10, padding: 12 } },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${ctx.label}: ₹${Number(ctx.raw).toFixed(2)}`
            }
          }
        },
        cutout: '65%'
      }
    });
  }

  ngOnDestroy(): void {
    if (this.trendChartInstance) this.trendChartInstance.destroy();
    if (this.categoryChartInstance) this.categoryChartInstance.destroy();
  }
}
