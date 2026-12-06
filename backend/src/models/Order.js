const mongoose = require('mongoose')

const ORDER_AREAS = ['Main', 'Outside', 'Balcony']
const ORDER_STATUSES = ['in-progress', 'completed']
const TABLE_NUMBER_REGEX = /^(M|O|B)([1-9]|10)$/

const AREA_BY_PREFIX = {
  M: 'Main',
  O: 'Outside',
  B: 'Balcony'
}

/**
 * Derives the Bean Scene dining area from a validated table number prefix.
 *
 * @param {string} tableNumber - Table code such as M1, O4, or B10.
 * @returns {string|null} Dining area name ('Main', 'Outside', 'Balcony') or null if invalid.
 */
function deriveAreaFromTable (tableNumber) {
  if (typeof tableNumber !== 'string' || tableNumber.length < 2) {
    return null
  }
  const prefix = tableNumber.trim().toUpperCase().charAt(0)
  return AREA_BY_PREFIX[prefix] || null
}

const orderItemSchema = new mongoose.Schema(
  {
    menuItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MenuItem',
      required: [true, 'Menu item ID is required']
    },
    name: {
      type: String,
      required: [true, 'Order item name is required'],
      trim: true
    },
    unitPrice: {
      type: Number,
      required: [true, 'Unit price is required'],
      min: [0, 'Unit price cannot be negative']
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1']
    },
    dietaryNotes: {
      type: String,
      default: '',
      trim: true
    },
    specialRequest: {
      type: String,
      default: '',
      trim: true
    }
  },
  { _id: false }
)

/**
 * Mongoose schema for table orders across Main, Outside, and Balcony areas.
 * Stored in the `orders` collection with a compound status/date sort index.
 */
const orderSchema = new mongoose.Schema(
  {
    tableNumber: {
      type: String,
      required: [true, 'Table number is required'],
      uppercase: true,
      trim: true,
      match: [TABLE_NUMBER_REGEX, 'Table number must be M1-M10, O1-O10, or B1-B10']
    },
    area: {
      type: String,
      enum: ORDER_AREAS,
      required: [true, 'Dining area is required']
    },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: 'Order must contain at least one item'
      }
    },
    notes: {
      type: String,
      default: '',
      trim: true
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'in-progress'
    },
    totalPrice: {
      type: Number,
      required: [true, 'Total price is required'],
      min: [0, 'Total price cannot be negative']
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StaffUser',
      required: [true, 'Staff creator ID is required']
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    collection: 'orders',
    versionKey: false
  }
)

orderSchema.pre('validate', function assignAreaFromTable (next) {
  if (this.tableNumber) {
    const derivedArea = deriveAreaFromTable(this.tableNumber)
    if (derivedArea) {
      this.area = derivedArea
    }
  }
  next()
})

orderSchema.index({ status: 1, createdAt: -1 })

/**
 * Order Mongoose model.
 *
 * @type {import('mongoose').Model}
 */
const Order = mongoose.model('Order', orderSchema)

module.exports = Order
module.exports.ORDER_AREAS = ORDER_AREAS
module.exports.ORDER_STATUSES = ORDER_STATUSES
module.exports.TABLE_NUMBER_REGEX = TABLE_NUMBER_REGEX
module.exports.deriveAreaFromTable = deriveAreaFromTable
