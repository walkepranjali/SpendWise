-- ===================================================
-- SpendWise Full-Stack Database Schema
-- Target RDBMS: MySQL / MariaDB (XAMPP phpMyAdmin)
-- ===================================================

CREATE DATABASE IF NOT EXISTS `expense_tracker`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `expense_tracker`;

SET FOREIGN_KEY_CHECKS = 0;

-- ---------------------------------------------------
-- 1. Users Table (Authentication & Multi-Tenant Isolation)
-- ---------------------------------------------------
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `currency` VARCHAR(10) NOT NULL DEFAULT 'INR',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `idx_user_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------
-- 2. Accounts Table (Cash, Bank, UPI, Credit Cards)
-- ---------------------------------------------------
DROP TABLE IF EXISTS `accounts`;
CREATE TABLE `accounts` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `type` ENUM('Cash', 'Bank Account', 'UPI', 'Credit Card') NOT NULL DEFAULT 'Bank Account',
  `balance` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `currency` VARCHAR(10) NOT NULL DEFAULT 'INR',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_account_user` (`user_id`),
  CONSTRAINT `fk_account_user`
    FOREIGN KEY (`user_id`)
    REFERENCES `users` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------
-- 3. Categories Table (User-isolated Income & Expense Categories)
-- ---------------------------------------------------
DROP TABLE IF EXISTS `categories`;
CREATE TABLE `categories` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(50) NOT NULL,
  `type` ENUM('expense', 'income') NOT NULL DEFAULT 'expense',
  `color` VARCHAR(7) NOT NULL DEFAULT '#6366f1',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_category_user` (`user_id`),
  UNIQUE KEY `idx_user_category_name_type` (`user_id`, `name`, `type`),
  CONSTRAINT `fk_category_user`
    FOREIGN KEY (`user_id`)
    REFERENCES `users` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------
-- 4. Expenses / Transactions Table
-- ---------------------------------------------------
DROP TABLE IF EXISTS `expenses`;
CREATE TABLE `expenses` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `category_id` INT UNSIGNED NOT NULL,
  `account_id` INT UNSIGNED NULL,
  `type` ENUM('expense', 'income') NOT NULL DEFAULT 'expense',
  `amount` DECIMAL(12, 2) NOT NULL,
  `expense_date` DATE NOT NULL,
  `payment_method` ENUM('Cash', 'Credit Card', 'Debit Card', 'UPI', 'Net Banking') NOT NULL DEFAULT 'UPI',
  `description` VARCHAR(255) NOT NULL,
  `notes` TEXT NULL,
  `tags` VARCHAR(255) NULL,
  `is_recurring` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_expense_user` (`user_id`),
  INDEX `idx_expense_date` (`expense_date`),
  INDEX `idx_expense_category` (`category_id`),
  INDEX `idx_expense_account` (`account_id`),
  INDEX `idx_expense_type` (`type`),
  INDEX `idx_user_type_date` (`user_id`, `type`, `expense_date`),
  INDEX `idx_user_category` (`user_id`, `category_id`),
  INDEX `idx_user_account` (`user_id`, `account_id`),
  CONSTRAINT `fk_expense_user`
    FOREIGN KEY (`user_id`)
    REFERENCES `users` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_expense_category`
    FOREIGN KEY (`category_id`)
    REFERENCES `categories` (`id`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT `fk_expense_account`
    FOREIGN KEY (`account_id`)
    REFERENCES `accounts` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------
-- 5. Budgets Table (Monthly overall & category-level targets)
-- ---------------------------------------------------
DROP TABLE IF EXISTS `budgets`;
CREATE TABLE `budgets` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `category_id` INT UNSIGNED NULL, -- NULL indicates overall monthly budget
  `amount` DECIMAL(12, 2) NOT NULL,
  `month` VARCHAR(7) NOT NULL, -- Format: 'YYYY-MM'
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_budget_user` (`user_id`),
  INDEX `idx_budget_month` (`month`),
  UNIQUE KEY `idx_user_category_month` (`user_id`, `category_id`, `month`),
  CONSTRAINT `fk_budget_user`
    FOREIGN KEY (`user_id`)
    REFERENCES `users` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_budget_category`
    FOREIGN KEY (`category_id`)
    REFERENCES `categories` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------
-- 6. Savings Goals Table
-- ---------------------------------------------------
DROP TABLE IF EXISTS `savings_goals`;
CREATE TABLE `savings_goals` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `target_amount` DECIMAL(12, 2) NOT NULL,
  `current_amount` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `target_date` DATE NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_savings_user` (`user_id`),
  CONSTRAINT `fk_savings_user`
    FOREIGN KEY (`user_id`)
    REFERENCES `users` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------
-- 7. Recurring Transactions Table
-- ---------------------------------------------------
DROP TABLE IF EXISTS `recurring_transactions`;
CREATE TABLE `recurring_transactions` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `category_id` INT UNSIGNED NOT NULL,
  `account_id` INT UNSIGNED NULL,
  `type` ENUM('expense', 'income') NOT NULL DEFAULT 'expense',
  `amount` DECIMAL(12, 2) NOT NULL,
  `frequency` ENUM('daily', 'weekly', 'monthly', 'yearly') NOT NULL DEFAULT 'monthly',
  `next_date` DATE NOT NULL,
  `description` VARCHAR(255) NOT NULL,
  `status` ENUM('active', 'paused') NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_recurring_user` (`user_id`),
  CONSTRAINT `fk_recurring_user`
    FOREIGN KEY (`user_id`)
    REFERENCES `users` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_recurring_category`
    FOREIGN KEY (`category_id`)
    REFERENCES `categories` (`id`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- ===================================================
-- Seed Data for Default Demo User (admin@spendwise.com / Password123!)
-- ===================================================

INSERT INTO `users` (`id`, `name`, `email`, `password_hash`, `currency`) VALUES
(1, 'Demo User', 'admin@spendwise.com', '$2b$10$1Ea.1uwRnPG4eyqvvuClDubFHeaKHD04e6aAdbZrGOoF1xD0jF05y', 'INR')
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);

