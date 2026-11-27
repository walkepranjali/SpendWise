const bcrypt = require('bcryptjs');

process.env.JWT_SECRET = 'test_secret_key_with_at_least_32_characters_long_for_spendwise';

// Mock database pool
jest.mock('../config/db', () => ({
  query: jest.fn(),
  getConnection: jest.fn()
}));

const db = require('../config/db');
const authService = require('../services/authService');

describe('AuthService - updateProfile Password Validation & Bcrypt Tests', () => {
  const mockUser = {
    id: 1,
    name: 'Demo User',
    email: 'admin@spendwise.com',
    password_hash: '',
    currency: 'INR'
  };

  beforeAll(async () => {
    // Generate real bcrypt hash for test user
    mockUser.password_hash = await bcrypt.hash('CurrentValidPass123!', 10);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    db.query.mockImplementation((sql) => {
      if (sql.includes('SELECT id, name, email, password_hash, currency FROM users WHERE id = ?')) {
        return Promise.resolve([[mockUser]]);
      }
      if (sql.includes('UPDATE users SET')) {
        return Promise.resolve([{ affectedRows: 1 }]);
      }
      return Promise.resolve([[]]);
    });
  });

  test('rejects new password shorter than 8 characters', async () => {
    await expect(
      authService.updateProfile(1, {
        currentPassword: 'CurrentValidPass123!',
        newPassword: 'short'
      })
    ).rejects.toMatchObject({
      message: 'New password must be at least 8 characters long.',
      statusCode: 400
    });

    expect(db.query).not.toHaveBeenCalledWith(
      expect.stringContaining('UPDATE users SET'),
      expect.anything()
    );
  });

  test('rejects when new password is provided without current password', async () => {
    await expect(
      authService.updateProfile(1, {
        newPassword: 'BrandNewPassword123!'
      })
    ).rejects.toMatchObject({
      message: 'Current password is required to change your password.',
      statusCode: 400
    });

    expect(db.query).not.toHaveBeenCalledWith(
      expect.stringContaining('UPDATE users SET'),
      expect.anything()
    );
  });

  test('rejects when current password does not match with bcrypt', async () => {
    await expect(
      authService.updateProfile(1, {
        currentPassword: 'IncorrectPassword999!',
        newPassword: 'BrandNewPassword123!'
      })
    ).rejects.toMatchObject({
      message: 'Current password is incorrect.',
      statusCode: 400
    });

    expect(db.query).not.toHaveBeenCalledWith(
      expect.stringContaining('UPDATE users SET'),
      expect.anything()
    );
  });

  test('rejects when current password is provided without new password', async () => {
    await expect(
      authService.updateProfile(1, {
        currentPassword: 'CurrentValidPass123!'
      })
    ).rejects.toMatchObject({
      message: 'New password is required when current password is provided.',
      statusCode: 400
    });
  });

  test('successfully updates password when current password matches bcrypt verification', async () => {
    const result = await authService.updateProfile(1, {
      currentPassword: 'CurrentValidPass123!',
      newPassword: 'BrandNewPassword123!'
    });

    expect(result).toHaveProperty('user');
    expect(result).toHaveProperty('token');
    expect(result.user.name).toBe('Demo User');

    // Verify DB update was called with a new bcrypt hash
    expect(db.query).toHaveBeenCalledWith(
      expect.stringContaining('UPDATE users SET password_hash = ? WHERE id = ?'),
      expect.arrayContaining([expect.any(String), 1])
    );

    // Verify the new hash is valid and matches the new password
    const updateParams = db.query.mock.calls.find((call) =>
      call[0].includes('UPDATE users SET password_hash = ?')
    )[1];
    const newPasswordHash = updateParams[0];
    const matchesNew = await bcrypt.compare('BrandNewPassword123!', newPasswordHash);
    expect(matchesNew).toBe(true);
  });

  test('updates name and currency without modifying password when password fields are omitted', async () => {
    const result = await authService.updateProfile(1, {
      name: 'Updated Name',
      currency: 'USD'
    });

    expect(result.user.name).toBe('Updated Name');
    expect(result.user.currency).toBe('USD');

    expect(db.query).toHaveBeenCalledWith(
      expect.stringContaining('UPDATE users SET name = ?, currency = ? WHERE id = ?'),
      ['Updated Name', 'USD', 1]
    );
  });
});
