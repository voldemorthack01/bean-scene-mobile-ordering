const mongoose = require('mongoose')

const SESSION_LOG_TTL_SECONDS = 604800

/**
 * Mongoose schema for staff authentication audit logs with a 7-day TTL index.
 * Stored in the `sessionLogs` collection.
 */
const sessionLogSchema = new mongoose.Schema(
  {
    staffId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StaffUser',
      required: [true, 'Staff ID is required']
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim: true
    },
    action: {
      type: String,
      required: [true, 'Action is required'],
      trim: true
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    collection: 'sessionLogs',
    versionKey: false
  }
)

sessionLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: SESSION_LOG_TTL_SECONDS })

/**
 * SessionLog Mongoose model.
 *
 * @type {import('mongoose').Model}
 */
const SessionLog = mongoose.model('SessionLog', sessionLogSchema)

module.exports = SessionLog
module.exports.SESSION_LOG_TTL_SECONDS = SESSION_LOG_TTL_SECONDS
