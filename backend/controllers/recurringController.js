const recurringService = require('../services/recurringService');

class RecurringController {
  async getRecurring(req, res, next) {
    try {
      const rules = await recurringService.getRecurringTransactions(req.user.id);
      res.status(200).json({
        success: true,
        count: rules.length,
        data: rules
      });
    } catch (error) {
      next(error);
    }
  }

  async createRecurring(req, res, next) {
    try {
      const { category_id, account_id, type, amount, frequency, next_date, description } = req.body;
      const result = await recurringService.createRecurring(req.user.id, {
        category_id,
        account_id,
        type,
        amount,
        frequency,
        next_date,
        description
      });
      res.status(201).json({
        success: true,
        message: 'Recurring rule scheduled successfully.',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async updateRecurring(req, res, next) {
    try {
      const { id } = req.params;
      const { category_id, account_id, type, amount, frequency, next_date, description, status } = req.body;
      const result = await recurringService.updateRecurring(id, req.user.id, {
        category_id,
        account_id,
        type,
        amount,
        frequency,
        next_date,
        description,
        status
      });
      res.status(200).json({
        success: true,
        message: 'Recurring rule updated.',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async toggleStatus(req, res, next) {
    try {
      const { id } = req.params;
      const result = await recurringService.toggleStatus(id, req.user.id);
      res.status(200).json({
        success: true,
        message: `Recurring rule is now ${result.status}.`,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteRecurring(req, res, next) {
    try {
      const { id } = req.params;
      const result = await recurringService.deleteRecurring(id, req.user.id);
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

module.exports = new RecurringController();
