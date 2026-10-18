const express = require('express');
const router = express.Router();
const savingsController = require('../controllers/savingsController');
const { validateSavingsGoal } = require('../middleware/validator');
const { authenticateToken } = require('../middleware/authMiddleware');

router.use(authenticateToken);

router.get('/', (req, res, next) => savingsController.getGoals(req, res, next));
router.post('/', validateSavingsGoal, (req, res, next) => savingsController.createGoal(req, res, next));
router.put('/:id', validateSavingsGoal, (req, res, next) => savingsController.updateGoal(req, res, next));
router.post('/:id/contribute', (req, res, next) => savingsController.contribute(req, res, next));
router.delete('/:id', (req, res, next) => savingsController.deleteGoal(req, res, next));

module.exports = router;
