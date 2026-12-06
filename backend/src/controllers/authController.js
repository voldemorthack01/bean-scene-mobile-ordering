const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const StaffUser = require('../models/StaffUser')
const SessionLog = require('../models/SessionLog')
const { toStaffDto } = require('../dtos/staffDto')

/**
 * Authenticates a Bean Scene staff or manager account, issues a signed JWT,
 * and records a SessionLog entry for TTL audit tracking.
 *
 * @param {import('express').Request} req - Express request with email and password body.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 */
async function login (req, res, next) {
  try {
    const { email, password } = req.body || {}

    if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
      res.status(400).json({ message: 'Email and password are required' })
      return
    }

    const normalizedEmail = email.trim().toLowerCase()
    const staffUser = await StaffUser.findOne({ email: normalizedEmail })

    if (!staffUser) {
      res.status(401).json({ message: 'Invalid email or password' })
      return
    }

    if (!staffUser.isActive) {
      res.status(403).json({ message: 'Staff account is inactive. Please contact a manager.' })
      return
    }

    const isPasswordValid = await bcrypt.compare(password, staffUser.passwordHash)
    if (!isPasswordValid) {
      res.status(401).json({ message: 'Invalid email or password' })
      return
    }

    const secret = process.env.JWT_SECRET
    if (!secret) {
      const configError = new Error('JWT_SECRET is not configured')
      configError.statusCode = 500
      next(configError)
      return
    }

    const token = jwt.sign(
      {
        id: String(staffUser._id),
        role: staffUser.role,
        email: staffUser.email
      },
      secret,
      { expiresIn: process.env.JWT_EXPIRES_IN || '12h' }
    )

    await SessionLog.create({
      staffId: staffUser._id,
      email: staffUser.email,
      action: 'LOGIN'
    })

    res.status(200).json({
      token,
      user: toStaffDto(staffUser)
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Returns the currently authenticated staff or manager profile DTO.
 *
 * @param {import('express').Request} req - Express request populated by authenticateToken.
 * @param {import('express').Response} res - Express response object.
 * @returns {void}
 */
function getMe (req, res) {
  res.status(200).json({
    user: toStaffDto(req.user)
  })
}

module.exports = {
  login,
  getMe
}
