const mongoose = require('mongoose')
const MenuItem = require('../models/MenuItem')
const Order = require('../models/Order')
const {
  ORDER_STATUSES,
  TABLE_NUMBER_REGEX,
  deriveAreaFromTable
} = require('../models/Order')
const { toOrderDto } = require('../dtos/orderDto')

/**
 * Creates a client-error object with an HTTP 4xx status code for controller validation.
 *
 * @param {string} message - Human-readable error message.
 * @param {number} [statusCode=400] - HTTP status code.
 * @returns {Error} Error instance tagged with statusCode.
 */
function createHttpError (message, statusCode = 400) {
  const err = new Error(message)
  err.statusCode = statusCode
  return err
}

/**
 * Validates requested order items against MongoDB MenuItem records, snapshots official
 * names and unit prices, rejects missing or unavailable items, and computes totalPrice.
 *
 * @param {Array<Object>} rawItems - Raw item payloads from request body.
 * @returns {Promise<{ items: Array<Object>, totalPrice: number }>} Validated items and computed total.
 */
async function buildValidatedOrderItems (rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw createHttpError('Order must contain at least one item')
  }

  const normalizedRequests = rawItems.map((item) => {
    if (!item || typeof item !== 'object') {
      throw createHttpError('Each order item must be an object')
    }

    const { menuItemId, quantity, dietaryNotes, specialRequest } = item
    if (!menuItemId || !mongoose.Types.ObjectId.isValid(menuItemId)) {
      throw createHttpError('Valid menuItemId is required for each order item')
    }

    const parsedQty = Number(quantity)
    if (!Number.isInteger(parsedQty) || parsedQty < 1) {
      throw createHttpError('Each order item quantity must be a whole number of at least 1')
    }

    return {
      menuItemId: String(menuItemId),
      quantity: parsedQty,
      dietaryNotes: typeof dietaryNotes === 'string' ? dietaryNotes.trim() : '',
      specialRequest: typeof specialRequest === 'string' ? specialRequest.trim() : ''
    }
  })

  const uniqueIds = [...new Set(normalizedRequests.map((entry) => entry.menuItemId))]
  const menuDocs = await MenuItem.find({ _id: { $in: uniqueIds } })
  const menuMap = new Map(menuDocs.map((doc) => [String(doc._id), doc]))

  let total = 0
  const validatedItems = normalizedRequests.map((entry) => {
    const menuDoc = menuMap.get(entry.menuItemId)
    if (!menuDoc) {
      throw createHttpError(`Menu item not found: ${entry.menuItemId}`)
    }
    if (!menuDoc.isAvailable) {
      throw createHttpError(`Menu item "${menuDoc.name}" is currently unavailable`)
    }

    const unitPrice = Number(menuDoc.price.toString())
    total += unitPrice * entry.quantity

    return {
      menuItemId: menuDoc._id,
      name: menuDoc.name,
      unitPrice,
      quantity: entry.quantity,
      dietaryNotes: entry.dietaryNotes,
      specialRequest: entry.specialRequest
    }
  })

  return {
    items: validatedItems,
    totalPrice: Number(total.toFixed(2))
  }
}

/**
 * Lists orders with optional status and tableNumber filters, sorted newest-first
 * to leverage the compound { status: 1, createdAt: -1 } index.
 *
 * @param {import('express').Request} req - Express request with optional query filters.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 */
