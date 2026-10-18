const expenseService = require('../services/expenseService');

class ExpenseController {
  async getExpenses(req, res, next) {
    try {
      const {
        search,
        category_id,
        account_id,
        type,
        start_date,
        end_date,
        min_amount,
        max_amount,
        sort_by,
        sort_order,
        page,
        limit
      } = req.query;

      const result = await expenseService.getExpenses(req.user.id, {
        search,
        category_id,
        account_id,
        type,
        start_date,
        end_date,
        min_amount,
        max_amount,
        sort_by,
        sort_order,
        page,
        limit
      });

      res.status(200).json({
        success: true,
        data: result.transactions,
        pagination: result.pagination
      });
    } catch (error) {
      next(error);
    }
  }

  async getExpenseById(req, res, next) {
    try {
      const { id } = req.params;
      const expense = await expenseService.getExpenseById(id, req.user.id);
      if (!expense) {
        return res.status(404).json({
          success: false,
          message: 'Transaction not found.'
        });
      }
      res.status(200).json({
        success: true,
        data: expense
      });
    } catch (error) {
      next(error);
    }
  }

  async createExpense(req, res, next) {
    try {
      const {
        category_id,
        account_id,
        type,
        amount,
        expense_date,
        payment_method,
        description,
        notes,
        tags,
        is_recurring
      } = req.body;

      const newExpense = await expenseService.createExpense(req.user.id, {
        category_id,
        account_id,
        type,
        amount,
        expense_date,
        payment_method,
        description,
        notes,
        tags,
        is_recurring
      });

      res.status(201).json({
        success: true,
        message: `${type === 'income' ? 'Income' : 'Expense'} recorded successfully.`,
        data: newExpense
      });
    } catch (error) {
      next(error);
    }
  }

  async updateExpense(req, res, next) {
    try {
      const { id } = req.params;
      const {
        category_id,
        account_id,
        type,
        amount,
        expense_date,
        payment_method,
        description,
        notes,
        tags,
        is_recurring
      } = req.body;

      const updated = await expenseService.updateExpense(id, req.user.id, {
        category_id,
        account_id,
        type,
        amount,
        expense_date,
        payment_method,
        description,
        notes,
        tags,
        is_recurring
      });

      res.status(200).json({
        success: true,
        message: 'Transaction updated successfully.',
        data: updated
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteExpense(req, res, next) {
    try {
      const { id } = req.params;
      const result = await expenseService.deleteExpense(id, req.user.id);
      res.status(200).json({
        success: true,
        message: 'Transaction deleted successfully.',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteBulk(req, res, next) {
    try {
      const { ids } = req.body;
      const result = await expenseService.deleteBulk(ids, req.user.id);
      res.status(200).json({
        success: true,
        message: result.message,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ExpenseController();
