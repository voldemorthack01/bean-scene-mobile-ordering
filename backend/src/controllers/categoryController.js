const mongoose = require('mongoose')
const Category = require('../models/Category')
const MenuItem = require('../models/MenuItem')
const { toCategoryDto } = require('../dtos/categoryDto')

/**
 * Retrieves all menu categories ordered by displayOrder and name.
 *
 * @param {import('express').Request} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 */
async function getAllCategories (req, res, next) {
  try {
    const categories = await Category.find().sort({ displayOrder: 1, name: 1 })
    res.status(200).json({
      categories: categories.map(toCategoryDto)
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Retrieves a single category by its MongoDB ObjectId.
 *
 * @param {import('express').Request} req - Express request with category id param.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 */
async function getCategoryById (req, res, next) {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid category ID format' })
      return
    }

    const category = await Category.findById(id)
    if (!category) {
      res.status(404).json({ message: 'Category not found' })
      return
    }

    res.status(200).json({
      category: toCategoryDto(category)
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Creates a new menu category (Manager only).
 *
 * @param {import('express').Request} req - Express request with category payload.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 */
async function createCategory (req, res, next) {
  try {
    const { name, description, displayOrder } = req.body || {}

    if (typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ message: 'Category name is required' })
      return
    }

    const payload = {
      name: name.trim(),
      description: typeof description === 'string' ? description.trim() : ''
    }

    if (displayOrder !== undefined) {
      payload.displayOrder = displayOrder
    }

    const created = await Category.create(payload)
    res.status(201).json({
      category: toCategoryDto(created)
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Updates an existing category by ID (Manager only).
 *
 * @param {import('express').Request} req - Express request with category id param and update body.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 */
async function updateCategory (req, res, next) {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid category ID format' })
      return
    }

    const { name, description, displayOrder } = req.body || {}
    const updates = {}

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        res.status(400).json({ message: 'Category name must be a non-empty string' })
        return
      }
      updates.name = name.trim()
    }

    if (description !== undefined) {
      updates.description = typeof description === 'string' ? description.trim() : ''
    }

    if (displayOrder !== undefined) {
      updates.displayOrder = displayOrder
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({ message: 'No valid fields provided for update' })
      return
    }

    const updated = await Category.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true
    })

    if (!updated) {
      res.status(404).json({ message: 'Category not found' })
      return
    }

    res.status(200).json({
      category: toCategoryDto(updated)
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Deletes a category by ID when no menu items reference it (Manager only).
 *
 * @param {import('express').Request} req - Express request with category id param.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 */
async function deleteCategory (req, res, next) {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid category ID format' })
      return
    }

    const inUse = await MenuItem.exists({ categoryId: id })
    if (inUse) {
      res.status(409).json({
        message: 'Cannot delete category while menu items are assigned to it'
      })
      return
    }

    const deleted = await Category.findByIdAndDelete(id)
    if (!deleted) {
      res.status(404).json({ message: 'Category not found' })
      return
    }

    res.status(200).json({
      message: 'Category deleted successfully',
      id: String(deleted._id)
    })
  } catch (err) {
    next(err)
  }
}

module.exports = {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory
}
