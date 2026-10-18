const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const categoryRoutes = require('./categoryRoutes');
const expenseRoutes = require('./expenseRoutes');
const accountRoutes = require('./accountRoutes');
const budgetRoutes = require('./budgetRoutes');
const savingsRoutes = require('./savingsRoutes');
const recurringRoutes = require('./recurringRoutes');
const dashboardRoutes = require('./dashboardRoutes');

// Public Auth routes
router.use('/auth', authRoutes);

// Protected Financial Core routes
router.use('/categories', categoryRoutes);
router.use('/expenses', expenseRoutes);
router.use('/accounts', accountRoutes);
router.use('/budgets', budgetRoutes);
router.use('/savings', savingsRoutes);
router.use('/recurring', recurringRoutes);
router.use('/dashboard', dashboardRoutes);

// Health check endpoint
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'SpendWise Financial Management API is operational',
    version: '2.0.0',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
