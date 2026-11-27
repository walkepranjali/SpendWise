# SpendWise 💰

SpendWise is a personal finance and expense tracking web application designed to help you track income, manage expenses, set budgets, and achieve savings goals.

---

## 📸 Screenshots & Live Demo

- **Live Demo**: *[Coming Soon / Add Deployment Link Here]*

### Application Previews

#### 1. Executive Financial Overview (Dashboard)
![Dashboard](docs/screenshots/dashboard.png)

#### 2. Transactions Ledger & Filters
![Transactions Ledger](docs/screenshots/transactions.png)

#### 3. Payment Accounts Management
![Payment Accounts](docs/screenshots/accounts.png)

#### 4. Budgets & Spending Limits
![Budgets and Limits](docs/screenshots/budgets.png)

#### 5. Category Architecture & Rules
![Categories](docs/screenshots/categories.png)

---

## 👤 Demo Account Credentials

You can test SpendWise immediately using the pre-seeded demo user:

- **Email**: `admin@spendwise.com`
- **Password**: `Password123!` (seeded via `database/schema.sql`)

---

## ✨ Features

- **Dashboard**: Quick overview of your income, expenses, net balance, and spending trends with charts.
- **Transactions Ledger**: Record income and expenses with categories, payment methods, notes, and CSV export.
- **Account Management**: Track balances across multiple accounts (Bank, Cash, UPI, Credit Cards).
- **Budgets & Alerts**: Set monthly budget limits by category with real-time warning indicators.
- **Savings Goals**: Set target goals and track progress towards milestones.
- **Recurring Transaction Rules**: Define recurring rules (frequency, next date, amount) for scheduled expenses/income (stores recurring templates without automated execution).
- **Theme Support**: Easily toggle between dark and light themes.

---

## 🏗️ Architecture

SpendWise follows a 3-tier, layered client-server architecture:

```
Angular Frontend (SPA) ──(HTTP / REST + JWT)──> Express API Backend ──> MySQL Database
```

- **Frontend Client**: Angular single-page application built with standalone components, signals for reactive state, and environment-driven configurations.
- **Backend API**: Node.js & Express RESTful API utilizing a layered architecture:
  - **Routes**: Route definitions with middleware (authentication, rate limiting, payload validation).
  - **Controllers**: HTTP request/response orchestration, parameter parsing, and status code formatting.
  - **Services**: Business logic, transactional operations, and database query abstraction.
- **Database**: Relational MySQL schema with foreign keys, cascading constraints, indexed queries, and transactional integrity.

---

## ⚡ Key Technical Highlights

- **JWT + bcrypt Authentication**: Secure stateless token authentication with passwords hashed using bcrypt (salt rounds = 10).
- **Per-User Data Isolation**: Every database query scopes transactions, accounts, budgets, and categories strictly to the authenticated `user_id`.
- **Transactional Balance Updates with Row Locking**: Creating, updating and deleting transactions adjusts the linked account balance inside a MySQL transaction, using `SELECT ... FOR UPDATE` row locks and rollback on failure.
- **Server-Side Pagination, Filtering & Search**: Expenses ledger supports full query filtering (type, category, account, date range, min/max amount, keyword search) and bounded pagination (capped between 1 and 100 per page, with export modes).
- **Security & Rate Limiting**: Hardened with Helmet HTTP headers, environment-specific CORS whitelisting, JSON body parsing with Express's default size limit, and `express-rate-limit` window throttling on both general API routes and authentication endpoints.

---

## 🛠️ Tech Stack

- **Frontend**: Angular, TypeScript, Chart.js
- **Backend**: Node.js, Express.js, Helmet, CORS
- **Database**: MySQL / MariaDB (InnoDB, foreign keys, row locks)
- **Authentication**: JWT (JSON Web Tokens) & bcrypt

---

## 📡 API Endpoints

All API endpoints are prefixed with `/api/v1` (except the root welcome route `/`).

