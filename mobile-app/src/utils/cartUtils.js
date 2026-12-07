/**
 * Official Bean Scene table codes grouped by dining area.
 */
export const RESTAURANT_TABLES = {
  Main: Array.from({ length: 10 }, (_, idx) => `M${idx + 1}`),
  Outside: Array.from({ length: 10 }, (_, idx) => `O${idx + 1}`),
  Balcony: Array.from({ length: 10 }, (_, idx) => `B${idx + 1}`)
}

const TABLE_AREA_MAP = {
  M: 'Main',
  O: 'Outside',
  B: 'Balcony'
}

/**
 * Derives the Bean Scene dining area from a valid table code (M1-M10, O1-O10, B1-B10).
 *
 * @param {string} tableNumber - Table code such as "M4" or "B10".
 * @returns {'Main'|'Outside'|'Balcony'|''} Matching dining area or empty string if invalid.
 */
export function getAreaFromTable (tableNumber) {
  if (typeof tableNumber !== 'string') {
    return ''
  }

  const normalized = tableNumber.trim().toUpperCase()
  const match = /^(M|O|B)([1-9]|10)$/.exec(normalized)
  if (!match) {
    return ''
  }

  return TABLE_AREA_MAP[match[1]] || ''
}

/**
 * Creates a fresh empty cart draft structure for a new table order.
 *
 * @returns {{ tableNumber: string, area: string, items: Array<Object>, notes: string, totalPrice: number }} Empty cart draft.
 */
export function createEmptyCartDraft () {
  return {
    tableNumber: '',
    area: '',
    items: [],
    notes: '',
    totalPrice: 0
  }
}

/**
 * Recalculates and mutates `cartDraft.totalPrice` in place based on the
 * current line items (unitPrice * quantity), rounded to 2 decimal places.
 *
 * @param {Object} cartDraft - Mutable cart draft object passed by reference.
 * @returns {number} Updated total price stored on `cartDraft.totalPrice`.
 */
export function recalculateCartTotal (cartDraft) {
  if (!cartDraft || typeof cartDraft !== 'object') {
    return 0
  }

  const items = Array.isArray(cartDraft.items) ? cartDraft.items : []
  const rawTotal = items.reduce((sum, item) => {
    const price = Number(item?.unitPrice || 0)
    const qty = Number(item?.quantity || 0)
    return sum + price * qty
  }, 0)

  cartDraft.totalPrice = Math.round(rawTotal * 100) / 100
  return cartDraft.totalPrice
}

/**
 * Adds a menu item to `cartDraft` or increments an existing matching line item,
 * explicitly mutating the `cartDraft` object and its `items` array **by reference**
 * (JavaScript passes object references by value, so mutating `cartDraft.items` and
 * `cartDraft.totalPrice` directly updates the caller's object without cloning it).
 *
 * @param {Object} cartDraft - Mutable cart draft object passed by reference.
 * @param {Object} menuItem - MenuItemModel instance or menu item DTO to add.
 * @param {Object} [options={}] - Line item options.
 * @param {number} [options.quantity=1] - Quantity delta to add (minimum 1).
 * @param {string} [options.dietaryNotes=''] - Dietary modification note for the kitchen.
 * @param {string} [options.specialRequest=''] - Special preparation request.
 * @returns {Object} The same mutated `cartDraft` object reference.
 */
export function addOrUpdateCartItem (cartDraft, menuItem, options = {}) {
  if (!cartDraft || typeof cartDraft !== 'object' || !menuItem) {
    return cartDraft
  }

  if (!Array.isArray(cartDraft.items)) {
    cartDraft.items = []
  }

  const menuItemId = String(menuItem.id || menuItem.menuItemId || '')
  const quantityToAdd = Math.max(1, Number(options.quantity ?? 1))
  const dietaryNotes = String(options.dietaryNotes || '').trim()
  const specialRequest = String(options.specialRequest || '').trim()

  const existingItem = cartDraft.items.find((entry) => (
    entry.menuItemId === menuItemId &&
    entry.dietaryNotes === dietaryNotes &&
    entry.specialRequest === specialRequest
  ))

  if (existingItem) {
    existingItem.quantity += quantityToAdd
  } else {
    cartDraft.items.push({
      menuItemId,
      name: menuItem.name || '',
      unitPrice: Number(menuItem.price ?? menuItem.unitPrice ?? 0),
      quantity: quantityToAdd,
      dietaryNotes,
      specialRequest
    })
  }

  recalculateCartTotal(cartDraft)
  return cartDraft
}

/**
 * Removes a line item from `cartDraft.items` at the given index by mutating
 * the passed `cartDraft` reference in place and recalculating `totalPrice`.
 *
 * @param {Object} cartDraft - Mutable cart draft object passed by reference.
 * @param {number} index - Zero-based index of the item to remove.
 * @returns {Object} The same mutated `cartDraft` object reference.
 */
export function removeCartItemByRef (cartDraft, index) {
  if (!cartDraft || !Array.isArray(cartDraft.items)) {
    return cartDraft
  }

  if (Number.isInteger(index) && index >= 0 && index < cartDraft.items.length) {
    cartDraft.items.splice(index, 1)
    recalculateCartTotal(cartDraft)
  }

  return cartDraft
}
