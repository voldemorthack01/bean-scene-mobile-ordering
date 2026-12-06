const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const mongoose = require('mongoose')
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
   * Public health check endpoint returning service and database connection status.
   *
   * @param {import('express').Request} req - Express request object.
   * @param {import('express').Response} res - Express response object.
   * @returns {void}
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

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}

module.exports = createApp()
