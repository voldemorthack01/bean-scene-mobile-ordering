const jwt = require('jsonwebtoken')
const StaffUser = require('../models/StaffUser')

/**
 * Express middleware that validates a Bearer JWT token and loads the active staff user.
 * Responds with 401 when the token is missing, invalid, expired, or belongs to an inactive user.
 *
 * @param {import('express').Request} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 */
async function authenticateToken (req, res, next) {
  try {
    const authHeader = req.headers.authorization || ''
    const [scheme, token] = authHeader.split(' ')

    if (scheme !== 'Bearer' || !token) {
      res.status(401).json({ message: 'Authentication token is required' })
      return
    }

    const secret = process.env.JWT_SECRET
    if (!secret) {
      const configError = new Error('JWT_SECRET is not configured')
      configError.statusCode = 500
      next(configError)
      return
    }

    let decoded
    try {
      decoded = jwt.verify(token, secret)
    } catch (err) {
      res.status(401).json({ message: 'Invalid or expired authentication token' })
      return
    }

    const staffId = decoded.id || decoded.sub
    const staffUser = await StaffUser.findById(staffId).select('-passwordHash')

    if (!staffUser || !staffUser.isActive) {
      res.status(401).json({ message: 'Staff account is unavailable or inactive' })
      return
    }

    req.user = staffUser
    next()
  } catch (err) {
    next(err)
  }
}

/**
 * Express middleware that restricts route access to users with the Manager role.
 * Responds with 403 Forbidden for authenticated non-Manager staff.
 *
 * @param {import('express').Request} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {void}
 */
function requireManager (req, res, next) {
  if (!req.user) {
    res.status(401).json({ message: 'Authentication is required' })
    return
  }

  if (req.user.role !== 'Manager') {
    res.status(403).json({ message: 'Access denied: Manager role required' })
    return
  }

  next()
}

module.exports = {
  authenticateToken,
  requireManager
}
