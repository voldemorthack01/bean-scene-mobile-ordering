/**
 * Maps an embedded order item subdocument to a plain DTO object.
 *
 * @param {Object} item - Embedded order item subdocument.
 * @returns {Object} Order item DTO.
 */
function toOrderItemDto (item) {
  const rawMenuItem = item.menuItemId
  const menuItemId = rawMenuItem && typeof rawMenuItem === 'object'
    ? String(rawMenuItem._id || rawMenuItem.id || rawMenuItem)
    : (rawMenuItem ? String(rawMenuItem) : null)

  return {
    menuItemId,
    name: item.name,
    unitPrice: Number(item.unitPrice),
    quantity: Number(item.quantity),
    dietaryNotes: item.dietaryNotes || '',
    specialRequest: item.specialRequest || ''
  }
}

/**
 * Maps a Mongoose Order document to a clean order DTO.
 *
 * @param {Object|null} orderDoc - Mongoose Order document or plain object.
 * @returns {Object|null} Order DTO or null if input is missing.
 */
function toOrderDto (orderDoc) {
  if (!orderDoc) {
    return null
  }

  const rawCreator = orderDoc.createdBy
  const isPopulatedCreator = rawCreator && typeof rawCreator === 'object' && rawCreator.firstName
  const createdBy = isPopulatedCreator
    ? String(rawCreator._id || rawCreator.id)
    : (rawCreator ? String(rawCreator) : null)

  const dto = {
    id: String(orderDoc._id || orderDoc.id),
    tableNumber: orderDoc.tableNumber,
    area: orderDoc.area,
    items: Array.isArray(orderDoc.items) ? orderDoc.items.map(toOrderItemDto) : [],
    notes: orderDoc.notes || '',
    status: orderDoc.status,
    totalPrice: Number(orderDoc.totalPrice),
    createdBy,
    createdAt: orderDoc.createdAt
  }

  if (isPopulatedCreator) {
    dto.createdByName = `${rawCreator.firstName} ${rawCreator.lastName || ''}`.trim()
  }

  return dto
}

module.exports = {
  toOrderDto
}
