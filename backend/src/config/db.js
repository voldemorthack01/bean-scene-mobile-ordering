const mongoose = require('mongoose')

const DB_OPTIONS = {
  // Majority read/write concerns ensure committed order and staff data are durable across Atlas replica set nodes
  readConcern: { level: 'majority' },
  writeConcern: { w: 'majority', j: true, wtimeoutMS: 5000 },
  serverSelectionTimeoutMS: 5000
}

/**
 * Connects Mongoose to MongoDB Atlas using MONGODB_URI with majority read/write concerns.
 *
 * @param {string} [uri=process.env.MONGODB_URI] - MongoDB Atlas connection string.
 * @returns {Promise<typeof mongoose>} Active Mongoose instance.
 * @throws {Error} When MONGODB_URI is missing or the connection fails.
 */
async function connectDB (uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is required')
  }

  await mongoose.connect(uri, DB_OPTIONS)
  console.log(`MongoDB connected: ${mongoose.connection.host}`)
  return mongoose
}

/**
 * Cleanly closes the active Mongoose connection (used for SIGINT/SIGTERM and scripts).
 *
 * @returns {Promise<void>} Resolves once the connection is closed.
 */
async function disconnectDB () {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close()
    console.log('MongoDB connection closed')
  }
}

module.exports = {
  connectDB,
  disconnectDB
}
