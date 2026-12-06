const express = require('express')
const {
  getAllOrders,
  getOrderById,
  createOrder,
  updateOrder,
  deleteOrder
} = require('../controllers/orderController')
const { authenticateToken, requireManager } = require('../middleware/authMiddleware')

const router = express.Router()

/**
 * GET /api/orders — List orders with optional status and tableNumber filters (authenticated Staff & Manager).
 */
router.get('/', authenticateToken, getAllOrders)

/**
 * GET /api/orders/:id — Get a single order by ID (authenticated Staff & Manager).
 */
router.get('/:id', authenticateToken, getOrderById)

/**
 * POST /api/orders — Create a new table order (authenticated Staff & Manager).
 */
router.post('/', authenticateToken, createOrder)

/**
 * PUT /api/orders/:id — Update order status, notes, or items (authenticated Staff & Manager).
 */
router.put('/:id', authenticateToken, updateOrder)

/**
 * DELETE /api/orders/:id — Delete an order by ID (Manager only).
 */
router.delete('/:id', authenticateToken, requireManager, deleteOrder)

module.exports = router
