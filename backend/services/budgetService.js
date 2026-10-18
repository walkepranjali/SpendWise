const db = require('../config/db');

class BudgetService {
  /**
   * Get budgets for a given month with current spending, utilization %, remaining and status
   */
  async getBudgetsForMonth(userId, month) {
    const targetMonth = month || new Date().toISOString().substring(0, 7); // 'YYYY-MM'

    // 1. Fetch budgets configured for this month
    const query = `
      SELECT 
        b.id,
        b.user_id,
        b.category_id,
        c.name AS category_name,
        c.color AS category_color,
        CAST(b.amount AS DECIMAL(12, 2)) AS budget_amount,
        b.month,
        b.created_at
      FROM budgets b
      LEFT JOIN categories c ON b.category_id = c.id
      WHERE b.user_id = ? AND b.month = ?
      ORDER BY (b.category_id IS NULL) DESC, c.name ASC
    `;
    const [budgets] = await db.query(query, [userId, targetMonth]);

    // 2. Compute spending for overall and per-category for this month
    const spendingQuery = `
      SELECT 
        category_id,
        COALESCE(SUM(amount), 0) AS total_spent
      FROM expenses
      WHERE user_id = ?
        AND type = 'expense'
        AND DATE_FORMAT(expense_date, '%Y-%m') = ?
      GROUP BY category_id
    `;
    const [categorySpending] = await db.query(spendingQuery, [userId, targetMonth]);
    const spendingMap = new Map();
    let totalMonthlySpent = 0;

    categorySpending.forEach(row => {
      const spent = parseFloat(row.total_spent);
      spendingMap.set(row.category_id, spent);
      totalMonthlySpent += spent;
    });

    const enrichedBudgets = budgets.map(b => {
      const budgetLimit = parseFloat(b.budget_amount);
      const spent = b.category_id === null 
        ? totalMonthlySpent 
        : (spendingMap.get(b.category_id) || 0);

      const remaining = budgetLimit - spent;
      const utilization = budgetLimit > 0 ? Number(((spent / budgetLimit) * 100).toFixed(1)) : 0;

      let status = 'NORMAL';
      if (utilization >= 100) {
        status = 'EXCEEDED';
      } else if (utilization >= 80) {
        status = 'WARNING';
      }

      return {
        ...b,
        budget_amount: budgetLimit,
        total_spent: spent,
        remaining_balance: remaining,
        utilization_percentage: utilization,
        status, // 'NORMAL' | 'WARNING' | 'EXCEEDED'
        is_overall: b.category_id === null
      };
    });

    return {
      month: targetMonth,
      totalSpent: totalMonthlySpent,
      budgets: enrichedBudgets
    };
  }

  /**
   * Set or update budget (category_id can be null for overall budget)
   */
  async setBudget(userId, { category_id = null, amount, month }) {
    const targetMonth = month || new Date().toISOString().substring(0, 7);
    const budgetAmount = parseFloat(amount);
    const parsedCategoryId = category_id ? parseInt(category_id, 10) : null;

    const query = `
      INSERT INTO budgets (user_id, category_id, amount, month)
      VALUES (?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE amount = VALUES(amount), updated_at = CURRENT_TIMESTAMP
    `;
    await db.query(query, [userId, parsedCategoryId, budgetAmount, targetMonth]);

    return this.getBudgetsForMonth(userId, targetMonth);
  }

  /**
   * Delete a budget
   */
  async deleteBudget(id, userId) {
    const [rows] = await db.query('SELECT id, month FROM budgets WHERE id = ? AND user_id = ?', [id, userId]);
    if (rows.length === 0) {
      const error = new Error('Budget not found.');
      error.statusCode = 404;
      throw error;
    }
    await db.query('DELETE FROM budgets WHERE id = ? AND user_id = ?', [id, userId]);
    return { id: parseInt(id, 10), message: 'Budget deleted successfully.' };
  }

  /**
   * Historical budget comparison (Last 6 months)
   */
  async getHistoricalComparison(userId) {
    const query = `
      SELECT 
        b.month,
        COALESCE(MAX(CASE WHEN b.category_id IS NULL THEN b.amount END), 0) AS overall_budget,
        (
          SELECT COALESCE(SUM(e.amount), 0)
          FROM expenses e
          WHERE e.user_id = ?
            AND e.type = 'expense'
            AND DATE_FORMAT(e.expense_date, '%Y-%m') = b.month
        ) AS actual_spent
      FROM budgets b
      WHERE b.user_id = ?
      GROUP BY b.month
      ORDER BY b.month DESC
      LIMIT 6
    `;
    const [rows] = await db.query(query, [userId, userId]);
    return rows.reverse();
  }
}

module.exports = new BudgetService();
