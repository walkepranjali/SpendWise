const db = require('../config/db');

class CategoryService {
  /**
   * Fetch all categories for a specific user with aggregated expense count and total
   */
  async getAllCategories(userId, type = null) {
    let query = `
      SELECT 
        c.id,
        c.user_id,
        c.name,
        c.type,
        c.color,
        c.created_at,
        COUNT(e.id) AS expense_count,
        COALESCE(SUM(e.amount), 0) AS total_spent
      FROM categories c
      LEFT JOIN expenses e ON c.id = e.category_id AND e.user_id = ?
      WHERE c.user_id = ?
    `;

    const params = [userId, userId];
    if (type && ['expense', 'income'].includes(type)) {
      query += ` AND c.type = ?`;
      params.push(type);
    }

    query += ` GROUP BY c.id ORDER BY c.type DESC, c.name ASC`;
    const [rows] = await db.query(query, params);
    return rows;
  }

  /**
   * Fetch single category by ID with ownership verification
   */
  async getCategoryById(id, userId) {
    const query = `
      SELECT 
        c.id,
        c.user_id,
        c.name,
        c.type,
        c.color,
        c.created_at,
        COUNT(e.id) AS expense_count
      FROM categories c
      LEFT JOIN expenses e ON c.id = e.category_id AND e.user_id = ?
      WHERE c.id = ? AND c.user_id = ?
      GROUP BY c.id
    `;
    const [rows] = await db.query(query, [userId, id, userId]);
    return rows[0] || null;
  }

  /**
   * Create a new category for a user
   */
  async createCategory(userId, { name, color, type = 'expense' }) {
    const trimmedName = name.trim();
    const finalColor = color || '#6366f1';
    const categoryType = ['expense', 'income'].includes(type) ? type : 'expense';

    // Check collision for this user
    const [existing] = await db.query(
      'SELECT id FROM categories WHERE user_id = ? AND LOWER(name) = LOWER(?) AND type = ?',
      [userId, trimmedName, categoryType]
    );
    if (existing.length > 0) {
      const error = new Error(`A ${categoryType} category with the name "${trimmedName}" already exists.`);
      error.statusCode = 409;
      throw error;
    }

    const query = 'INSERT INTO categories (user_id, name, type, color) VALUES (?, ?, ?, ?)';
    const [result] = await db.query(query, [userId, trimmedName, categoryType, finalColor]);

    return {
      id: result.insertId,
      user_id: userId,
      name: trimmedName,
      type: categoryType,
      color: finalColor
    };
  }

  /**
   * Update category
   */
  async updateCategory(id, userId, { name, color, type }) {
    const trimmedName = name.trim();
    const finalColor = color || '#6366f1';

    const existing = await this.getCategoryById(id, userId);
    if (!existing) {
      const error = new Error(`Category not found.`);
      error.statusCode = 404;
      throw error;
    }

    const finalType = type && ['expense', 'income'].includes(type) ? type : existing.type;

    // Check collision with another category of same user
    const [collision] = await db.query(
      'SELECT id FROM categories WHERE user_id = ? AND LOWER(name) = LOWER(?) AND type = ? AND id != ?',
      [userId, trimmedName, finalType, id]
    );
    if (collision.length > 0) {
      const error = new Error(`Another ${finalType} category with the name "${trimmedName}" already exists.`);
      error.statusCode = 409;
      throw error;
    }

    const query = 'UPDATE categories SET name = ?, color = ?, type = ? WHERE id = ? AND user_id = ?';
    await db.query(query, [trimmedName, finalColor, finalType, id, userId]);

    return {
      id: parseInt(id, 10),
      user_id: userId,
      name: trimmedName,
      type: finalType,
      color: finalColor
    };
  }

  /**
   * Delete category - guarded if linked to any transaction
   */
  async deleteCategory(id, userId) {
    const category = await this.getCategoryById(id, userId);
    if (!category) {
      const error = new Error(`Category not found.`);
      error.statusCode = 404;
      throw error;
    }

    if (category.expense_count > 0) {
      const error = new Error(
        `Cannot delete category "${category.name}" because it is currently linked to ${category.expense_count} transaction(s). Please reassign or delete these transactions first.`
      );
      error.statusCode = 400;
      throw error;
    }

    await db.query('DELETE FROM categories WHERE id = ? AND user_id = ?', [id, userId]);
    return { id: parseInt(id, 10), name: category.name };
  }
}

module.exports = new CategoryService();
