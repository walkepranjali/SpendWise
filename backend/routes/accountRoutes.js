const express = require('express');
const router = express.Router();
const accountController = require('../controllers/accountController');
const { validateAccount } = require('../middleware/validator');
const { authenticateToken } = require('../middleware/authMiddleware');

router.use(authenticateToken);

router.get('/', (req, res, next) => accountController.getAccounts(req, res, next));
router.get('/summary', (req, res, next) => accountController.getSummary(req, res, next));
router.get('/:id', (req, res, next) => accountController.getAccountById(req, res, next));
router.post('/', validateAccount, (req, res, next) => accountController.createAccount(req, res, next));
router.put('/:id', validateAccount, (req, res, next) => accountController.updateAccount(req, res, next));
router.delete('/:id', (req, res, next) => accountController.deleteAccount(req, res, next));

module.exports = router;
