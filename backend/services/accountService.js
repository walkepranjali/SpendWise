const db = require('../config/db');

class AccountService {
  async getAccounts(userId) {
    const query = `
      SELECT 
        a.id,
        a.user_id,
        a.name,
        a.type,
        CAST(a.balance AS DECIMAL(12, 2)) AS balance,
        a.currency,
        a.created_at,
        COUNT(e.id) AS transaction_count
      FROM accounts a
      LEFT JOIN expenses e ON a.id = e.account_id AND e.user_id = ?
      WHERE a.user_id = ?
      GROUP BY a.id
      ORDER BY a.name ASC
    `;
    const [rows] = await db.query(query, [userId, userId]);
    return rows;
  }

  async getAccountById(id, userId) {
    const query = `
      SELECT 
        a.id,
        a.user_id,
        a.name,
        a.type,
        CAST(a.balance AS DECIMAL(12, 2)) AS balance,
        a.currency,
        a.created_at
      FROM accounts a
      WHERE a.id = ? AND a.user_id = ?
    `;
    const [rows] = await db.query(query, [id, userId]);
    return rows[0] || null;
  }

  async createAccount(userId, { name, type, balance = 0.00 }) {
    const query = `
      INSERT INTO accounts (user_id, name, type, balance)
      VALUES (?, ?, ?, ?)
    `;
    const [result] = await db.query(query, [userId, name.trim(), type, parseFloat(balance) || 0.00]);
    return this.getAccountById(result.insertId, userId);
  }

  async updateAccount(id, userId, { name, type, balance }) {
    const existing = await this.getAccountById(id, userId);
    if (!existing) {
      const error = new Error('Account not found.');
      error.statusCode = 404;
      throw error;
    }

    const query = `
      UPDATE accounts 
      SET name = ?, type = ?, balance = ?
      WHERE id = ? AND user_id = ?
    `;
    await db.query(query, [
      name.trim(),
      type,
      balance !== undefined ? parseFloat(balance) : existing.balance,
      id,
      userId
    ]);
    return this.getAccountById(id, userId);
  }

  async deleteAccount(id, userId) {
    const existing = await this.getAccountById(id, userId);
    if (!existing) {
      const error = new Error('Account not found.');
      error.statusCode = 404;
      throw error;
    }

    // Check transaction count
    const [[{ count }]] = await db.query(
      'SELECT COUNT(id) AS count FROM expenses WHERE account_id = ? AND user_id = ?',
      [id, userId]
    );

    if (count > 0) {
      const error = new Error(`Cannot delete account "${existing.name}" because it is linked to ${count} transaction(s).`);
      error.statusCode = 400;
      throw error;
    }

    await db.query('DELETE FROM accounts WHERE id = ? AND user_id = ?', [id, userId]);
    return { id: parseInt(id, 10), name: existing.name };
  }

  async getAccountsSummary(userId) {
    const accounts = await this.getAccounts(userId);
    let totalAssets = 0;
    let totalLiabilities = 0;

    accounts.forEach(acc => {
      const bal = parseFloat(acc.balance);
      if (acc.type === 'Credit Card' && bal < 0) {
        totalLiabilities += Math.abs(bal);
      } else if (bal >= 0) {
        totalAssets += bal;
      } else {
        totalLiabilities += Math.abs(bal);
      }
    });

    const netWorth = totalAssets - totalLiabilities;
    return {
      accounts,
      totalAssets,
      totalLiabilities,
      netWorth
    };
  }
}

module.exports = new AccountService();
