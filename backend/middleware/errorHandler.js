/**
 * 404 Not Found Handler
 */
function notFoundHandler(req, res, next) {
  res.status(404).json({
    success: false,
    message: `Resource not found: ${req.method} ${req.originalUrl}`
  });
}

/**
 * Global Centralized Error Handling Middleware
 */
function errorHandler(err, req, res, next) {
  console.error('[Error]:', err);

  const statusCode = err.statusCode || (res.statusCode !== 200 ? res.statusCode : 500);

  // Handle specific MySQL errors
  if (err.code === 'ER_ROW_IS_REFERENCED_2' || err.code === 'ER_ROW_IS_REFERENCED') {
    return res.status(400).json({
      success: false,
      message: 'Cannot delete or update this record because it is referenced by existing expenses.'
    });
  }

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      success: false,
      message: 'A record with this identifier already exists.'
    });
  }

  const isProduction = process.env.NODE_ENV === 'production';
  const message = (isProduction && statusCode >= 500)
    ? 'Internal Server Error'
    : (err.message || 'Internal Server Error');

  res.status(statusCode).json({
    success: false,
    message,
    errors: err.errors || null,
    stack: !isProduction ? err.stack : undefined
  });
}

module.exports = {
  notFoundHandler,
  errorHandler
};