async function getAllOrders (req, res, next) {
  try {
    const { status, tableNumber } = req.query
    const filter = {}

    if (typeof status === 'string' && status.trim()) {
      const normalizedStatus = status.trim()
      if (!ORDER_STATUSES.includes(normalizedStatus)) {
        res.status(400).json({ message: 'Query parameter "status" must be "in-progress" or "completed"' })
        return
      }
      filter.status = normalizedStatus
    }

    if (typeof tableNumber === 'string' && tableNumber.trim()) {
      const normalizedTable = tableNumber.trim().toUpperCase()
      if (!TABLE_NUMBER_REGEX.test(normalizedTable)) {
        res.status(400).json({ message: 'Query parameter "tableNumber" must be M1-M10, O1-O10, or B1-B10' })
        return
      }
      filter.tableNumber = normalizedTable
    }

    const orders = await Order.find(filter)
      .populate('createdBy', 'firstName lastName')
      .sort({ createdAt: -1 })
      .lean()

    res.status(200).json({
      orders: orders.map(toOrderDto)
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Retrieves a single order by its MongoDB ObjectId.
 *
 * @param {import('express').Request} req - Express request with order id param.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 */
async function getOrderById (req, res, next) {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid order ID format' })
      return
    }

    const order = await Order.findById(id)
      .populate('createdBy', 'firstName lastName')
      .lean()
    if (!order) {
      res.status(404).json({ message: 'Order not found' })
      return
    }

    res.status(200).json({
      order: toOrderDto(order)
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Creates a new table order, deriving dining area from tableNumber and snapshotting
 * official menu item names and prices from MongoDB.
 *
 * @param {import('express').Request} req - Express request with order payload and authenticated req.user.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 */
async function createOrder (req, res, next) {
  try {
    const { tableNumber, items, notes } = req.body || {}

    if (typeof tableNumber !== 'string' || !tableNumber.trim()) {
      res.status(400).json({ message: 'Table number is required' })
      return
    }

    const normalizedTable = tableNumber.trim().toUpperCase()
    if (!TABLE_NUMBER_REGEX.test(normalizedTable)) {
      res.status(400).json({ message: 'Table number must be M1-M10, O1-O10, or B1-B10' })
      return
    }

    const area = deriveAreaFromTable(normalizedTable)
    const { items: validatedItems, totalPrice } = await buildValidatedOrderItems(items)

    const created = await Order.create({
      tableNumber: normalizedTable,
      area,
      items: validatedItems,
      notes: typeof notes === 'string' ? notes.trim() : '',
      status: 'in-progress',
      totalPrice,
      createdBy: req.user._id || req.user.id
    })

    await created.populate('createdBy', 'firstName lastName')

    res.status(201).json({
      order: toOrderDto(created)
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Updates an existing order's status, notes, or items (recalculating totalPrice when items change).
 *
 * @param {import('express').Request} req - Express request with order id param and update body.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 */
async function updateOrder (req, res, next) {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid order ID format' })
      return
    }

    const { status, notes, items } = req.body || {}
    const updates = {}

    if (status !== undefined) {
      if (typeof status !== 'string' || !ORDER_STATUSES.includes(status)) {
        res.status(400).json({ message: 'Order status must be "in-progress" or "completed"' })
        return
      }
      updates.status = status
    }

    if (notes !== undefined) {
      if (typeof notes !== 'string') {
        res.status(400).json({ message: 'Order notes must be a string' })
        return
      }
      updates.notes = notes.trim()
    }

    if (items !== undefined) {
      const { items: validatedItems, totalPrice } = await buildValidatedOrderItems(items)
      updates.items = validatedItems
      updates.totalPrice = totalPrice
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({ message: 'No valid fields provided for update' })
      return
    }

    const updated = await Order.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true
    }).populate('createdBy', 'firstName lastName')

    if (!updated) {
      res.status(404).json({ message: 'Order not found' })
      return
    }

    res.status(200).json({
      order: toOrderDto(updated)
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Deletes an order by ID (Manager only).
 *
 * @param {import('express').Request} req - Express request with order id param.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 */
async function deleteOrder (req, res, next) {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid order ID format' })
      return
    }

    const deleted = await Order.findByIdAndDelete(id)
    if (!deleted) {
      res.status(404).json({ message: 'Order not found' })
      return
    }

    res.status(200).json({
      message: 'Order deleted successfully',
      id: String(deleted._id)
    })
  } catch (err) {
    next(err)
  }
}

module.exports = {
  getAllOrders,
  getOrderById,
  createOrder,
  updateOrder,
  deleteOrder
}
