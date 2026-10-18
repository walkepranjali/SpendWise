const db = require('../config/db');

class SavingsService {
  async getSavingsGoals(userId) {
    const query = `
      SELECT 
        id,
        user_id,
        name,
        CAST(target_amount AS DECIMAL(12, 2)) AS target_amount,
        CAST(current_amount AS DECIMAL(12, 2)) AS current_amount,
        DATE_FORMAT(target_date, '%Y-%m-%d') AS target_date,
        DATEDIFF(target_date, CURDATE()) AS days_remaining,
        created_at,
        updated_at
      FROM savings_goals
      WHERE user_id = ?
      ORDER BY target_date ASC
    `;
    const [rows] = await db.query(query, [userId]);

    return rows.map(goal => {
      const target = parseFloat(goal.target_amount);
      const current = parseFloat(goal.current_amount);
      const progress = target > 0 ? Number(((current / target) * 100).toFixed(1)) : 0;
      return {
        ...goal,
        target_amount: target,
        current_amount: current,
        progress_percentage: Math.min(100, progress),
        is_completed: current >= target
      };
    });
  }

  async createGoal(userId, { name, target_amount, current_amount = 0, target_date }) {
    const query = `
      INSERT INTO savings_goals (user_id, name, target_amount, current_amount, target_date)
      VALUES (?, ?, ?, ?, ?)
    `;
    const [result] = await db.query(query, [
      userId,
      name.trim(),
      parseFloat(target_amount),
      parseFloat(current_amount) || 0,
      target_date
    ]);
    return { id: result.insertId };
  }

  async updateGoal(id, userId, { name, target_amount, current_amount, target_date }) {
    const query = `
      UPDATE savings_goals 
      SET name = ?, target_amount = ?, current_amount = ?, target_date = ?
      WHERE id = ? AND user_id = ?
    `;
    await db.query(query, [
      name.trim(),
      parseFloat(target_amount),
      parseFloat(current_amount) || 0,
      target_date,
      id,
      userId
    ]);
    return { id: parseInt(id, 10) };
  }

  async contributeToGoal(id, userId, { amount }) {
    const depositAmount = parseFloat(amount);
    if (isNaN(depositAmount) || depositAmount === 0) {
      throw new Error('Valid contribution amount is required.');
    }

    const query = `
      UPDATE savings_goals 
      SET current_amount = current_amount + ?
      WHERE id = ? AND user_id = ?
    `;
    await db.query(query, [depositAmount, id, userId]);
    return { id: parseInt(id, 10), added: depositAmount };
  }

  async deleteGoal(id, userId) {
    const [result] = await db.query('DELETE FROM savings_goals WHERE id = ? AND user_id = ?', [id, userId]);
    if (result.affectedRows === 0) {
      const error = new Error('Savings goal not found.');
      error.statusCode = 404;
      throw error;
    }
    return { id: parseInt(id, 10), message: 'Savings goal deleted.' };
  }
}

module.exports = new SavingsService();
