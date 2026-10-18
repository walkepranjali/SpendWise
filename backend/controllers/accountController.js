const accountService = require('../services/accountService');

class AccountController {
  async getAccounts(req, res, next) {
    try {
      const accounts = await accountService.getAccounts(req.user.id);
      res.status(200).json({
        success: true,
        count: accounts.length,
        data: accounts
      });
    } catch (error) {
      next(error);
    }
  }

  async getAccountById(req, res, next) {
    try {
      const { id } = req.params;
      const account = await accountService.getAccountById(id, req.user.id);
      if (!account) {
        return res.status(404).json({
          success: false,
          message: 'Account not found.'
        });
      }
      res.status(200).json({
        success: true,
        data: account
      });
    } catch (error) {
      next(error);
    }
  }

  async createAccount(req, res, next) {
    try {
      const { name, type, balance } = req.body;
      const created = await accountService.createAccount(req.user.id, { name, type, balance });
      res.status(201).json({
        success: true,
        message: 'Account created successfully.',
        data: created
      });
    } catch (error) {
      next(error);
    }
  }

  async updateAccount(req, res, next) {
    try {
      const { id } = req.params;
      const { name, type, balance } = req.body;
      const updated = await accountService.updateAccount(id, req.user.id, { name, type, balance });
      res.status(200).json({
        success: true,
        message: 'Account updated successfully.',
        data: updated
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteAccount(req, res, next) {
    try {
      const { id } = req.params;
      const result = await accountService.deleteAccount(id, req.user.id);
      res.status(200).json({
        success: true,
        message: `Account "${result.name}" deleted successfully.`,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async getSummary(req, res, next) {
    try {
      const summary = await accountService.getAccountsSummary(req.user.id);
      res.status(200).json({
        success: true,
        data: summary
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AccountController();
