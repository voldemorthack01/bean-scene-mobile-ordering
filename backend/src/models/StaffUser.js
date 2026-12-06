const mongoose = require('mongoose')

const STAFF_ROLES = ['Staff', 'Manager']

/**
 * Mongoose schema for internal Bean Scene staff and manager accounts.
 * Stored in the `staffUsers` collection.
 */
const staffUserSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address']
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required']
    },
    role: {
      type: String,
      enum: STAFF_ROLES,
      default: 'Staff',
      required: true
    },
    isActive: {
      type: Boolean,
      default: true
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    collection: 'staffUsers',
    versionKey: false
  }
)

/**
 * StaffUser Mongoose model.
 *
 * @type {import('mongoose').Model}
 */
const StaffUser = mongoose.model('StaffUser', staffUserSchema)

module.exports = StaffUser
module.exports.STAFF_ROLES = STAFF_ROLES
