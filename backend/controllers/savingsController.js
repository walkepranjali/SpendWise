const savingsService = require('../services/savingsService');

class SavingsController {
  async getGoals(req, res, next) {
    try {
      const goals = await savingsService.getSavingsGoals(req.user.id);
      res.status(200).json({
        success: true,
        count: goals.length,
        data: goals
      });
    } catch (error) {
      next(error);
    }
  }

  async createGoal(req, res, next) {
    try {
      const { name, target_amount, current_amount, target_date } = req.body;
      const result = await savingsService.createGoal(req.user.id, { name, target_amount, current_amount, target_date });
      res.status(201).json({
        success: true,
        message: 'Savings goal created successfully.',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async updateGoal(req, res, next) {
    try {
      const { id } = req.params;
      const { name, target_amount, current_amount, target_date } = req.body;
      const result = await savingsService.updateGoal(id, req.user.id, { name, target_amount, current_amount, target_date });
      res.status(200).json({
        success: true,
        message: 'Savings goal updated.',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async contribute(req, res, next) {
    try {
      const { id } = req.params;
      const { amount } = req.body;
      const result = await savingsService.contributeToGoal(id, req.user.id, { amount });
      res.status(200).json({
        success: true,
        message: 'Contribution recorded successfully.',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteGoal(req, res, next) {
    try {
      const { id } = req.params;
      const result = await savingsService.deleteGoal(id, req.user.id);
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

module.exports = new SavingsController();
