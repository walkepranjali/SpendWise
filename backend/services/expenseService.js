const db = require('../config/db');

class ExpenseService {
  /**
   * Fetch expenses/income transactions with filters, search, sorting and server-side pagination
   */
  async getExpenses(userId, filters = {}) {
    const {
      search,
      category_id,
      account_id,
      type,
      start_date,
      end_date,
      min_amount,
      max_amount,
      sort_by = 'expense_date',
      sort_order = 'DESC',
      page = 1,
      limit = 20
    } = filters;

    let whereClause = ' WHERE e.user_id = ?';
    const params = [userId];

    if (type && ['expense', 'income'].includes(type)) {
      whereClause += ' AND e.type = ?';
      params.push(type);
    }

    if (search && search.trim() !== '') {
      whereClause += ' AND (e.description LIKE ? OR e.notes LIKE ? OR e.tags LIKE ?)';
      const term = `%${search.trim()}%`;
      params.push(term, term, term);
    }

    if (category_id && parseInt(category_id, 10) > 0) {
      whereClause += ' AND e.category_id = ?';
      params.push(parseInt(category_id, 10));
    }

    if (account_id && parseInt(account_id, 10) > 0) {
      whereClause += ' AND e.account_id = ?';
      params.push(parseInt(account_id, 10));
    }

    if (start_date && /^\d{4}-\d{2}-\d{2}$/.test(start_date)) {
      whereClause += ' AND e.expense_date >= ?';
      params.push(start_date);
    }

    if (end_date && /^\d{4}-\d{2}-\d{2}$/.test(end_date)) {
      whereClause += ' AND e.expense_date <= ?';
      params.push(end_date);
    }

    if (min_amount !== undefined && !isNaN(parseFloat(min_amount))) {
      whereClause += ' AND e.amount >= ?';
      params.push(parseFloat(min_amount));
    }

    if (max_amount !== undefined && !isNaN(parseFloat(max_amount))) {
      whereClause += ' AND e.amount <= ?';
      params.push(parseFloat(max_amount));
    }

    // Sorting
    const allowedSortColumns = ['expense_date', 'amount', 'created_at', 'description', 'type'];
    const safeSortBy = allowedSortColumns.includes(sort_by) ? `e.${sort_by}` : 'e.expense_date';
    const safeSortOrder = sort_order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    // Pagination
    const isExport = limit === 'all' || limit === -1 || limit === '-1';
    const parsedLimit = isExport ? 10000 : Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const parsedPage = isExport ? 1 : Math.max(1, parseInt(page, 10) || 1);
    const offset = (parsedPage - 1) * parsedLimit;

    // 1. Query for summary and total count for this filtered view
    const countQuery = `
      SELECT 
        COUNT(e.id) AS total_count,
        COALESCE(SUM(CASE WHEN e.type = 'expense' THEN e.amount ELSE 0 END), 0) AS total_expense,
        COALESCE(SUM(CASE WHEN e.type = 'income' THEN e.amount ELSE 0 END), 0) AS total_income
      FROM expenses e
      ${whereClause}
    `;

    // 2. Query for paginated data
    const dataQuery = `
      SELECT 
        e.id,
        e.user_id,
        e.category_id,
        e.account_id,
        e.type,
        c.name AS category_name,
        c.color AS category_color,
        a.name AS account_name,
        a.type AS account_type,
        CAST(e.amount AS DECIMAL(12, 2)) AS amount,
        DATE_FORMAT(e.expense_date, '%Y-%m-%d') AS expense_date,
        e.payment_method,
        e.description,
        e.notes,
        e.tags,
        e.is_recurring,
        e.created_at,
        e.updated_at
      FROM expenses e
      INNER JOIN categories c ON e.category_id = c.id
      LEFT JOIN accounts a ON e.account_id = a.id
      ${whereClause}
      ORDER BY ${safeSortBy} ${safeSortOrder}, e.id DESC
      LIMIT ? OFFSET ?
    `;

    const dataParams = [...params, parsedLimit, offset];

    // Execute count and paginated data queries concurrently
    const [[[countResult]], [rows]] = await Promise.all([
      db.query(countQuery, params),
      db.query(dataQuery, dataParams)
    ]);

    const totalItems = parseInt(countResult.total_count, 10) || 0;
    const totalExpense = parseFloat(countResult.total_expense) || 0;
    const totalIncome = parseFloat(countResult.total_income) || 0;

    return {
      transactions: rows,
      pagination: {
        totalItems,
        totalPages: Math.ceil(totalItems / parsedLimit) || 1,
        currentPage: parsedPage,
        limit: parsedLimit,
        totalExpense,
        totalIncome,
        netCashFlow: totalIncome - totalExpense
      }
    };
  }

  /**
   * Get single transaction by ID with user ownership check
   */
  async getExpenseById(id, userId) {
    const query = `
      SELECT 
        e.id,
        e.user_id,
        e.category_id,
        e.account_id,
        e.type,
        c.name AS category_name,
        c.color AS category_color,
        a.name AS account_name,
        a.type AS account_type,
        CAST(e.amount AS DECIMAL(12, 2)) AS amount,
        DATE_FORMAT(e.expense_date, '%Y-%m-%d') AS expense_date,
        e.payment_method,
        e.description,
        e.notes,
        e.tags,
        e.is_recurring,
        e.created_at,
        e.updated_at
      FROM expenses e
      INNER JOIN categories c ON e.category_id = c.id
      LEFT JOIN accounts a ON e.account_id = a.id
      WHERE e.id = ? AND e.user_id = ?
    `;
    const [rows] = await db.query(query, [id, userId]);
    return rows[0] || null;
  }

