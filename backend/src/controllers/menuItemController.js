const mongoose = require('mongoose')
const Category = require('../models/Category')
const MenuItem = require('../models/MenuItem')
const { toMenuItemDto } = require('../dtos/menuItemDto')

/**
 * Escapes special regular-expression characters in user query text.
 *
 * @param {string} value - Raw query text.
 * @returns {string} Escaped string safe for RegExp construction.
 */
function escapeRegex (value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Validates and converts a numeric/string price into a Mongoose Decimal128 value.
 *
 * @param {number|string} value - Raw price input.
 * @returns {import('mongoose').Types.Decimal128|null} Decimal128 value or null when invalid.
 */
function parseDecimalPrice (value) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') {
    return null
  }
  const numericPrice = Number(value)
  if (!Number.isFinite(numericPrice) || numericPrice < 0) {
    return null
  }
  return mongoose.Types.Decimal128.fromString(numericPrice.toFixed(2))
}

/**
 * Lists menu items with optional filtering by category (ID or name), search text, and availability.
 *
 * @param {import('express').Request} req - Express request with optional query filters.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 */
async function getAllMenuItems (req, res, next) {
  try {
    const { category, search, available } = req.query
    const filter = {}

    if (typeof category === 'string' && category.trim()) {
      const trimmedCategory = category.trim()
      if (mongoose.Types.ObjectId.isValid(trimmedCategory)) {
        filter.categoryId = trimmedCategory
      } else {
        const matchedCategory = await Category.findOne({
          name: new RegExp(`^${escapeRegex(trimmedCategory)}$`, 'i')
        })
        if (!matchedCategory) {
          res.status(200).json({ menuItems: [] })
          return
        }
        filter.categoryId = matchedCategory._id
      }
    }

    if (available !== undefined && available !== '') {
      if (available === 'true') {
        filter.isAvailable = true
      } else if (available === 'false') {
        filter.isAvailable = false
      } else {
        res.status(400).json({ message: 'Query parameter "available" must be "true" or "false"' })
        return
      }
    }

    if (typeof search === 'string' && search.trim()) {
      const searchRegex = new RegExp(escapeRegex(search.trim()), 'i')
      filter.$or = [{ name: searchRegex }, { description: searchRegex }]
    }

    const items = await MenuItem.find(filter)
      .populate('categoryId', 'name')
      .sort({ name: 1 })
      .lean()

    res.status(200).json({
      menuItems: items.map(toMenuItemDto)
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Retrieves a single menu item by its MongoDB ObjectId.
 *
 * @param {import('express').Request} req - Express request with menu item id param.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 */
async function getMenuItemById (req, res, next) {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid menu item ID format' })
      return
    }

    const item = await MenuItem.findById(id)
      .populate('categoryId', 'name')
      .lean()
    if (!item) {
      res.status(404).json({ message: 'Menu item not found' })
      return
    }

    res.status(200).json({
      menuItem: toMenuItemDto(item)
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Creates a new menu item (Manager only).
 *
 * @param {import('express').Request} req - Express request with menu item payload.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 */
async function createMenuItem (req, res, next) {
  try {
    const {
      name,
      description,
      price,
      categoryId,
      photoUrl,
      dietaryFlags,
      isAvailable,
      metadata
    } = req.body || {}

    if (typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ message: 'Menu item name is required' })
      return
    }

    if (typeof description !== 'string' || !description.trim()) {
      res.status(400).json({ message: 'Menu item description is required' })
      return
    }

    const decimalPrice = parseDecimalPrice(price)
    if (!decimalPrice) {
      res.status(400).json({ message: 'Price must be a valid number zero or greater' })
      return
    }

    if (!categoryId || !mongoose.Types.ObjectId.isValid(categoryId)) {
      res.status(400).json({ message: 'Valid categoryId is required' })
      return
    }

    const categoryExists = await Category.exists({ _id: categoryId })
    if (!categoryExists) {
      res.status(404).json({ message: 'Referenced category not found' })
      return
    }

    const payload = {
      name: name.trim(),
      description: description.trim(),
      price: decimalPrice,
      categoryId,
      photoUrl: typeof photoUrl === 'string' ? photoUrl.trim() : ''
    }

    if (dietaryFlags !== undefined) {
      payload.dietaryFlags = dietaryFlags
    }

    if (isAvailable !== undefined) {
      payload.isAvailable = isAvailable
    }

    if (metadata !== undefined) {
      if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
        res.status(400).json({ message: 'Metadata must be an object' })
        return
      }
      payload.metadata = {}
      if (metadata.prepTimeMins !== undefined) {
        payload.metadata.prepTimeMins = metadata.prepTimeMins
      }
      if (metadata.spiceLevel !== undefined) {
        payload.metadata.spiceLevel = metadata.spiceLevel
      }
    }

    const created = await MenuItem.create(payload)
    await created.populate('categoryId', 'name')

    res.status(201).json({
      menuItem: toMenuItemDto(created)
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Updates an existing menu item by ID (Manager only).
 *
 * @param {import('express').Request} req - Express request with menu item id param and update body.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 */
async function updateMenuItem (req, res, next) {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid menu item ID format' })
      return
    }

    const {
      name,
      description,
      price,
      categoryId,
      photoUrl,
      dietaryFlags,
      isAvailable,
      metadata
    } = req.body || {}

    const updates = {}

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        res.status(400).json({ message: 'Menu item name must be a non-empty string' })
        return
      }
      updates.name = name.trim()
    }

    if (description !== undefined) {
      if (typeof description !== 'string' || !description.trim()) {
        res.status(400).json({ message: 'Menu item description must be a non-empty string' })
        return
      }
      updates.description = description.trim()
    }

    if (price !== undefined) {
      const decimalPrice = parseDecimalPrice(price)
      if (!decimalPrice) {
        res.status(400).json({ message: 'Price must be a valid number zero or greater' })
        return
      }
      updates.price = decimalPrice
    }

    if (categoryId !== undefined) {
      if (!mongoose.Types.ObjectId.isValid(categoryId)) {
        res.status(400).json({ message: 'Invalid categoryId format' })
        return
      }
      const categoryExists = await Category.exists({ _id: categoryId })
      if (!categoryExists) {
        res.status(404).json({ message: 'Referenced category not found' })
        return
      }
      updates.categoryId = categoryId
    }

    if (photoUrl !== undefined) {
      updates.photoUrl = typeof photoUrl === 'string' ? photoUrl.trim() : ''
    }

    if (dietaryFlags !== undefined) {
      updates.dietaryFlags = dietaryFlags
    }

    if (isAvailable !== undefined) {
      updates.isAvailable = isAvailable
    }

    if (metadata !== undefined) {
      if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
        res.status(400).json({ message: 'Metadata must be an object' })
        return
      }
      if (metadata.prepTimeMins !== undefined) {
        updates['metadata.prepTimeMins'] = metadata.prepTimeMins
      }
      if (metadata.spiceLevel !== undefined) {
        updates['metadata.spiceLevel'] = metadata.spiceLevel
      }
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({ message: 'No valid fields provided for update' })
      return
    }

    const updated = await MenuItem.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true
    }).populate('categoryId', 'name')

    if (!updated) {
      res.status(404).json({ message: 'Menu item not found' })
      return
    }

    res.status(200).json({
      menuItem: toMenuItemDto(updated)
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Deletes a menu item by ID (Manager only).
 *
 * @param {import('express').Request} req - Express request with menu item id param.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 */
async function deleteMenuItem (req, res, next) {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid menu item ID format' })
      return
    }

    const deleted = await MenuItem.findByIdAndDelete(id)
    if (!deleted) {
      res.status(404).json({ message: 'Menu item not found' })
      return
    }

    res.status(200).json({
      message: 'Menu item deleted successfully',
      id: String(deleted._id)
    })
  } catch (err) {
    next(err)
  }
}

module.exports = {
  getAllMenuItems,
  getMenuItemById,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem
}
