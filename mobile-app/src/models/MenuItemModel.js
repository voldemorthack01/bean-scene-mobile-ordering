import { normalizeText } from '../utils/menuAlgorithms.js'

/**
 * Represents a Bean Scene menu item with pricing, dietary flags, and metadata.
 */
export default class MenuItemModel {
  /**
   * Creates a MenuItemModel instance from a menuItem DTO or plain object.
   *
   * @param {Object} [data={}] - Menu item fields matching backend menuItemDto.
   */
  constructor (data = {}) {
    this.id = data.id ? String(data.id) : ''
    this.name = data.name || ''
    this.description = data.description || ''
    this.price = typeof data.price === 'number' ? data.price : Number(data.price || 0)
    this.categoryId = data.categoryId ? String(data.categoryId) : null
    this.categoryName = data.categoryName || ''
    this.photoUrl = data.photoUrl || ''
    this.dietaryFlags = Array.isArray(data.dietaryFlags) ? [...data.dietaryFlags] : []
    this.isAvailable = data.isAvailable !== undefined ? Boolean(data.isAvailable) : true
    this.metadata = {
      prepTimeMins: typeof data.metadata?.prepTimeMins === 'number' ? data.metadata.prepTimeMins : 10,
      spiceLevel: data.metadata?.spiceLevel || 'None'
    }
    this.createdAt = data.createdAt || null
  }

  /**
   * Formats the item price as an AUD-style currency string.
   *
   * @returns {string} Formatted price string such as "$18.50".
   */
  getFormattedPrice () {
    return `$${Number(this.price || 0).toFixed(2)}`
  }

  /**
   * Checks whether this menu item carries the given dietary flag.
   *
   * @param {string} flag - Dietary label to test (e.g. "Gluten Free").
   * @returns {boolean} True if the flag is present on this item.
   */
  hasDietaryFlag (flag) {
    if (!flag || !Array.isArray(this.dietaryFlags)) {
      return false
    }
    const target = normalizeText(flag)
    return this.dietaryFlags.some((entry) => normalizeText(entry) === target)
  }

  /**
   * Returns the item name stripped of diacritics, trimmed, and lowercased for sorting/searching.
   *
   * @returns {string} Accent-free lowercase name.
   */
  getNormalizedName () {
    return normalizeText(this.name)
  }

  /**
   * Converts a plain API menu item DTO into a MenuItemModel instance.
   *
   * @param {Object|MenuItemModel|null|undefined} dto - Raw menu item DTO from the API or cache.
   * @returns {MenuItemModel|null} Hydrated model instance, or null when input is missing.
   */
  static fromDto (dto) {
    if (!dto) {
      return null
    }
    if (dto instanceof MenuItemModel) {
      return dto
    }
    return new MenuItemModel(dto)
  }
}