  /**
   * Create new transaction with atomic account balance update
   */
  async createExpense(userId, {
    category_id,
    account_id = null,
    type = 'expense',
    amount,
    expense_date,
    payment_method,
    description,
    notes = null,
    tags = null,
    is_recurring = 0
  }) {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      // 1. Verify category exists and belongs to user
      const [categoryRows] = await connection.query(
        'SELECT id, type FROM categories WHERE id = ? AND user_id = ?',
        [category_id, userId]
      );
      if (categoryRows.length === 0) {
        const error = new Error(`Category does not exist.`);
        error.statusCode = 400;
        throw error;
      }

      const finalType = ['expense', 'income'].includes(type) ? type : (categoryRows[0].type || 'expense');
      const numericAmount = parseFloat(amount);

      // 2. Insert transaction
      const insertQuery = `
        INSERT INTO expenses (
          user_id, category_id, account_id, type, amount,
          expense_date, payment_method, description, notes, tags, is_recurring
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
      const [result] = await connection.query(insertQuery, [
        userId,
        category_id,
        account_id || null,
        finalType,
        numericAmount,
        expense_date,
        payment_method || 'UPI',
        description.trim(),
        notes || null,
        tags || null,
        is_recurring ? 1 : 0
      ]);
      const newId = result.insertId;

      // 3. Atomically adjust account balance if account_id is provided
      if (account_id) {
        const balanceChange = finalType === 'income' ? numericAmount : -numericAmount;
        await connection.query(
          'UPDATE accounts SET balance = balance + ? WHERE id = ? AND user_id = ?',
          [balanceChange, account_id, userId]
        );
      }

      await connection.commit();
      return this.getExpenseById(newId, userId);
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  /**
   * Update existing transaction with atomic account balance recalculation
   */
  async updateExpense(id, userId, {
    category_id,
    account_id = null,
    type = 'expense',
    amount,
    expense_date,
    payment_method,
    description,
    notes = null,
    tags = null,
    is_recurring = 0
  }) {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      // 1. Fetch current existing record
      const [existingRows] = await connection.query(
        'SELECT * FROM expenses WHERE id = ? AND user_id = ? FOR UPDATE',
        [id, userId]
      );
      if (existingRows.length === 0) {
        const error = new Error('Transaction not found.');
        error.statusCode = 404;
        throw error;
      }
      const oldExp = existingRows[0];

      // 2. Verify category
      const [categoryRows] = await connection.query(
        'SELECT id FROM categories WHERE id = ? AND user_id = ?',
        [category_id, userId]
      );
      if (categoryRows.length === 0) {
        const error = new Error('Category does not exist.');
        error.statusCode = 400;
        throw error;
      }

      const newAmount = parseFloat(amount);
      const finalType = ['expense', 'income'].includes(type) ? type : 'expense';

      // 3. Revert old account balance impact
      if (oldExp.account_id) {
        const revertChange = oldExp.type === 'income' ? -parseFloat(oldExp.amount) : parseFloat(oldExp.amount);
        await connection.query(
          'UPDATE accounts SET balance = balance + ? WHERE id = ? AND user_id = ?',
          [revertChange, oldExp.account_id, userId]
        );
      }

      // 4. Apply new account balance impact
      if (account_id) {
        const newChange = finalType === 'income' ? newAmount : -newAmount;
        await connection.query(
          'UPDATE accounts SET balance = balance + ? WHERE id = ? AND user_id = ?',
          [newChange, account_id, userId]
        );
      }

      // 5. Update transaction row
      const updateQuery = `
        UPDATE expenses SET
          category_id = ?,
          account_id = ?,
          type = ?,
          amount = ?,
          expense_date = ?,
          payment_method = ?,
          description = ?,
          notes = ?,
          tags = ?,
          is_recurring = ?
        WHERE id = ? AND user_id = ?
      `;
      await connection.query(updateQuery, [
        category_id,
        account_id || null,
        finalType,
        newAmount,
        expense_date,
        payment_method,
        description.trim(),
        notes || null,
        tags || null,
        is_recurring ? 1 : 0,
        id,
        userId
      ]);

      await connection.commit();
      return this.getExpenseById(id, userId);
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  /**
   * Delete transaction with atomic account balance restoration
   */
  async deleteExpense(id, userId) {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      const [existingRows] = await connection.query(
        'SELECT * FROM expenses WHERE id = ? AND user_id = ? FOR UPDATE',
        [id, userId]
      );
      if (existingRows.length === 0) {
        const error = new Error('Transaction not found.');
        error.statusCode = 404;
        throw error;
      }
      const exp = existingRows[0];

      // Revert account balance
      if (exp.account_id) {
        const revertChange = exp.type === 'income' ? -parseFloat(exp.amount) : parseFloat(exp.amount);
        await connection.query(
          'UPDATE accounts SET balance = balance + ? WHERE id = ? AND user_id = ?',
          [revertChange, exp.account_id, userId]
        );
      }

      await connection.query('DELETE FROM expenses WHERE id = ? AND user_id = ?', [id, userId]);
      await connection.commit();

      return { id: parseInt(id, 10), message: 'Transaction deleted successfully.' };
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  /**
   * Bulk Delete Transactions
   */
  async deleteBulk(ids, userId) {
    if (!Array.isArray(ids) || ids.length === 0) {
      throw new Error('No transaction IDs provided for deletion.');
    }

    let deletedCount = 0;
    for (const id of ids) {
      try {
        await this.deleteExpense(id, userId);
        deletedCount++;
      } catch (e) {
        // Continue deleting remainder
      }
    }
    return { count: deletedCount, message: `Successfully deleted ${deletedCount} transaction(s).` };
  }
}

module.exports = new ExpenseService();
