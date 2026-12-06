const Order = require('../models/Order')

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/

/**
 * Parses a YYYY-MM-DD query string into an inclusive UTC start-of-day or end-of-day Date.
 *
 * @param {string} rawDate - Date string in YYYY-MM-DD format.
 * @param {boolean} isEndOfDay - When true, sets time to 23:59:59.999Z instead of 00:00:00.000Z.
 * @returns {Date|null} Parsed Date instance or null when invalid.
 */
function parseDateBoundary (rawDate, isEndOfDay) {
  if (typeof rawDate !== 'string') {
    return null
  }

  const trimmed = rawDate.trim()
  if (!DATE_ONLY_REGEX.test(trimmed)) {
    return null
  }

  const suffix = isEndOfDay ? 'T23:59:59.999Z' : 'T00:00:00.000Z'
  const parsed = new Date(`${trimmed}${suffix}`)
  if (Number.isNaN(parsed.getTime()) || !parsed.toISOString().startsWith(trimmed)) {
    return null
  }

  return parsed
}

/**
 * Generates aggregated order KPIs, dining-area breakdown, and category breakdown
 * using MongoDB aggregation pipelines with optional YYYY-MM-DD date filters (Manager only).
 *
 * @param {import('express').Request} req - Express request with optional from and to query params.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 */
async function getOrdersReport (req, res, next) {
  try {
    const { from, to } = req.query
    const createdAtFilter = {}

    if (typeof from === 'string' && from.trim()) {
      const fromDate = parseDateBoundary(from, false)
      if (!fromDate) {
        res.status(400).json({ message: 'Query parameter "from" must be a valid YYYY-MM-DD date' })
        return
      }
      createdAtFilter.$gte = fromDate
    }

    if (typeof to === 'string' && to.trim()) {
      const toDate = parseDateBoundary(to, true)
      if (!toDate) {
        res.status(400).json({ message: 'Query parameter "to" must be a valid YYYY-MM-DD date' })
        return
      }
      createdAtFilter.$lte = toDate
    }

    if (createdAtFilter.$gte && createdAtFilter.$lte && createdAtFilter.$gte > createdAtFilter.$lte) {
      res.status(400).json({ message: 'Query parameter "from" cannot be later than "to"' })
      return
    }

    const pipeline = []
    if (Object.keys(createdAtFilter).length > 0) {
      pipeline.push({ $match: { createdAt: createdAtFilter } })
    }

    pipeline.push({
      $facet: {
        summary: [
          {
            $group: {
              _id: null,
              totalOrders: { $sum: 1 },
              inProgressCount: {
                $sum: { $cond: [{ $eq: ['$status', 'in-progress'] }, 1, 0] }
              },
              completedCount: {
                $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
              },
              totalRevenue: { $sum: '$totalPrice' }
            }
          },
          {
            $project: {
              _id: 0,
              totalOrders: 1,
              inProgressCount: 1,
              completedCount: 1,
              totalRevenue: { $round: ['$totalRevenue', 2] }
            }
          }
        ],
        byArea: [
          {
            $group: {
              _id: '$area',
              orderCount: { $sum: 1 },
              revenue: { $sum: '$totalPrice' }
            }
          },
          {
            $project: {
              _id: 0,
              area: '$_id',
              orderCount: 1,
              revenue: { $round: ['$revenue', 2] }
            }
          },
          { $sort: { revenue: -1, area: 1 } }
        ],
        byCategory: [
          { $unwind: '$items' },
          {
            $lookup: {
              from: 'menuItems',
              localField: 'items.menuItemId',
              foreignField: '_id',
              as: 'menuItem'
            }
          },
          {
            $unwind: {
              path: '$menuItem',
              preserveNullAndEmptyArrays: true
            }
          },
          {
            $lookup: {
              from: 'categories',
              localField: 'menuItem.categoryId',
              foreignField: '_id',
              as: 'category'
            }
          },
          {
            $unwind: {
              path: '$category',
              preserveNullAndEmptyArrays: true
            }
          },
          {
            $group: {
              _id: '$category._id',
              categoryName: { $first: { $ifNull: ['$category.name', 'Uncategorised'] } },
              itemCount: { $sum: '$items.quantity' },
              revenue: {
                $sum: { $multiply: ['$items.unitPrice', '$items.quantity'] }
              }
            }
          },
          {
            $project: {
              _id: 0,
              categoryId: {
                $cond: [{ $ifNull: ['$_id', false] }, { $toString: '$_id' }, null]
              },
              categoryName: 1,
              itemCount: 1,
              revenue: { $round: ['$revenue', 2] }
            }
          },
          { $sort: { revenue: -1, categoryName: 1 } }
        ]
      }
    })

    const [facetResult = {}] = await Order.aggregate(pipeline)
    const summary = (facetResult.summary && facetResult.summary[0]) || {
      totalOrders: 0,
      inProgressCount: 0,
      completedCount: 0,
      totalRevenue: 0
    }

    res.status(200).json({
      totalOrders: summary.totalOrders,
      inProgressCount: summary.inProgressCount,
      completedCount: summary.completedCount,
      totalRevenue: summary.totalRevenue,
      byArea: facetResult.byArea || [],
      byCategory: facetResult.byCategory || []
    })
  } catch (err) {
    next(err)
  }
}

module.exports = {
  getOrdersReport
}
