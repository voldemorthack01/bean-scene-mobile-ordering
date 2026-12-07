/**
 * Represents a Bean Scene table order and its embedded line items.
 */
export default class OrderModel {
  /**
   * Creates an OrderModel instance from an order DTO or plain object.
   *
   * @param {Object} [data={}] - Order fields matching backend orderDto.
   */
  constructor (data = {}) {
    this.id = data.id ? String(data.id) : ''
    this.tableNumber = data.tableNumber || ''
    this.area = data.area || ''
    this.items = Array.isArray(data.items)
      ? data.items.map((item) => ({
        menuItemId: item.menuItemId ? String(item.menuItemId) : null,
        name: item.name || '',
        unitPrice: Number(item.unitPrice || 0),
        quantity: Number(item.quantity || 0),
        dietaryNotes: item.dietaryNotes || '',
        specialRequest: item.specialRequest || ''
      }))
      : []
    this.notes = data.notes || ''
    this.status = data.status || 'in-progress'
    this.totalPrice = typeof data.totalPrice === 'number'
      ? data.totalPrice
      : Number(data.totalPrice || 0)
    this.createdBy = data.createdBy ? String(data.createdBy) : null
    this.createdByName = data.createdByName || ''
    this.createdAt = data.createdAt || null
  }

  /**
   * Counts the total quantity of dishes/drinks across all line items in the order.
   *
   * @returns {number} Sum of item quantities.
   */
  getItemCount () {
    return this.items.reduce((sum, item) => sum + Number(item.quantity || 0), 0)
  }

  /**
   * Formats the order total as a currency string with two decimal places.
   *
   * @returns {string} Formatted total such as "$45.00".
   */
  getFormattedTotal () {
    return `$${Number(this.totalPrice || 0).toFixed(2)}`
  }

  /**
   * Indicates whether the order is currently active in the kitchen queue.
   *
   * @returns {boolean} True when status equals "in-progress".
   */
  isInProgress () {
    return this.status === 'in-progress'
  }

  /**
   * Converts a plain API order DTO into an OrderModel instance.
   *
   * @param {Object|OrderModel|null|undefined} dto - Raw order DTO from the API.
   * @returns {OrderModel|null} Hydrated model instance, or null when input is missing.
   */
  static fromDto (dto) {
    if (!dto) {
      return null
    }
    if (dto instanceof OrderModel) {
      return dto
    }
    return new OrderModel(dto)
  }
}
