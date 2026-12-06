const express = require('express')
const {
  getAllMenuItems,
  getMenuItemById,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem
} = require('../controllers/menuItemController')
const { authenticateToken, requireManager } = require('../middleware/authMiddleware')

const router = express.Router()

/**
 * GET /api/menu-items — List and filter menu items (authenticated Staff & Manager).
 */
router.get('/', authenticateToken, getAllMenuItems)

/**
 * GET /api/menu-items/:id — Get a single menu item by ID (authenticated Staff & Manager).
 */
router.get('/:id', authenticateToken, getMenuItemById)

/**
 * POST /api/menu-items — Create a new menu item (Manager only).
 */
router.post('/', authenticateToken, requireManager, createMenuItem)

/**
 * PUT /api/menu-items/:id — Update an existing menu item (Manager only).
 */
router.put('/:id', authenticateToken, requireManager, updateMenuItem)

/**
 * DELETE /api/menu-items/:id — Delete a menu item (Manager only).
 */
router.delete('/:id', authenticateToken, requireManager, deleteMenuItem)

module.exports = router
