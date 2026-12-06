const path = require('path')
require('dotenv').config({ path: path.resolve(__dirname, '../.env') })

const app = require('./app')
const { connectDB, disconnectDB } = require('./config/db')

const PORT = Number(process.env.PORT) || 5000

/**
 * Starts the HTTP server after establishing the MongoDB Atlas connection and binds shutdown hooks.
 *
 * @returns {Promise<import('http').Server>} Running HTTP server instance.
 */
async function startServer () {
  await connectDB()

  const server = app.listen(PORT, () => {
    console.log(`Bean Scene API listening on port ${PORT}`)
  })

  /**
   * Gracefully closes the HTTP server and MongoDB connection on termination signals.
   *
   * @param {string} signal - OS signal received.
   * @returns {Promise<void>}
   */
  async function shutdown (signal) {
    console.log(`${signal} received: closing server and database connection`)
    server.close(async () => {
      try {
        await disconnectDB()
        process.exit(0)
      } catch (err) {
        console.error('Error during shutdown:', err.message)
        process.exit(1)
      }
    })
  }

  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))

  return server
}

startServer().catch((err) => {
  console.error('Failed to start server:', err.message)
  process.exit(1)
})