-- Accounts
INSERT INTO `accounts` (`id`, `user_id`, `name`, `type`, `balance`) VALUES
(1, 1, 'HDFC Salary Account', 'Bank Account', 75000.00),
(2, 1, 'Cash Wallet', 'Cash', 4500.00),
(3, 1, 'Google Pay (UPI)', 'UPI', 12500.00),
(4, 1, 'ICICI Coral Credit Card', 'Credit Card', -5800.00)
ON DUPLICATE KEY UPDATE `balance` = VALUES(`balance`);

-- Expense Categories
INSERT INTO `categories` (`id`, `user_id`, `name`, `type`, `color`) VALUES
(1, 1, 'Food & Dining', 'expense', '#ef4444'),
(2, 1, 'Travel & Transport', 'expense', '#f97316'),
(3, 1, 'Shopping', 'expense', '#8b5cf6'),
(4, 1, 'Bills & Utilities', 'expense', '#06b6d4'),
(5, 1, 'Health & Medical', 'expense', '#10b981'),
(6, 1, 'Other Expense', 'expense', '#64748b'),
-- Income Categories
(7, 1, 'Monthly Salary', 'income', '#10b981'),
(8, 1, 'Freelancing', 'income', '#3b82f6'),
(9, 1, 'Investments & Dividends', 'income', '#8b5cf6'),
(10, 1, 'Other Income', 'income', '#64748b')
ON DUPLICATE KEY UPDATE `color` = VALUES(`color`);

-- Sample Transactions (Income & Expenses)
INSERT INTO `expenses` (`user_id`, `category_id`, `account_id`, `type`, `amount`, `expense_date`, `payment_method`, `description`, `notes`, `tags`) VALUES
(1, 7, 1, 'income', 85000.00, CURDATE() - INTERVAL 15 DAY, 'Net Banking', 'Monthly Corporate Salary', 'Direct deposit from employer', 'salary,income'),
(1, 8, 3, 'income', 18500.00, CURDATE() - INTERVAL 5 DAY, 'UPI', 'Freelance Web Design Project', 'Payment for client landing page', 'freelance,client'),
(1, 1, 3, 'expense', 450.00, CURDATE(), 'UPI', 'Lunch with team', 'Mexican burrito bowl', 'food,work'),
(1, 2, 2, 'expense', 120.00, CURDATE(), 'Cash', 'Metro and auto ride', 'Commute to office', 'commute,transport'),
(1, 4, 1, 'expense', 1499.00, CURDATE() - INTERVAL 2 DAY, 'Net Banking', 'High-speed broadband bill', 'Airtel Fiber monthly bill', 'bills,internet'),
(1, 3, 4, 'expense', 2350.50, CURDATE() - INTERVAL 5 DAY, 'Credit Card', 'Grocery and daily essentials', 'Zepto and supermarket haul', 'groceries'),
(1, 5, 3, 'expense', 600.00, CURDATE() - INTERVAL 7 DAY, 'Debit Card', 'Routine vitamin supplements', 'Pharmacy purchase', 'health,medical'),
(1, 1, 3, 'expense', 280.00, CURDATE() - INTERVAL 10 DAY, 'UPI', 'Evening cafe meeting', 'Coffee and croissant', 'coffee,food');

-- Monthly Budget for Current Month
INSERT INTO `budgets` (`user_id`, `category_id`, `amount`, `month`) VALUES
(1, NULL, 35000.00, DATE_FORMAT(CURDATE(), '%Y-%m')),
(1, 1, 8000.00, DATE_FORMAT(CURDATE(), '%Y-%m')),
(1, 2, 4000.00, DATE_FORMAT(CURDATE(), '%Y-%m')),
(1, 3, 6000.00, DATE_FORMAT(CURDATE(), '%Y-%m')),
(1, 4, 5000.00, DATE_FORMAT(CURDATE(), '%Y-%m'))
ON DUPLICATE KEY UPDATE `amount` = VALUES(`amount`);

-- Savings Goals
INSERT INTO `savings_goals` (`user_id`, `name`, `target_amount`, `current_amount`, `target_date`) VALUES
(1, 'Emergency Fund (6 Months)', 150000.00, 95000.00, CURDATE() + INTERVAL 6 MONTH),
(1, 'MacBook Pro M3 Upgrade', 120000.00, 48000.00, CURDATE() + INTERVAL 4 MONTH)
ON DUPLICATE KEY UPDATE `current_amount` = VALUES(`current_amount`);

-- Recurring Transactions
INSERT INTO `recurring_transactions` (`user_id`, `category_id`, `account_id`, `type`, `amount`, `frequency`, `next_date`, `description`, `status`) VALUES
(1, 4, 1, 'expense', 1499.00, 'monthly', CURDATE() + INTERVAL 28 DAY, 'Broadband Internet', 'active'),
(1, 7, 1, 'income', 85000.00, 'monthly', CURDATE() + INTERVAL 15 DAY, 'Monthly Salary', 'active');
