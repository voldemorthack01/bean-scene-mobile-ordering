const mongoose = require('mongoose')

const DIETARY_FLAGS = [
  'Gluten Free',
  'Vegetarian',
  'Vegan',
  'Dairy Free',
  'Nut Allergen'
]

const SPICE_LEVELS = ['None', 'Mild', 'Medium', 'Hot']

/**
 * Mongoose schema for Bean Scene menu items.
 * Uses Decimal128 for exact currency storage and embeds kitchen metadata.
 */
const menuItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Menu item name is required'],
      trim: true
    },
    description: {
      type: String,
      required: [true, 'Menu item description is required'],
      trim: true
    },
    price: {
      type: mongoose.Schema.Types.Decimal128,
      required: [true, 'Price is required'],
      validate: {
        validator: (value) => value !== null && Number(value.toString()) >= 0,
        message: 'Price must be zero or greater'
      }
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category reference is required']
    },
    photoUrl: {
      type: String,
      default: '',
      trim: true
    },
    dietaryFlags: {
      type: [
        {
          type: String,
          enum: DIETARY_FLAGS
        }
      ],
      default: []
    },
    isAvailable: {
      type: Boolean,
      default: true
    },
    metadata: {
      prepTimeMins: {
        type: Number,
        default: 10,
        min: [0, 'Prep time cannot be negative']
      },
      spiceLevel: {
        type: String,
        enum: SPICE_LEVELS,
        default: 'None'
      }
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    collection: 'menuItems',
    versionKey: false
  }
)

menuItemSchema.index({ categoryId: 1, name: 1 })

/**
 * MenuItem Mongoose model.
 *
 * @type {import('mongoose').Model}
 */
const MenuItem = mongoose.model('MenuItem', menuItemSchema)

module.exports = MenuItem
module.exports.DIETARY_FLAGS = DIETARY_FLAGS
module.exports.SPICE_LEVELS = SPICE_LEVELS
