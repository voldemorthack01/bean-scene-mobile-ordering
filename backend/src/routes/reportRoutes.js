const express = require('express')
const { getOrdersReport } = require('../controllers/reportController')
const { authenticateToken, requireManager } = require('../middleware/authMiddleware')

const router = express.Router()

/**
 * @swagger
 * /api/reports/orders:
 *   get:
 *     tags:
 *       - Reports
 *     summary: Get aggregated order activity KPIs and area/category breakdowns (Manager only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: from
 *         required: false
 *         schema:
 *           type: string
 *           format: date
 *           example: '2026-03-01'
 *         description: Inclusive start date in YYYY-MM-DD format
 *       - in: query
 *         name: to
 *         required: false
 *         schema:
 *           type: string
 *           format: date
 *           example: '2026-03-31'
 *         description: Inclusive end date in YYYY-MM-DD format
 *     responses:
 *       200:
 *         description: Aggregated order activity report
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/OrderReport'
 *       400:
 *         description: Invalid date format or inverted date range
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Missing or invalid JWT
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Manager role required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/orders', authenticateToken, requireManager, getOrdersReport)

module.exports = router
