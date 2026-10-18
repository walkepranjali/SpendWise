const express = require('express');
const router = express.Router();
const budgetController = require('../controllers/budgetController');
const { validateBudget } = require('../middleware/validator');
const { authenticateToken } = require('../middleware/authMiddleware');

router.use(authenticateToken);

router.get('/', (req, res, next) => budgetController.getBudgets(req, res, next));
router.get('/history', (req, res, next) => budgetController.getHistory(req, res, next));
router.post('/', validateBudget, (req, res, next) => budgetController.setBudget(req, res, next));
router.delete('/:id', (req, res, next) => budgetController.deleteBudget(req, res, next));

module.exports = router;
