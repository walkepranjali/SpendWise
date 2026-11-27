/**
 * Validation helpers for Auth, Expense, Category, Account, Budget, Savings inputs
 */

function validateRegister(req, res, next) {
  const { name, email, password } = req.body;
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    errors.push('Full name is required.');
  }

  if (!email || typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim())) {
    errors.push('A valid email address is required.');
  }

  if (!password || typeof password !== 'string' || password.length < 8) {
    errors.push('Password must be at least 8 characters long.');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  next();
}

function validateLogin(req, res, next) {
  const { email, password } = req.body;
  const errors = [];

  if (!email || typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim())) {
    errors.push('A valid email address is required.');
  }

  if (!password || typeof password !== 'string' || password.length === 0) {
    errors.push('Password is required.');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  next();
}

function validateCategory(req, res, next) {
  const { name, color, type } = req.body;
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    errors.push('Category name is required and must not be empty.');
  } else if (name.trim().length > 50) {
    errors.push('Category name cannot exceed 50 characters.');
  }

  if (type && !['expense', 'income'].includes(type)) {
    errors.push('Category type must be either "expense" or "income".');
  }

  if (color && !/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(color)) {
    errors.push('Color must be a valid hex color code (e.g. #6366f1).');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  next();
}

function validateExpense(req, res, next) {
  const { category_id, amount, expense_date, payment_method, description, type } = req.body;
  const errors = [];

  const parsedCategoryId = parseInt(category_id, 10);
  if (!category_id || isNaN(parsedCategoryId) || parsedCategoryId <= 0) {
    errors.push('A valid category_id is required.');
  }

  const parsedAmount = parseFloat(amount);
  if (amount === undefined || amount === null || isNaN(parsedAmount) || parsedAmount <= 0) {
    errors.push('Amount must be a positive number greater than 0.');
  }

  if (!expense_date || !/^\d{4}-\d{2}-\d{2}$/.test(expense_date)) {
    errors.push('Expense date is required and must be in YYYY-MM-DD format.');
  }

  const validMethods = ['Cash', 'Credit Card', 'Debit Card', 'UPI', 'Net Banking'];
  if (payment_method && !validMethods.includes(payment_method)) {
    errors.push(`Payment method must be one of: ${validMethods.join(', ')}.`);
  }

  if (type && !['expense', 'income'].includes(type)) {
    errors.push('Transaction type must be either "expense" or "income".');
  }

  if (!description || typeof description !== 'string' || description.trim().length === 0) {
    errors.push('Description is required and must not be empty.');
  } else if (description.trim().length > 255) {
    errors.push('Description cannot exceed 255 characters.');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  next();
}

function validateAccount(req, res, next) {
  const { name, type, balance } = req.body;
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    errors.push('Account name is required.');
  }

  const validTypes = ['Cash', 'Bank Account', 'UPI', 'Credit Card'];
  if (!type || !validTypes.includes(type)) {
    errors.push(`Account type must be one of: ${validTypes.join(', ')}.`);
  }

  if (balance !== undefined && isNaN(parseFloat(balance))) {
    errors.push('Balance must be a valid number.');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  next();
}

function validateBudget(req, res, next) {
  const { amount, month } = req.body;
  const errors = [];

  const parsedAmount = parseFloat(amount);
  if (amount === undefined || isNaN(parsedAmount) || parsedAmount <= 0) {
    errors.push('Budget amount must be a positive number greater than 0.');
  }

  if (!month || !/^\d{4}-\d{2}$/.test(month)) {
    errors.push('Month is required in YYYY-MM format.');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  next();
}

function validateSavingsGoal(req, res, next) {
  const { name, target_amount, target_date } = req.body;
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    errors.push('Goal name is required.');
  }

  const parsedTarget = parseFloat(target_amount);
  if (target_amount === undefined || isNaN(parsedTarget) || parsedTarget <= 0) {
    errors.push('Target amount must be a positive number greater than 0.');
  }

  if (!target_date || !/^\d{4}-\d{2}-\d{2}$/.test(target_date)) {
    errors.push('Target date is required in YYYY-MM-DD format.');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  next();
}

function validateRecurring(req, res, next) {
  const { category_id, amount, frequency, next_date, description } = req.body;
  const errors = [];

  const parsedCategoryId = parseInt(category_id, 10);
  if (!category_id || isNaN(parsedCategoryId) || parsedCategoryId <= 0 || !Number.isInteger(Number(category_id))) {
    errors.push('Category ID is required and must be a positive integer.');
  }

  const parsedAmount = parseFloat(amount);
  if (amount === undefined || amount === null || isNaN(parsedAmount) || parsedAmount <= 0) {
    errors.push('Amount must be a positive number greater than 0.');
  }

  const allowedFrequencies = ['daily', 'weekly', 'monthly', 'yearly'];
  if (frequency !== undefined && frequency !== null && !allowedFrequencies.includes(frequency)) {
    errors.push(`Frequency must be one of: ${allowedFrequencies.join(', ')}.`);
  }

  if (!next_date || !/^\d{4}-\d{2}-\d{2}$/.test(next_date)) {
    errors.push('Next date is required and must be in YYYY-MM-DD format.');
  }

  if (!description || typeof description !== 'string' || description.trim().length === 0) {
    errors.push('Description is required and must not be empty.');
  } else if (description.trim().length > 255) {
    errors.push('Description cannot exceed 255 characters.');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  next();
}

module.exports = {
  validateRegister,
  validateLogin,
  validateCategory,
  validateExpense,
  validateAccount,
  validateBudget,
  validateSavingsGoal,
  validateRecurring
};
