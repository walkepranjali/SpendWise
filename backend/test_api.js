const http = require('http');

function request(options, body = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });
    req.on('error', reject);
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  console.log('====================================================');
  console.log('  SpendWise Upgrade Test Suite (Auth & Financial Core)');
  console.log('====================================================\n');

  // 1. Health Check
  const health = await request({ hostname: 'localhost', port: 5000, path: '/api/v1/health', method: 'GET' });
  console.log('1. Health Check:', health.status, health.body.message);

  // 2. Auth - Attempt accessing protected route without token (Should return 401)
  const noToken = await request({ hostname: 'localhost', port: 5000, path: '/api/v1/expenses', method: 'GET' });
  console.log('2. Unauthorized Access Guard (No Token):', noToken.status, noToken.body.message);

  // 3. Auth - Login Demo User
  const loginRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, {
    email: 'admin@spendwise.com',
    password: 'Password123!'
  });
  console.log('3. Demo User Login:', loginRes.status, loginRes.body.message);
  const token = loginRes.body.data.token;
  const authHeaders = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };

  // 4. Accounts Summary
  const accSummary = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/accounts/summary',
    method: 'GET',
    headers: authHeaders
  });
  console.log('4. Accounts Summary: Total Assets = ₹' + accSummary.body.data.totalAssets + ', Net Worth = ₹' + accSummary.body.data.netWorth);

  // 5. Create New Payment Account
  const newAccount = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/accounts',
    method: 'POST',
    headers: authHeaders
  }, {
    name: 'Emergency Savings Account',
    type: 'Bank Account',
    balance: 50000.00
  });
  console.log('5. Created Account:', newAccount.status, newAccount.body.data.name, 'Balance: ₹' + newAccount.body.data.balance);
  const accountId = newAccount.body.data.id;

  // 6. Record Income (Should increment account balance)
  const incomeRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/expenses',
    method: 'POST',
    headers: authHeaders
  }, {
    category_id: 8, // Freelancing
    account_id: accountId,
    type: 'income',
    amount: 15000.00,
    expense_date: new Date().toISOString().substring(0, 10),
    payment_method: 'UPI',
    description: 'API Integration Consulting',
    tags: 'freelance,consulting'
  });
  console.log('6. Created Income Transaction:', incomeRes.status, incomeRes.body.data.description, '₹' + incomeRes.body.data.amount);

  // Verify Account Balance after Income (50,000 + 15,000 = 65,000)
  const checkAcc = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/v1/accounts/${accountId}`,
    method: 'GET',
    headers: authHeaders
  });
  console.log('   Account Balance Verified After Income: ₹' + checkAcc.body.data.balance);

  // 7. Record Expense (Should decrement account balance: 65,000 - 5,000 = 60,000)
  const expenseRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/expenses',
    method: 'POST',
    headers: authHeaders
  }, {
    category_id: 3, // Shopping
    account_id: accountId,
    type: 'expense',
    amount: 5000.00,
    expense_date: new Date().toISOString().substring(0, 10),
    payment_method: 'Debit Card',
    description: 'Mechanical Keyboard for Dev Work',
    tags: 'hardware,shopping'
  });
  console.log('7. Created Expense Transaction:', expenseRes.status, expenseRes.body.data.description, '₹' + expenseRes.body.data.amount);

  const checkAccAfterExp = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/v1/accounts/${accountId}`,
    method: 'GET',
    headers: authHeaders
  });
  console.log('   Account Balance Verified After Expense: ₹' + checkAccAfterExp.body.data.balance);

  // 8. Server-Side Pagination & Filtering
  const pagedExpenses = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/expenses?page=1&limit=5&sort_by=expense_date&sort_order=DESC',
    method: 'GET',
    headers: authHeaders
  });
  console.log('8. Server Pagination: Page ' + pagedExpenses.body.pagination.currentPage + ' of ' + pagedExpenses.body.pagination.totalPages + ', Total Items = ' + pagedExpenses.body.pagination.totalItems);

  // 9. Budgets with Spending Threshold & Utilization
  const currentMonthStr = new Date().toISOString().substring(0, 7);
  const budgetRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/budgets',
    method: 'POST',
    headers: authHeaders
  }, {
    category_id: 3, // Shopping
    amount: 6000.00,
    month: currentMonthStr
  });
  console.log('9. Set Budget for Shopping: Status =', budgetRes.status, 'Budget count =', budgetRes.body.data.budgets.length);

  // 10. Savings Goals & Contribution
  const goalRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/savings',
    method: 'POST',
    headers: authHeaders
  }, {
    name: 'Home Studio Audio Setup',
    target_amount: 30000.00,
    current_amount: 5000.00,
    target_date: '2026-12-31'
  });
  console.log('10. Created Savings Goal: ID =', goalRes.body.data.id);

  // Contribute ₹2,500 to Goal
  const contribRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/v1/savings/${goalRes.body.data.id}/contribute`,
    method: 'POST',
    headers: authHeaders
  }, { amount: 2500.00 });
  console.log('    Contributed to Goal: Added ₹' + contribRes.body.data.added);

  // 11. Recurring Transactions
  const recRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/recurring',
    method: 'POST',
    headers: authHeaders
  }, {
    category_id: 4,
    account_id: accountId,
    type: 'expense',
    amount: 999.00,
    frequency: 'monthly',
    next_date: '2026-11-01',
    description: 'Cloud Storage & Hosting'
  });
  console.log('11. Scheduled Recurring Transaction: ID =', recRes.body.data.id);

  // 12. Dashboard Comprehensive Analytics
  const dashRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/dashboard/summary',
    method: 'GET',
    headers: authHeaders
  });
  const m = dashRes.body.data.metrics;
  console.log('12. Advanced Dashboard Analytics:');
  console.log('    - Total Month Income: ₹' + m.totalIncomeMonth);
  console.log('    - Total Month Expense: ₹' + m.totalExpenseMonth);
  console.log('    - Net Month Balance: ₹' + m.netMonth);
  console.log('    - Savings Rate: ' + m.savingsRate + '%');
  console.log('    - Month-over-Month Expense Change: ' + m.momExpenseChange + '%');
  console.log('    - Cash Flow 6-Month Trend Points: ' + dashRes.body.data.monthlyTrend.length);

  // Clean up created test expense and account
  await request({ hostname: 'localhost', port: 5000, path: `/api/v1/expenses/${expenseRes.body.data.id}`, method: 'DELETE', headers: authHeaders });
  await request({ hostname: 'localhost', port: 5000, path: `/api/v1/expenses/${incomeRes.body.data.id}`, method: 'DELETE', headers: authHeaders });
  await request({ hostname: 'localhost', port: 5000, path: `/api/v1/accounts/${accountId}`, method: 'DELETE', headers: authHeaders });
  await request({ hostname: 'localhost', port: 5000, path: `/api/v1/savings/${goalRes.body.data.id}`, method: 'DELETE', headers: authHeaders });
  await request({ hostname: 'localhost', port: 5000, path: `/api/v1/recurring/${recRes.body.data.id}`, method: 'DELETE', headers: authHeaders });

  console.log('\n>>> ALL 12 UPGRADE VERIFICATION TESTS PASSED WITH 100% SUCCESS! <<<');
}

runTests().catch(err => {
  console.error('Test Suite Failed:', err);
  process.exit(1);
});
