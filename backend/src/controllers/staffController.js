const bcrypt = require('bcryptjs')
const mongoose = require('mongoose')
const StaffUser = require('../models/StaffUser')
const { STAFF_ROLES } = require('../models/StaffUser')
const { toStaffDto } = require('../dtos/staffDto')
const { validatePassword } = require('../utils/passwordValidator')

const BCRYPT_SALT_ROUNDS = 10

/**
 * Lists all staff and manager accounts without password hashes (Manager only).
 *
 * @param {import('express').Request} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 */
async function getAllStaff (req, res, next) {
  try {
    const staffUsers = await StaffUser.find()
      .select('-passwordHash')
      .sort({ createdAt: -1 })

    res.status(200).json({
      staff: staffUsers.map(toStaffDto)
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Retrieves a single staff or manager account by ObjectId without password hash (Manager only).
 *
 * @param {import('express').Request} req - Express request with staff id param.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 */
async function getStaffById (req, res, next) {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid staff ID format' })
      return
    }

    const staffUser = await StaffUser.findById(id).select('-passwordHash')
    if (!staffUser) {
      res.status(404).json({ message: 'Staff account not found' })
      return
    }

    res.status(200).json({
      staffMember: toStaffDto(staffUser)
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Creates a new staff or manager account after validating password policy and email uniqueness (Manager only).
 *
 * @param {import('express').Request} req - Express request with staff account payload.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 */
async function createStaff (req, res, next) {
  try {
    const { firstName, lastName, email, password, role, isActive } = req.body || {}

    if (typeof firstName !== 'string' || !firstName.trim()) {
      res.status(400).json({ message: 'First name is required' })
      return
    }

    if (typeof lastName !== 'string' || !lastName.trim()) {
      res.status(400).json({ message: 'Last name is required' })
      return
    }

    if (typeof email !== 'string' || !email.trim()) {
      res.status(400).json({ message: 'Email is required' })
      return
    }

    const passwordCheck = validatePassword(password)
    if (!passwordCheck.isValid) {
      res.status(400).json({
        message: passwordCheck.message,
        errors: passwordCheck.errors
      })
      return
    }

    if (role !== undefined && (typeof role !== 'string' || !STAFF_ROLES.includes(role))) {
      res.status(400).json({ message: 'Role must be "Staff" or "Manager"' })
      return
    }

    if (isActive !== undefined && typeof isActive !== 'boolean') {
      res.status(400).json({ message: 'isActive must be a boolean' })
      return
    }

    const normalizedEmail = email.trim().toLowerCase()
    const existing = await StaffUser.exists({ email: normalizedEmail })
    if (existing) {
      res.status(409).json({ message: 'Email already exists' })
      return
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS)

    const created = await StaffUser.create({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: normalizedEmail,
      passwordHash,
      role: role || 'Staff',
      isActive: isActive !== undefined ? isActive : true
    })

    res.status(201).json({
      staffMember: toStaffDto(created)
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Updates an existing staff or manager account, hashing a new password if supplied (Manager only).
 *
 * @param {import('express').Request} req - Express request with staff id param and update body.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 */
async function updateStaff (req, res, next) {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid staff ID format' })
      return
    }

    const { firstName, lastName, email, role, isActive, password } = req.body || {}
    const updates = {}

    if (firstName !== undefined) {
      if (typeof firstName !== 'string' || !firstName.trim()) {
        res.status(400).json({ message: 'First name must be a non-empty string' })
        return
      }
      updates.firstName = firstName.trim()
    }

    if (lastName !== undefined) {
      if (typeof lastName !== 'string' || !lastName.trim()) {
        res.status(400).json({ message: 'Last name must be a non-empty string' })
        return
      }
      updates.lastName = lastName.trim()
    }

    if (email !== undefined) {
      if (typeof email !== 'string' || !email.trim()) {
        res.status(400).json({ message: 'Email must be a non-empty string' })
        return
      }
      const normalizedEmail = email.trim().toLowerCase()
      const duplicate = await StaffUser.exists({ email: normalizedEmail, _id: { $ne: id } })
      if (duplicate) {
        res.status(409).json({ message: 'Email already exists' })
        return
      }
      updates.email = normalizedEmail
    }

    if (role !== undefined) {
      if (typeof role !== 'string' || !STAFF_ROLES.includes(role)) {
        res.status(400).json({ message: 'Role must be "Staff" or "Manager"' })
        return
      }
      updates.role = role
    }

    if (isActive !== undefined) {
      if (typeof isActive !== 'boolean') {
        res.status(400).json({ message: 'isActive must be a boolean' })
        return
      }
      updates.isActive = isActive
    }

    if (password !== undefined) {
      const passwordCheck = validatePassword(password)
      if (!passwordCheck.isValid) {
        res.status(400).json({
          message: passwordCheck.message,
          errors: passwordCheck.errors
        })
        return
      }
      updates.passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS)
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({ message: 'No valid fields provided for update' })
      return
    }

    const updated = await StaffUser.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true
    }).select('-passwordHash')

    if (!updated) {
      res.status(404).json({ message: 'Staff account not found' })
      return
    }

    res.status(200).json({
      staffMember: toStaffDto(updated)
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Deletes a staff account by ID while preventing managers from deleting themselves (Manager only).
 *
 * @param {import('express').Request} req - Express request with staff id param and authenticated req.user.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 */
async function deleteStaff (req, res, next) {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid staff ID format' })
      return
    }

    if (String(req.user._id || req.user.id) === String(id)) {
      res.status(400).json({ message: 'Cannot delete your own currently logged-in account' })
      return
    }

    const deleted = await StaffUser.findByIdAndDelete(id)
    if (!deleted) {
      res.status(404).json({ message: 'Staff account not found' })
      return
    }

    res.status(200).json({
      message: 'Staff account deleted successfully',
      id: String(deleted._id)
    })
  } catch (err) {
    next(err)
  }
}

module.exports = {
  getAllStaff,
  getStaffById,
  createStaff,
  updateStaff,
  deleteStaff
}
