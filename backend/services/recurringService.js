const db = require('../config/db');

class RecurringService {
  async getRecurringTransactions(userId) {
    const query = `
      SELECT 
        r.id,
        r.user_id,
        r.category_id,
        r.account_id,
        r.type,
        c.name AS category_name,
        c.color AS category_color,
        a.name AS account_name,
        CAST(r.amount AS DECIMAL(12, 2)) AS amount,
        r.frequency,
        DATE_FORMAT(r.next_date, '%Y-%m-%d') AS next_date,
        r.description,
        r.status,
        r.created_at
      FROM recurring_transactions r
      INNER JOIN categories c ON r.category_id = c.id
      LEFT JOIN accounts a ON r.account_id = a.id
      WHERE r.user_id = ?
      ORDER BY r.next_date ASC
    `;
    const [rows] = await db.query(query, [userId]);
    return rows;
  }

  async createRecurring(userId, { category_id, account_id, type = 'expense', amount, frequency, next_date, description }) {
    const query = `
      INSERT INTO recurring_transactions (user_id, category_id, account_id, type, amount, frequency, next_date, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const [result] = await db.query(query, [
      userId,
      category_id,
      account_id || null,
      type,
      parseFloat(amount),
      frequency || 'monthly',
      next_date,
      description.trim()
    ]);
    return { id: result.insertId };
  }

  async updateRecurring(id, userId, { category_id, account_id, type, amount, frequency, next_date, description, status }) {
    const query = `
      UPDATE recurring_transactions
      SET category_id = ?, account_id = ?, type = ?, amount = ?, frequency = ?, next_date = ?, description = ?, status = ?
      WHERE id = ? AND user_id = ?
    `;
    await db.query(query, [
      category_id,
      account_id || null,
      type,
      parseFloat(amount),
      frequency,
      next_date,
      description.trim(),
      status || 'active',
      id,
      userId
    ]);
    return { id: parseInt(id, 10) };
  }

  async toggleStatus(id, userId) {
    const [rows] = await db.query('SELECT status FROM recurring_transactions WHERE id = ? AND user_id = ?', [id, userId]);
    if (rows.length === 0) {
      throw new Error('Recurring rule not found.');
    }
    const newStatus = rows[0].status === 'active' ? 'paused' : 'active';
    await db.query('UPDATE recurring_transactions SET status = ? WHERE id = ? AND user_id = ?', [newStatus, id, userId]);
    return { id, status: newStatus };
  }

  async deleteRecurring(id, userId) {
    const [result] = await db.query('DELETE FROM recurring_transactions WHERE id = ? AND user_id = ?', [id, userId]);
    if (result.affectedRows === 0) {
      throw new Error('Recurring rule not found.');
    }
    return { id: parseInt(id, 10), message: 'Recurring transaction deleted.' };
  }
}

module.exports = new RecurringService();
