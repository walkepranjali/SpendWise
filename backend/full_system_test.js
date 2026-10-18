const http = require('http');

function apiCall(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const headers = {
      'Content-Type': 'application/json'
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (payload) {
      headers['Content-Length'] = Buffer.byteLength(payload);
    }

    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path: `/api/v1${path}`,
      method: method,
      headers: headers
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runCompleteSystemVerification() {
  console.log('================================================================');
  console.log('       SPENDWISE PRO — FULL END-TO-END VERIFICATION SUITE       ');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, testName, details = '') {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName}: ${details}`);
      failed++;
    }
  }

  // 1. Health check
  const health = await apiCall('GET', '/health');
  assert(health.status === 200 && health.body.success === true, '1. System Health API is Operational');

  // 2. Authentication Guards
  const unauth = await apiCall('GET', '/expenses');
  assert(unauth.status === 401, '2. Protected Routes Block Unauthenticated Requests (HTTP 401)');

  // 3. Login Demo User
  const login = await apiCall('POST', '/auth/login', {
    email: 'admin@spendwise.com',
    password: 'Password123!'
  });
  assert(login.status === 200 && !!login.body.data.token, '3. Primary User Authentication & JWT Generation');
  const user1Token = login.body.data.token;
  const user1Id = login.body.data.user.id;

  // 4. Multi-Tenant User Isolation Test
  // Create User 2
  const uniqueEmail = `user_${Date.now()}@test.com`;
  const regUser2 = await apiCall('POST', '/auth/register', {
    name: 'Tenant Two',
    email: uniqueEmail,
    password: 'Password123!'
  });
  assert(regUser2.status === 201 && !!regUser2.body.data.token, '4. Dynamic Multi-Tenant Registration (User 2)');
  const user2Token = regUser2.body.data.token;

  // Verify User 2 starts with zero transactions and cannot see User 1's records
  const user2Expenses = await apiCall('GET', '/expenses', null, user2Token);
  assert(user2Expenses.status === 200 && user2Expenses.body.data.length === 0, '5. Strict Multi-Tenant Isolation (User 2 cannot see User 1 transactions)');

  // 5. Validation Rules (Negative amounts, missing fields, malformed dates)
  const badAmount = await apiCall('POST', '/expenses', {
    category_id: 1,
    amount: -500,
    expense_date: '2026-10-18',
    payment_method: 'Cash',
    description: 'Bad Amount Test'
  }, user1Token);
  assert(badAmount.status === 400, '6. Input Validation: Negative Amount Rejected (HTTP 400)');

  const badDate = await apiCall('POST', '/expenses', {
    category_id: 1,
    amount: 100,
    expense_date: 'invalid-date',
    payment_method: 'Cash',
    description: 'Bad Date Test'
  }, user1Token);
  assert(badDate.status === 400, '7. Input Validation: Invalid Date Format Rejected (HTTP 400)');

  // 6. Accounts Lifecycle & Balance Calculation
  const accList = await apiCall('GET', '/accounts', null, user1Token);
  assert(accList.status === 200 && accList.body.data.length >= 1, '8. Retrieve User Payment Accounts');
  const primaryAccount = accList.body.data[0];
  const initialBalance = parseFloat(primaryAccount.balance);

  // 7. Atomic Income Recording (ACID balance increment)
  const incomeAmount = 5000.00;
  const incRes = await apiCall('POST', '/expenses', {
    category_id: 7, // Salary
    account_id: primaryAccount.id,
    type: 'income',
    amount: incomeAmount,
    expense_date: '2026-10-18',
    payment_method: 'Net Banking',
    description: 'Verified System Test Bonus'
  }, user1Token);
  assert(incRes.status === 201 && incRes.body.data.type === 'income', '9. Atomic Inflow Transaction Recorded');

  const accAfterInc = await apiCall('GET', `/accounts/${primaryAccount.id}`, null, user1Token);
  const expectedAfterInc = initialBalance + incomeAmount;
  assert(parseFloat(accAfterInc.body.data.balance) === expectedAfterInc, '10. ACID Balance Verification: Account Incremented Correctly');

  // 8. Atomic Expense Recording (ACID balance decrement)
  const expenseAmount = 1200.00;
  const expRes = await apiCall('POST', '/expenses', {
    category_id: 1, // Food
    account_id: primaryAccount.id,
    type: 'expense',
    amount: expenseAmount,
    expense_date: '2026-10-18',
    payment_method: 'UPI',
    description: 'Verified System Test Outflow'
  }, user1Token);
  assert(expRes.status === 201 && expRes.body.data.type === 'expense', '11. Atomic Outflow Transaction Recorded');

  const accAfterExp = await apiCall('GET', `/accounts/${primaryAccount.id}`, null, user1Token);
  const expectedAfterExp = expectedAfterInc - expenseAmount;
  assert(parseFloat(accAfterExp.body.data.balance) === expectedAfterExp, '12. ACID Balance Verification: Account Decremented Correctly');

  // 9. Revert / Deletion Balance Restoration
  const delExp = await apiCall('DELETE', `/expenses/${expRes.body.data.id}`, null, user1Token);
  assert(delExp.status === 200, '13. Delete Transaction Operation');

  const accAfterDel = await apiCall('GET', `/accounts/${primaryAccount.id}`, null, user1Token);
  assert(parseFloat(accAfterDel.body.data.balance) === expectedAfterInc, '14. ACID Balance Verification: Balance Restored Upon Transaction Deletion');

  // Clean up test income
  await apiCall('DELETE', `/expenses/${incRes.body.data.id}`, null, user1Token);

  // 10. Referential Integrity: Prevent Deletion of Category in Use
  const catInUse = await apiCall('DELETE', '/categories/1', null, user1Token);
  assert(catInUse.status === 400, '15. Referential Integrity: Guard Category Deletion when Transactions Exist');

  // 11. Server-Side Pagination & Filtering
  const paged = await apiCall('GET', '/expenses?page=1&limit=5&sort_by=amount&sort_order=DESC', null, user1Token);
  assert(
    paged.status === 200 && 
    paged.body.pagination.currentPage === 1 && 
    paged.body.data.length <= 5,
    '16. Server-Side Dynamic Pagination & Sorting'
  );

  // 12. Budgets & Threshold Calculation
  const currentMonth = new Date().toISOString().substring(0, 7);
  const budget = await apiCall('POST', '/budgets', {
    category_id: 1,
    amount: 10000,
    month: currentMonth
  }, user1Token);
  assert(budget.status === 200 && budget.body.data.budgets.some(b => b.category_id === 1), '17. Monthly Budget Definition & Utilization Engine');

  // 13. Savings Goals & Contributions
  const goal = await apiCall('POST', '/savings', {
    name: 'QA Validation Fund',
    target_amount: 20000,
    current_amount: 10000,
    target_date: '2026-12-31'
  }, user1Token);
  assert(goal.status === 201, '18. Savings Goal Milestone Creation');

  const contrib = await apiCall('POST', `/savings/${goal.body.data.id}/contribute`, { amount: 5000 }, user1Token);
  assert(contrib.status === 200 && contrib.body.data.added === 5000, '19. Instant Milestone Deposit & Progress Update');

  await apiCall('DELETE', `/savings/${goal.body.data.id}`, null, user1Token);

  // 14. Recurring Transactions
  const recur = await apiCall('POST', '/recurring', {
    category_id: 4,
    account_id: primaryAccount.id,
    type: 'expense',
    amount: 499,
    frequency: 'monthly',
    next_date: '2026-11-01',
    description: 'QA Recurring Rule'
  }, user1Token);
  assert(recur.status === 201, '20. Recurring Rules Engine Creation');

  const toggle = await apiCall('PATCH', `/recurring/${recur.body.data.id}/toggle`, null, user1Token);
  assert(toggle.status === 200 && toggle.body.data.status === 'paused', '21. Recurring Rule Status Toggle');

  await apiCall('DELETE', `/recurring/${recur.body.data.id}`, null, user1Token);

  // 15. Dashboard Financial Metrics Consistency
  const dash = await apiCall('GET', '/dashboard/summary', null, user1Token);
  const m = dash.body.data.metrics;
  const metricsValid = (
    typeof m.totalIncomeMonth === 'number' &&
    typeof m.totalExpenseMonth === 'number' &&
    typeof m.netMonth === 'number' &&
    typeof m.savingsRate === 'number' &&
    m.netMonth === (m.totalIncomeMonth - m.totalExpenseMonth)
  );
  assert(metricsValid, '22. Financial Math Consistency: Net Month = (Income - Expense)');
  assert(dash.body.data.categoryBreakdown.length > 0, '23. Category Spending Breakdown Dataset Generated');
  assert(dash.body.data.monthlyTrend.length > 0, '24. 6-Month Cash Flow Trend Points Calculated');
  assert(dash.body.data.accounts.length > 0, '25. Account Liquid Assets Portfolio Aggregation');

  console.log('\n================================================================');
  console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED (${passed}/${passed + failed})`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runCompleteSystemVerification().catch(err => {
  console.error('Test Runner Failed:', err);
  process.exit(1);
});
