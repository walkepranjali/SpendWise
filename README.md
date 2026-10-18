# SpendWise 💰

SpendWise is a personal finance and expense tracking web application designed to help you track income, manage expenses, set budgets, and achieve savings goals.

---

## ✨ Features

- **Dashboard**: Quick overview of your income, expenses, net balance, and spending trends with charts.
- **Transactions Ledger**: Record income and expenses with categories, payment methods, notes, and CSV export.
- **Account Management**: Track balances across multiple accounts (Bank, Cash, UPI, Credit Cards).
- **Budgets & Alerts**: Set monthly budget limits by category with real-time warning indicators.
- **Savings Goals**: Set target goals and track progress towards milestones.
- **Theme Support**: Easily toggle between dark and light themes.

---

## 🛠️ Tech Stack

- **Frontend**: Angular, TypeScript, Chart.js
- **Backend**: Node.js, Express.js
- **Database**: MySQL / MariaDB
- **Authentication**: JWT (JSON Web Tokens) & bcrypt

---

## 🚀 Getting Started

### Prerequisites
- Node.js installed
- MySQL running (e.g., via XAMPP)

### 1. Set Up the Database
Import the schema into MySQL:
```bash
mysql -u root < database/schema.sql
```
*(If using XAMPP on Windows: `C:\xampp\mysql\bin\mysql.exe -u root < database\schema.sql`)*

### 2. Start the Backend
```bash
cd backend
npm install
npm start
```
Runs at `http://localhost:5000`.

### 3. Start the Frontend
```bash
cd frontend
npm install
npm start
```
Open `http://localhost:4200` in your browser.

---

