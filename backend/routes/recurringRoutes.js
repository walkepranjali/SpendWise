const express = require('express');
const router = express.Router();
const recurringController = require('../controllers/recurringController');
const { authenticateToken } = require('../middleware/authMiddleware');

router.use(authenticateToken);

router.get('/', (req, res, next) => recurringController.getRecurring(req, res, next));
router.post('/', (req, res, next) => recurringController.createRecurring(req, res, next));
router.put('/:id', (req, res, next) => recurringController.updateRecurring(req, res, next));
router.patch('/:id/toggle', (req, res, next) => recurringController.toggleStatus(req, res, next));
router.delete('/:id', (req, res, next) => recurringController.deleteRecurring(req, res, next));

module.exports = router;
