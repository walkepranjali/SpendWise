# SpendWise Pro — Financial Management & Analytics Platform

[![Node.js](https://img.shields.io/badge/Node.js-v24.19.0-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express.js-v4.21.2-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![Angular](https://img.shields.io/badge/Angular-v22.1.6-DD0031?logo=angular&logoColor=white)](https://angular.dev/)
[![MySQL](https://img.shields.io/badge/MySQL-MariaDB%2010.4-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Chart.js](https://img.shields.io/badge/Chart.js-v4.4.7-FF6384?logo=chartdotjs&logoColor=white)](https://www.chartjs.org/)
[![JWT](https://img.shields.io/badge/JWT-Protected-000000?logo=jsonwebtokens&logoColor=white)](https://jwt.io/)

A full-stack, portfolio-grade financial management platform engineered with **Angular (Standalone, Signals, Reactive Forms)**, **Node.js / Express (CommonJS)**, **MySQL / MariaDB (XAMPP)**, and **Chart.js**. Built with multi-tenant data isolation, ACID database transactions, JWT authentication, and interactive financial data visualizations.

---

## 🌟 Key Upgraded Highlights

### 1. Security & Multi-Tenant Authentication
- **User Authentication**: Secure registration and login with `bcryptjs` password hashing (10 salt rounds).
- **JWT Protection**: Expirable tokens with Angular functional HTTP interceptor (`authInterceptor`) automatically attaching Bearer tokens.
- **Route Access Guards**: Functional `authGuard` and `guestGuard` securing private modules and managing redirects.
- **Strict Data Isolation**: Every database query enforces tenant isolation (`WHERE user_id = ?`).
- **Rate Limiting**: Brute-force protection on authentication routes with `express-rate-limit`.

### 2. Multi-Account Liquidity Management
- **Account Types**: Bank Accounts, Cash Wallets, UPI Wallets, and Credit Cards.
- **Real-Time Portfolio Balances**: Net worth, total liquid assets, and active liabilities computed live.
- **ACID Transaction Balance Synchronization**: Recording an income or expense atomically updates account balances inside a database transaction (`beginTransaction`, `commit`, `rollback`). Reverting or deleting a transaction restores account balance.

### 3. Advanced Transactions Ledger
- **Income & Expense Tracking**: Separate inflows and outflows with categorized metadata.
- **Server-Side Pagination & Sorting**: High-performance querying with page-based pagination, sorting, and aggregate sums.
- **Multi-Criteria Filtering**: Filter by description keywords, category, linked account, and custom date ranges.
- **One-Click CSV Export**: Direct client-side CSV download formatted for spreadsheets.

### 4. Budgets & Threshold Alerts
- **Master & Category Budgets**: Configure monthly targets for overall spending and specific categories.
- **Utilization Tracking**: Live spending calculations displaying percentage utilization and remaining balance.
- **Spending Alerts**: Color-coded badges indicating `NORMAL` (<80%), `WARNING` (80%-99%), or `EXCEEDED` (≥100%).

### 5. Savings Goals
- **Milestone Tracking**: Define financial goals with target amounts and completion deadlines.
- **Days Remaining**: Real-time counter of days left until milestone deadline.
- **Quick Contributions**: Deposit additional funds to track savings momentum.

### 6. Executive Dashboard & Dual Visualizations
- **Comparative Metrics**: Total Monthly Income, Monthly Outflow, Net Balance, and Savings Rate percentage.
- **Month-over-Month Trend**: Spending percentage delta compared against previous billing cycle.
- **Dual Visualizations (Chart.js)**:
  1. **6-Month Cash Flow Trend**: Grouped bar chart comparing income vs. outflow over time.
  2. **Category Allocation**: Doughnut chart showing categorized expenditure distribution.
- **Dark & Light Mode Switcher**: Seamless theme switcher persisted in `localStorage`.

---

## 🗄️ Database Architecture

```text
┌─────────────────┐       ┌─────────────────┐
│      users      │───┬──<│    accounts     │
└─────────────────┘   │   └─────────────────┘
         │            │            │
         │            ├──<┌─────────────────┐
         │            │   │   categories    │
         │            │   └─────────────────┘
         │            │            │
         │            └──<┌─────────────────┐
         │                │    expenses     │
         │                └─────────────────┘
         ├──<┌─────────────────┐
         │   │     budgets     │
         │   └─────────────────┘
         └──<┌─────────────────┐
             │  savings_goals  │
             └─────────────────┘
```

---

## 🚀 Quick Start Guide

### 1. Database Setup
Ensure **MySQL** is running in your XAMPP Control Panel on port 3306:
```bash
# Apply full upgraded schema with seed data
C:\xampp\mysql\bin\mysql.exe -u root < database\schema.sql
```

### 2. Backend Setup
```bash
cd backend
npm install
npm test      # Executes full 12-stage test suite
npm start     # Runs on http://localhost:5000
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm start     # Runs on http://localhost:4200
```

---

## 🔑 Demo Account Credentials
| Parameter | Value |
| :--- | :--- |
| **Email** | `admin@spendwise.com` |
| **Password** | `Password123!` |
| **Features** | Pre-seeded with bank accounts, categories, income, expenses, and savings goals. |

---

## 📡 API Endpoints Overview (`/api/v1`)

| Module | Method & Endpoint | Description |
| :--- | :--- | :--- |
| **Auth** | `POST /auth/register` | User signup with automated category & account provisioning |
| | `POST /auth/login` | User login returning JWT token |
| | `GET /auth/me` | Current authenticated user profile |
| **Accounts** | `GET /accounts/summary` | Liquid assets, liabilities, and net worth |
| | `GET /accounts` | List all payment accounts |
| | `POST /accounts` | Create new payment account |
| **Transactions** | `GET /expenses` | Filtered, paged transactions (`type`, `category_id`, `account_id`) |
| | `POST /expenses` | Create transaction with atomic balance update |
| | `DELETE /expenses/:id`| Delete transaction and restore account balance |
| **Budgets** | `GET /budgets?month=YYYY-MM` | Monthly budgets with utilization and threshold warnings |
| | `POST /budgets` | Set overall or category budget limit |
| **Savings** | `GET /savings` | List savings goals with progress and remaining days |
| | `POST /savings/:id/contribute` | Deposit contribution towards savings milestone |
| **Dashboard** | `GET /dashboard/summary` | Financial metrics, MoM change, 6-month cash flow trend |

---

## 🧪 Postman Collection
Import `postman/Expense_Tracker_API.postman_collection.json` into Postman to test all endpoints.
