const express = require('express')
const { login, getMe } = require('../controllers/authController')
const { authenticateToken } = require('../middleware/authMiddleware')

const router = express.Router()

/**
 * POST /api/auth/login — Authenticate staff/manager credentials and issue JWT.
 */
router.post('/login', login)

/**
 * GET /api/auth/me — Return the authenticated user's DTO profile.
 */
router.get('/me', authenticateToken, getMe)

module.exports = router
