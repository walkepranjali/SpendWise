const {
  validateRegister,
  validateExpense,
  validateRecurring
} = require('../middleware/validator');

function mockReqRes(body = {}) {
  const req = { body };
  const res = {
    statusCode: null,
    jsonData: null,
    status: function (code) {
      this.statusCode = code;
      return this;
    },
    json: function (data) {
      this.jsonData = data;
      return this;
    }
  };
  const next = jest.fn();
  return { req, res, next };
}

describe('Validator Middleware Tests', () => {
  describe('validateRegister', () => {
    test('rejects short password', () => {
      const { req, res, next } = mockReqRes({
        name: 'John Doe',
        email: 'john@example.com',
        password: 'short'
      });

      validateRegister(req, res, next);

      expect(res.statusCode).toBe(400);
      expect(res.jsonData.success).toBe(false);
      expect(res.jsonData.errors).toContain('Password must be at least 8 characters long.');
      expect(next).not.toHaveBeenCalled();
    });

    test('rejects invalid email', () => {
      const { req, res, next } = mockReqRes({
        name: 'John Doe',
        email: 'not-an-email',
        password: 'StrongPassword123!'
      });

      validateRegister(req, res, next);

      expect(res.statusCode).toBe(400);
      expect(res.jsonData.success).toBe(false);
      expect(res.jsonData.errors).toContain('A valid email address is required.');
      expect(next).not.toHaveBeenCalled();
    });

    test('accepts valid input', () => {
      const { req, res, next } = mockReqRes({
        name: 'John Doe',
        email: 'john@example.com',
        password: 'StrongPassword123!'
      });

      validateRegister(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(res.statusCode).toBeNull();
    });
  });

  describe('validateExpense', () => {
    test('rejects missing description', () => {
      const { req, res, next } = mockReqRes({
        category_id: 1,
        amount: 25.50,
        expense_date: '2026-11-26',
        description: ''
      });

      validateExpense(req, res, next);

      expect(res.statusCode).toBe(400);
      expect(res.jsonData.success).toBe(false);
      expect(res.jsonData.errors).toContain('Description is required and must not be empty.');
      expect(next).not.toHaveBeenCalled();
    });

    test('rejects amount <= 0', () => {
      const { req, res, next } = mockReqRes({
        category_id: 1,
        amount: 0,
        expense_date: '2026-11-26',
        description: 'Coffee'
      });

      validateExpense(req, res, next);

      expect(res.statusCode).toBe(400);
      expect(res.jsonData.success).toBe(false);
      expect(res.jsonData.errors).toContain('Amount must be a positive number greater than 0.');
      expect(next).not.toHaveBeenCalled();
    });

    test('accepts valid input', () => {
      const { req, res, next } = mockReqRes({
        category_id: 1,
        amount: 45.00,
        expense_date: '2026-11-26',
        description: 'Groceries'
      });

      validateExpense(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(res.statusCode).toBeNull();
    });
  });

  describe('validateRecurring', () => {
    test('rejects bad frequency', () => {
      const { req, res, next } = mockReqRes({
        category_id: 1,
        amount: 99.99,
        frequency: 'bi-weekly',
        next_date: '2026-12-01',
        description: 'Gym Membership'
      });

      validateRecurring(req, res, next);

      expect(res.statusCode).toBe(400);
      expect(res.jsonData.success).toBe(false);
      expect(res.jsonData.errors).toEqual(
        expect.arrayContaining([expect.stringContaining('Frequency must be one of: daily, weekly, monthly, yearly')])
      );
      expect(next).not.toHaveBeenCalled();
    });

    test('accepts valid input', () => {
      const { req, res, next } = mockReqRes({
        category_id: 1,
        amount: 99.99,
        frequency: 'monthly',
        next_date: '2026-12-01',
        description: 'Streaming Subscription'
      });

      validateRecurring(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(res.statusCode).toBeNull();
    });
  });
});
