const mongoose = require('mongoose')

/**
 * Mongoose schema for Bean Scene menu categories (e.g., Entrées, Mains, Desserts).
 * Stored in the `categories` collection.
 */
const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      unique: true,
      trim: true
    },
    description: {
      type: String,
      default: '',
      trim: true
    },
    displayOrder: {
      type: Number,
      default: 0,
      min: [0, 'Display order cannot be negative']
    }
  },
  {
    collection: 'categories',
    versionKey: false
  }
)

/**
 * Category Mongoose model.
 *
 * @type {import('mongoose').Model}
 */
const Category = mongoose.model('Category', categorySchema)

module.exports = Category
