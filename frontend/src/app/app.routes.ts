import { Routes } from '@angular/router';
import { LoginComponent } from './features/auth/login.component';
import { RegisterComponent } from './features/auth/register.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { ExpenseListComponent } from './features/expenses/expense-list.component';
import { AccountListComponent } from './features/accounts/account-list.component';
import { BudgetListComponent } from './features/budgets/budget-list.component';
import { SavingsListComponent } from './features/savings/savings-list.component';
import { CategoryListComponent } from './features/categories/category-list.component';
import { authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'login', component: LoginComponent, canActivate: [guestGuard], title: 'Sign In | SpendWise' },
  { path: 'register', component: RegisterComponent, canActivate: [guestGuard], title: 'Create Account | SpendWise' },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard], title: 'Executive Overview | SpendWise' },
  { path: 'expenses', component: ExpenseListComponent, canActivate: [authGuard], title: 'Transactions Ledger | SpendWise' },
  { path: 'accounts', component: AccountListComponent, canActivate: [authGuard], title: 'Accounts & Liquidity | SpendWise' },
  { path: 'budgets', component: BudgetListComponent, canActivate: [authGuard], title: 'Budgets & Limits | SpendWise' },
  { path: 'savings', component: SavingsListComponent, canActivate: [authGuard], title: 'Savings Goals | SpendWise' },
  { path: 'categories', component: CategoryListComponent, canActivate: [authGuard], title: 'Categories | SpendWise' },
  { path: '**', redirectTo: 'dashboard' }
];