| Method | Endpoint | Auth Required | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/` | No | API root welcome & version info |
| `GET` | `/api/v1/health` | No | System health check and status |
| `POST` | `/api/v1/auth/register` | No | Register a new user account |
| `POST` | `/api/v1/auth/login` | No | Authenticate user and receive JWT token |
| `GET` | `/api/v1/auth/me` | Yes | Get authenticated user profile |
| `PUT` | `/api/v1/auth/profile` | Yes | Update user profile (name, currency, password) |
| `GET` | `/api/v1/dashboard/summary` | Yes | Get aggregate metrics, cashflow, & monthly trend data |
| `GET` | `/api/v1/accounts` | Yes | Get all accounts for authenticated user |
| `GET` | `/api/v1/accounts/summary` | Yes | Get total balance across all accounts |
| `GET` | `/api/v1/accounts/:id` | Yes | Get single account details |
| `POST` | `/api/v1/accounts` | Yes | Create a new financial account |
| `PUT` | `/api/v1/accounts/:id` | Yes | Update an existing account |
| `DELETE` | `/api/v1/accounts/:id` | Yes | Delete an account |
| `GET` | `/api/v1/categories` | Yes | Get all expense and income categories |
| `GET` | `/api/v1/categories/:id` | Yes | Get category details |
| `POST` | `/api/v1/categories` | Yes | Create a new category |
| `PUT` | `/api/v1/categories/:id` | Yes | Update a category |
| `DELETE` | `/api/v1/categories/:id` | Yes | Delete a category |
| `GET` | `/api/v1/expenses` | Yes | Get paginated, filtered transactions (ledger) |
| `GET` | `/api/v1/expenses/:id` | Yes | Get transaction by ID |
| `POST` | `/api/v1/expenses` | Yes | Create a new expense/income transaction |
| `PUT` | `/api/v1/expenses/:id` | Yes | Update an existing transaction |
| `DELETE` | `/api/v1/expenses/bulk` | Yes | Bulk delete transactions |
| `DELETE` | `/api/v1/expenses/:id` | Yes | Delete a transaction |
| `GET` | `/api/v1/budgets` | Yes | Get budgets and current spending for a month |
| `GET` | `/api/v1/budgets/history` | Yes | Get historical budget performance |
| `POST` | `/api/v1/budgets` | Yes | Create or update category/overall budget |
| `DELETE` | `/api/v1/budgets/:id` | Yes | Delete a budget limit |
| `GET` | `/api/v1/savings` | Yes | List all savings goals |
| `POST` | `/api/v1/savings` | Yes | Create a new savings goal |
| `PUT` | `/api/v1/savings/:id` | Yes | Update a savings goal |
| `POST` | `/api/v1/savings/:id/contribute` | Yes | Contribute funds to a savings goal |
| `DELETE` | `/api/v1/savings/:id` | Yes | Delete a savings goal |
| `GET` | `/api/v1/recurring` | Yes | List all recurring transaction rules |
| `POST` | `/api/v1/recurring` | Yes | Create a recurring transaction rule |
| `PUT` | `/api/v1/recurring/:id` | Yes | Update a recurring transaction rule |
| `PATCH` | `/api/v1/recurring/:id/toggle` | Yes | Toggle recurring rule active/paused status |
| `DELETE` | `/api/v1/recurring/:id` | Yes | Delete a recurring transaction rule |

---

## ⚙️ Environment Variables

The backend relies on the following environment variables configured in `backend/.env`:

| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `PORT` | Port the Express server listens on | `5000` |
| `NODE_ENV` | Application environment mode (`development`, `production`) | `development` |
| `DB_HOST` | MySQL database host address | `127.0.0.1` |
| `DB_PORT` | MySQL database port | `3306` |
| `DB_USER` | MySQL database user | `root` |
| `DB_PASSWORD` | MySQL database user password | *(empty by default)* |
| `DB_NAME` | MySQL database schema name | `expense_tracker` |
| `CORS_ORIGIN` | Allowed client origin for CORS requests | `http://localhost:4200` |
| `JWT_SECRET` | Secret key used for signing JWT tokens (min. 32 chars) | *(generate via `crypto`)* |
| `JWT_EXPIRES_IN` | Duration before JWT token expires | `7d` |

To generate a secure 64-byte JWT secret:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+ recommended)
- MySQL / MariaDB (e.g., via XAMPP or native service)

### 1. Set Up the Database
Import the schema into MySQL:
```bash
mysql -u root < database/schema.sql
```
*(If using XAMPP on Windows: `C:\xampp\mysql\bin\mysql.exe -u root < database\schema.sql`)*

### 2. Configure & Start the Backend
```bash
cd backend
cp .env.example .env
# Ensure JWT_SECRET is configured with a secure key >= 32 characters
npm install
npm start
```
Runs at `http://localhost:5000`.

To run backend automated tests:
```bash
npm test
```

### 3. Start the Frontend
```bash
cd frontend
npm install
npm start
```
Open `http://localhost:4200` in your browser.
To produce a production build:
```bash
npm run build
```
