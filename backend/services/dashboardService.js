const db = require('../config/db');

class DashboardService {
  /**
   * Calculate all financial statistics, metrics, charts, and summaries for a specific user
   */
  async getDashboardSummary(userId) {
    // 1. Current Month Metrics
    const currentMonthQuery = `
      SELECT 
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expense_month,
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS total_income_month,
        COUNT(CASE WHEN type = 'expense' THEN id END) AS count_expenses_month,
        COUNT(CASE WHEN type = 'income' THEN id END) AS count_income_month
      FROM expenses
      WHERE user_id = ?
        AND YEAR(expense_date) = YEAR(CURDATE())
        AND MONTH(expense_date) = MONTH(CURDATE())
    `;
    const [[monthResult]] = await db.query(currentMonthQuery, [userId]);

    // 2. Previous Month Metrics (for Month-over-Month comparison)
    const prevMonthQuery = `
      SELECT 
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expense_prev,
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS total_income_prev
      FROM expenses
      WHERE user_id = ?
        AND expense_date >= DATE_SUB(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL 1 MONTH)
        AND expense_date < DATE_FORMAT(CURDATE(), '%Y-%m-01')
    `;
    const [[prevMonthResult]] = await db.query(prevMonthQuery, [userId]);

    // 3. Today's Totals
    const todayQuery = `
      SELECT 
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expense_today,
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS total_income_today,
        COUNT(id) AS today_transactions
      FROM expenses
      WHERE user_id = ? AND expense_date = CURDATE()
    `;
    const [[todayResult]] = await db.query(todayQuery, [userId]);

    // 4. Daily Average Spending in current month
    const [[{ current_day }]] = await db.query('SELECT DAYOFMONTH(CURDATE()) AS current_day');
    const totalExpenseMonth = parseFloat(monthResult.total_expense_month) || 0;
    const totalIncomeMonth = parseFloat(monthResult.total_income_month) || 0;
    const netMonth = totalIncomeMonth - totalExpenseMonth;

    const avgDailySpending = current_day > 0 ? (totalExpenseMonth / current_day) : 0;

    // Month-over-Month calculation
    const prevExpenseMonth = parseFloat(prevMonthResult.total_expense_prev) || 0;
    let momExpenseChange = 0;
    if (prevExpenseMonth > 0) {
      momExpenseChange = Number((((totalExpenseMonth - prevExpenseMonth) / prevExpenseMonth) * 100).toFixed(1));
    }

    // Savings Rate: (Net / Income) * 100
    const savingsRate = totalIncomeMonth > 0 ? Number(((netMonth / totalIncomeMonth) * 100).toFixed(1)) : 0;

    // 5. Overall All-time Outflow / Inflow
    const overallQuery = `
      SELECT 
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS all_time_expense,
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS all_time_income,
        COUNT(id) AS total_transactions
      FROM expenses
      WHERE user_id = ?
    `;
    const [[overallResult]] = await db.query(overallQuery, [userId]);

    // 6. Category-wise Expense Spending
    const categoryExpenseQuery = `
      SELECT 
        c.id AS category_id,
        c.name AS category_name,
        c.color AS category_color,
        COALESCE(SUM(e.amount), 0) AS total_amount,
        COUNT(e.id) AS transaction_count
      FROM categories c
      INNER JOIN expenses e ON c.id = e.category_id AND e.user_id = ? AND e.type = 'expense'
      WHERE c.user_id = ?
      GROUP BY c.id, c.name, c.color
      ORDER BY total_amount DESC
    `;
    const [categoryExpenses] = await db.query(categoryExpenseQuery, [userId, userId]);
    const allTimeExpenseVal = parseFloat(overallResult.all_time_expense) || 1;
    const categoryBreakdown = categoryExpenses.map(cat => ({
      ...cat,
      total_amount: parseFloat(cat.total_amount),
      percentage: allTimeExpenseVal > 0 ? Number(((parseFloat(cat.total_amount) / allTimeExpenseVal) * 100).toFixed(1)) : 0
    }));

    // 7. Last 6 Months Cash Flow Trend (Income vs Expense)
    const trendQuery = `
      SELECT 
        DATE_FORMAT(expense_date, '%b %Y') AS month_label,
        DATE_FORMAT(expense_date, '%Y-%m') AS month_key,
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expense
      FROM expenses
      WHERE user_id = ?
        AND expense_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
      GROUP BY month_key, month_label
      ORDER BY month_key ASC
    `;
    const [monthlyTrend] = await db.query(trendQuery, [userId]);

    // 8. Accounts Liquid Assets & Liabilities
    const accountsQuery = `
      SELECT 
        id, name, type, CAST(balance AS DECIMAL(12, 2)) AS balance
      FROM accounts
      WHERE user_id = ?
      ORDER BY balance DESC
    `;
    const [accounts] = await db.query(accountsQuery, [userId]);
    let totalAssets = 0;
    let totalLiabilities = 0;
    accounts.forEach(acc => {
      const b = parseFloat(acc.balance);
      if (acc.type === 'Credit Card' && b < 0) totalLiabilities += Math.abs(b);
      else if (b >= 0) totalAssets += b;
      else totalLiabilities += Math.abs(b);
    });

    // 9. Recent 6 Transactions
    const recentQuery = `
      SELECT 
        e.id,
        e.category_id,
        e.account_id,
        e.type,
        c.name AS category_name,
        c.color AS category_color,
        a.name AS account_name,
        CAST(e.amount AS DECIMAL(12, 2)) AS amount,
        DATE_FORMAT(e.expense_date, '%Y-%m-%d') AS expense_date,
        e.payment_method,
        e.description,
        e.created_at
      FROM expenses e
      INNER JOIN categories c ON e.category_id = c.id
      LEFT JOIN accounts a ON e.account_id = a.id
      WHERE e.user_id = ?
      ORDER BY e.expense_date DESC, e.id DESC
      LIMIT 6
    `;
    const [recentTransactions] = await db.query(recentQuery, [userId]);

    return {
      metrics: {
        totalExpenseMonth,
        totalIncomeMonth,
        netMonth,
        savingsRate,
        monthExpenseCount: parseInt(monthResult.count_expenses_month, 10),
        monthIncomeCount: parseInt(monthResult.count_income_month, 10),
        totalExpenseToday: parseFloat(todayResult.total_expense_today),
        totalIncomeToday: parseFloat(todayResult.total_income_today),
        avgDailySpending: parseFloat(avgDailySpending.toFixed(2)),
        momExpenseChange,
        totalAllTimeExpense: parseFloat(overallResult.all_time_expense),
        totalAllTimeIncome: parseFloat(overallResult.all_time_income),
        totalNetWorth: totalAssets - totalLiabilities,
        totalAssets,
        totalLiabilities,
        totalTransactions: parseInt(overallResult.total_transactions, 10),
        daysInMonthElapsed: current_day
      },
      categoryBreakdown,
      monthlyTrend,
      accounts,
      recentTransactions
    };
  }
}

module.exports = new DashboardService();
