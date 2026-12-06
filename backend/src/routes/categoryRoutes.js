const express = require('express')
const {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory
} = require('../controllers/categoryController')
const { authenticateToken, requireManager } = require('../middleware/authMiddleware')

const router = express.Router()

/**
 * GET /api/categories — List all menu categories (authenticated Staff & Manager).
 */
router.get('/', authenticateToken, getAllCategories)

/**
 * GET /api/categories/:id — Get a single category by ID (authenticated Staff & Manager).
 */
router.get('/:id', authenticateToken, getCategoryById)

/**
 * POST /api/categories — Create a new category (Manager only).
 */
router.post('/', authenticateToken, requireManager, createCategory)

/**
 * PUT /api/categories/:id — Update an existing category (Manager only).
 */
router.put('/:id', authenticateToken, requireManager, updateCategory)

/**
 * DELETE /api/categories/:id — Delete a category (Manager only).
 */
router.delete('/:id', authenticateToken, requireManager, deleteCategory)

module.exports = router
