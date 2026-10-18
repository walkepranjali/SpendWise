const express = require('express');
const router = express.Router();
const expenseController = require('../controllers/expenseController');
const { validateExpense } = require('../middleware/validator');
const { authenticateToken } = require('../middleware/authMiddleware');

router.use(authenticateToken);

router.get('/', (req, res, next) => expenseController.getExpenses(req, res, next));
router.get('/:id', (req, res, next) => expenseController.getExpenseById(req, res, next));
router.post('/', validateExpense, (req, res, next) => expenseController.createExpense(req, res, next));
router.put('/:id', validateExpense, (req, res, next) => expenseController.updateExpense(req, res, next));
router.delete('/bulk', (req, res, next) => expenseController.deleteBulk(req, res, next));
router.delete('/:id', (req, res, next) => expenseController.deleteExpense(req, res, next));

module.exports = router;
