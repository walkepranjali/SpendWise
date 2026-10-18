const budgetService = require('../services/budgetService');

class BudgetController {
  async getBudgets(req, res, next) {
    try {
      const { month } = req.query;
      const data = await budgetService.getBudgetsForMonth(req.user.id, month);
      res.status(200).json({
        success: true,
        data
      });
    } catch (error) {
      next(error);
    }
  }

  async setBudget(req, res, next) {
    try {
      const { category_id, amount, month } = req.body;
      const data = await budgetService.setBudget(req.user.id, { category_id, amount, month });
      res.status(200).json({
        success: true,
        message: 'Budget saved successfully.',
        data
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteBudget(req, res, next) {
    try {
      const { id } = req.params;
      const result = await budgetService.deleteBudget(id, req.user.id);
      res.status(200).json({
        success: true,
        message: result.message,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async getHistory(req, res, next) {
    try {
      const history = await budgetService.getHistoricalComparison(req.user.id);
      res.status(200).json({
        success: true,
        data: history
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new BudgetController();
