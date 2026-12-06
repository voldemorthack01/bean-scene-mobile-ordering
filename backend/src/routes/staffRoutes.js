const express = require('express')
const {
  getAllStaff,
  getStaffById,
  createStaff,
  updateStaff,
  deleteStaff
} = require('../controllers/staffController')
const { authenticateToken, requireManager } = require('../middleware/authMiddleware')

const router = express.Router()

router.use(authenticateToken, requireManager)

/**
 * GET /api/staff — List all staff and manager accounts (Manager only).
 */
router.get('/', getAllStaff)

/**
 * GET /api/staff/:id — Get a single staff or manager account by ID (Manager only).
 */
router.get('/:id', getStaffById)

/**
 * POST /api/staff — Create a new staff or manager account (Manager only).
 */
router.post('/', createStaff)

/**
 * PUT /api/staff/:id — Update an existing staff or manager account (Manager only).
 */
router.put('/:id', updateStaff)

/**
 * DELETE /api/staff/:id — Delete a staff account by ID (Manager only).
 */
router.delete('/:id', deleteStaff)

module.exports = router
