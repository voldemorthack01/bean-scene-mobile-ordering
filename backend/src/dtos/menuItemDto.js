/**
 * Converts a Mongoose Decimal128, string, or numeric price value into a plain JavaScript Number.
 *
 * @param {import('mongoose').Types.Decimal128|number|string|null|undefined} priceValue - Raw price field.
 * @returns {number} Numeric price value.
 */
function formatDecimalPrice (priceValue) {
  if (priceValue === null || priceValue === undefined) {
    return 0
  }
  if (typeof priceValue === 'number') {
    return priceValue
  }
  return Number(priceValue.toString())
}

/**
 * Maps a Mongoose MenuItem document to a clean DTO with a numeric price.
 *
 * @param {Object|null} itemDoc - Mongoose MenuItem document or plain object.
 * @returns {Object|null} MenuItem DTO or null if input is missing.
 */
function toMenuItemDto (itemDoc) {
  if (!itemDoc) {
    return null
  }

  const rawCategory = itemDoc.categoryId
  const isPopulatedCategory = rawCategory && typeof rawCategory === 'object' && rawCategory.name
  const categoryId = isPopulatedCategory
    ? String(rawCategory._id || rawCategory.id)
    : (rawCategory ? String(rawCategory) : null)

  const dto = {
    id: String(itemDoc._id || itemDoc.id),
    name: itemDoc.name,
    description: itemDoc.description,
    price: formatDecimalPrice(itemDoc.price),
    categoryId,
    photoUrl: itemDoc.photoUrl || '',
    dietaryFlags: Array.isArray(itemDoc.dietaryFlags) ? [...itemDoc.dietaryFlags] : [],
    isAvailable: Boolean(itemDoc.isAvailable),
    metadata: {
      prepTimeMins: typeof itemDoc.metadata?.prepTimeMins === 'number' ? itemDoc.metadata.prepTimeMins : 10,
      spiceLevel: itemDoc.metadata?.spiceLevel || 'None'
    },
    createdAt: itemDoc.createdAt
  }

  if (isPopulatedCategory) {
    dto.categoryName = rawCategory.name
  }

  return dto
}

module.exports = {
  formatDecimalPrice,
  toMenuItemDto
}
