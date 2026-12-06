const express = require('express')
const { getOrdersReport } = require('../controllers/reportController')
const { authenticateToken, requireManager } = require('../middleware/authMiddleware')

const router = express.Router()

/**
 * GET /api/reports/orders — Aggregated order activity report (Manager only).
 */
router.get('/orders', authenticateToken, requireManager, getOrdersReport)

module.exports = router
