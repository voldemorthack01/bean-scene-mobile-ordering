const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const mongoose = require('mongoose')
const swaggerUi = require('swagger-ui-express')
const { swaggerSpec } = require('./config/swagger')
const authRoutes = require('./routes/authRoutes')
const categoryRoutes = require('./routes/categoryRoutes')
const menuItemRoutes = require('./routes/menuItemRoutes')
const orderRoutes = require('./routes/orderRoutes')
const staffRoutes = require('./routes/staffRoutes')
const reportRoutes = require('./routes/reportRoutes')
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler')

/**
 * Builds the CORS configuration from CORS_ORIGIN for API and OPTIONS pre-flight requests.
 *
 * @returns {import('cors').CorsOptions} Configured CORS options object.
 */
function buildCorsOptions () {
  const rawOrigin = process.env.CORS_ORIGIN || '*'
  const allowedOrigins = rawOrigin
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)

  return {
    origin: allowedOrigins.includes('*') ? '*' : allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type'],
    optionsSuccessStatus: 204
  }
}

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting'
}

/**
 * Creates and configures the Express application with security, CORS, JSON parsing, and health route.
 *
 * @returns {import('express').Express} Configured Express app instance.
 */
function createApp () {
  const app = express()
  const corsOptions = buildCorsOptions()

  app.use(helmet())
  app.use(cors(corsOptions))
  app.options('*', cors(corsOptions))
  app.use(express.json({ limit: '1mb' }))

  /**
   * @swagger
   * /api/health:
   *   get:
   *     tags:
   *       - Health
   *     summary: Check API and MongoDB connection health
   *     security: []
   *     responses:
   *       200:
   *         description: Service and database status
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 status:
   *                   type: string
   *                   example: ok
   *                 service:
   *                   type: string
   *                   example: bean-scene-api
   *                 database:
   *                   type: string
   *                   enum: [disconnected, connected, connecting, disconnecting, unknown]
   *                   example: connected
   *                 timestamp:
   *                   type: string
   *                   format: date-time
   *                   example: 2026-03-01T12:00:00.000Z
   */
  app.get('/api/health', (req, res) => {
    const dbState = READY_STATE_LABELS[mongoose.connection.readyState] || 'unknown'
    res.status(200).json({
      status: 'ok',
      service: 'bean-scene-api',
      database: dbState,
      timestamp: new Date().toISOString()
    })
  })

  app.use('/api/auth', authRoutes)
  app.use('/api/categories', categoryRoutes)
  app.use('/api/menu-items', menuItemRoutes)
  app.use('/api/orders', orderRoutes)
  app.use('/api/staff', staffRoutes)
  app.use('/api/reports', reportRoutes)

  app.get('/api-docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json')
    res.status(200).send(swaggerSpec)
  })
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customSiteTitle: 'Bean Scene API Docs'
  }))

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}

module.exports = createApp()
