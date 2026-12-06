/**
 * Express fallback middleware for unmatched API routes.
 *
 * @param {import('express').Request} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @returns {void}
 */
function notFoundHandler (req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` })
}

/**
 * Central Express error-handling middleware returning clean JSON responses
 * for validation, cast, duplicate key (409), custom status, and server (500) errors.
 *
 * @param {Error} err - Thrown or forwarded error object.
 * @param {import('express').Request} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {void}
 */
function errorHandler (err, req, res, next) {
  if (res.headersSent) {
    next(err)
    return
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    res.status(400).json({ message: 'Invalid JSON payload' })
    return
  }

  if (err.name === 'CastError') {
    res.status(400).json({ message: `Invalid ${err.path || 'resource'} ID format` })
    return
  }

  if (err.name === 'ValidationError' && err.errors) {
    const errors = Object.values(err.errors).map((item) => item.message)
    res.status(400).json({
      message: errors.join('; '),
      errors
    })
    return
  }

  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'Record'
    res.status(409).json({
      message: `${duplicateField} already exists`
    })
    return
  }

  if (err.statusCode && err.statusCode >= 400 && err.statusCode < 500) {
    res.status(err.statusCode).json({ message: err.message })
    return
  }

  console.error('Unhandled API error:', err)
  res.status(500).json({ message: 'Internal server error' })
}

module.exports = {
  notFoundHandler,
  errorHandler
}
