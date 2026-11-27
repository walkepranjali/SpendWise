const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

class AuthService {
  /**
   * Generate JWT Token
   */
  generateToken(user) {
    const payload = {
      id: user.id,
      email: user.email,
      name: user.name
    };
    return jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
  }

  /**
   * Register a new user with automatic initial accounts & categories
   */
  async register({ name, email, password }) {
    const trimmedEmail = email.toLowerCase().trim();
    const trimmedName = name.trim();

    // Check email uniqueness
    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [trimmedEmail]);
    if (existing.length > 0) {
      const error = new Error('An account with this email address already exists.');
      error.statusCode = 409;
      throw error;
    }

    // Hash password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      // 1. Insert User
      const [userResult] = await connection.query(
        'INSERT INTO users (name, email, password_hash, currency) VALUES (?, ?, ?, ?)',
        [trimmedName, trimmedEmail, passwordHash, 'INR']
      );
      const userId = userResult.insertId;

      // 2. Seed Default Accounts
      const defaultAccounts = [
        [userId, 'Bank Account', 'Bank Account', 0.00],
        [userId, 'Cash Wallet', 'Cash', 0.00],
        [userId, 'UPI Wallet', 'UPI', 0.00]
      ];
      await connection.query(
        'INSERT INTO accounts (user_id, name, type, balance) VALUES ?',
        [defaultAccounts]
      );

      // 3. Seed Default Categories (Expense & Income)
      const defaultCategories = [
        [userId, 'Food & Dining', 'expense', '#ef4444'],
        [userId, 'Travel & Transport', 'expense', '#f97316'],
        [userId, 'Shopping', 'expense', '#8b5cf6'],
        [userId, 'Bills & Utilities', 'expense', '#06b6d4'],
        [userId, 'Health & Medical', 'expense', '#10b981'],
        [userId, 'Other Expense', 'expense', '#64748b'],
        [userId, 'Monthly Salary', 'income', '#10b981'],
        [userId, 'Freelancing', 'income', '#3b82f6'],
        [userId, 'Investments', 'income', '#8b5cf6'],
        [userId, 'Other Income', 'income', '#64748b']
      ];
      await connection.query(
        'INSERT INTO categories (user_id, name, type, color) VALUES ?',
        [defaultCategories]
      );

      await connection.commit();

      const user = {
        id: userId,
        name: trimmedName,
        email: trimmedEmail,
        currency: 'INR'
      };

      const token = this.generateToken(user);
      return { user, token };
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  /**
   * User Login
   */
  async login({ email, password }) {
    const trimmedEmail = email.toLowerCase().trim();

    const [rows] = await db.query(
      'SELECT id, name, email, password_hash, currency FROM users WHERE email = ?',
      [trimmedEmail]
    );

    if (rows.length === 0) {
      const error = new Error('Invalid email or password.');
      error.statusCode = 401;
      throw error;
    }

    const userRecord = rows[0];
    const isPasswordValid = await bcrypt.compare(password, userRecord.password_hash);
    if (!isPasswordValid) {
      const error = new Error('Invalid email or password.');
      error.statusCode = 401;
      throw error;
    }

    const user = {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      currency: userRecord.currency
    };

    const token = this.generateToken(user);
    return { user, token };
  }

  /**
   * Get User Profile
   */
  async getProfile(userId) {
    const [rows] = await db.query(
      'SELECT id, name, email, currency, created_at FROM users WHERE id = ?',
      [userId]
    );
    if (rows.length === 0) {
      const error = new Error('User not found.');
      error.statusCode = 404;
      throw error;
    }
    return rows[0];
  }

  /**
   * Update User Profile (Name, Currency, optional Password change)
   */
  async updateProfile(userId, { name, currency, currentPassword, newPassword } = {}) {
    const [rows] = await db.query(
      'SELECT id, name, email, password_hash, currency FROM users WHERE id = ?',
      [userId]
    );

    if (rows.length === 0) {
      const error = new Error('User not found.');
      error.statusCode = 404;
      throw error;
    }

    const userRecord = rows[0];
    const updates = [];
    const params = [];

    // 1. Update Name
    let updatedName = userRecord.name;
    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length === 0) {
        const error = new Error('Name cannot be empty.');
        error.statusCode = 400;
        throw error;
      }
      if (name.trim().length > 100) {
        const error = new Error('Name cannot exceed 100 characters.');
        error.statusCode = 400;
        throw error;
      }
      updatedName = name.trim();
      updates.push('name = ?');
      params.push(updatedName);
    }

    // 2. Update Currency
    let updatedCurrency = userRecord.currency;
    if (currency !== undefined) {
      if (typeof currency !== 'string' || currency.trim().length === 0) {
        const error = new Error('Currency cannot be empty.');
        error.statusCode = 400;
        throw error;
      }
      if (currency.trim().length > 10) {
        const error = new Error('Currency cannot exceed 10 characters.');
        error.statusCode = 400;
        throw error;
      }
      updatedCurrency = currency.trim().toUpperCase();
      updates.push('currency = ?');
      params.push(updatedCurrency);
    }

    // 3. Update Password (if requested)
    if (newPassword !== undefined && newPassword !== null && newPassword !== '') {
      if (typeof newPassword !== 'string' || newPassword.length < 8) {
        const error = new Error('New password must be at least 8 characters long.');
        error.statusCode = 400;
        throw error;
      }

      if (!currentPassword || typeof currentPassword !== 'string' || currentPassword.length === 0) {
        const error = new Error('Current password is required to change your password.');
        error.statusCode = 400;
        throw error;
      }

      const isCurrentValid = await bcrypt.compare(currentPassword, userRecord.password_hash);
      if (!isCurrentValid) {
        const error = new Error('Current password is incorrect.');
        error.statusCode = 400;
        throw error;
      }

      const saltRounds = 10;
      const newHash = await bcrypt.hash(newPassword, saltRounds);
      updates.push('password_hash = ?');
      params.push(newHash);
    } else if (currentPassword) {
      const error = new Error('New password is required when current password is provided.');
      error.statusCode = 400;
      throw error;
    }

    if (updates.length > 0) {
      params.push(userId);
      await db.query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);
    }

    const updatedUser = {
      id: userRecord.id,
      name: updatedName,
      email: userRecord.email,
      currency: updatedCurrency
    };

    const token = this.generateToken(updatedUser);
    return { user: updatedUser, token };
  }
}

module.exports = new AuthService();
