/**
 * Strips diacritics/accents, trims whitespace, and lowercases a string
 * so accented dishes like "Entrées" compare cleanly with plain queries.
 *
 * @param {string|null|undefined} text - Raw input text.
 * @returns {string} Normalized lowercase ASCII-friendly text.
 */
export function normalizeText (text) {
  if (text === null || text === undefined) {
    return ''
  }

  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
}

/**
 * Returns a new array of menu items sorted alphabetically by name using
 * case-insensitive and accent-insensitive comparison.
 *
 * @param {Array<Object>} items - Array of MenuItemModel instances or menu DTOs.
 * @param {'asc'|'desc'} [direction='asc'] - Sort direction.
 * @returns {Array<Object>} Newly sorted copy of the input items array.
 */
export function sortMenuItemsByName (items, direction = 'asc') {
  if (!Array.isArray(items)) {
    return []
  }

  const multiplier = direction === 'desc' ? -1 : 1

  return [...items].sort((a, b) => {
    const nameA = String(a?.name || '')
    const nameB = String(b?.name || '')
    return nameA.localeCompare(nameB, undefined, { sensitivity: 'base' }) * multiplier
  })
}

/**
 * Performs a binary search for an exact menu item name on a pre-sorted array
 * of MenuItemModel objects using accent- and case-insensitive normalization.
 *
 * @param {Array<Object>} sortedItems - Array of MenuItemModel items sorted ascending by name.
 * @param {string} targetName - Menu item name to locate.
 * @returns {Object|null} Matched MenuItemModel instance, or null if not found.
 */
export function binarySearchMenuItemByName (sortedItems, targetName) {
  if (!Array.isArray(sortedItems) || sortedItems.length === 0) {
    return null
  }

  const normalizedTarget = normalizeText(targetName)
  if (!normalizedTarget) {
    return null
  }

  let low = 0
  let high = sortedItems.length - 1

  while (low <= high) {
    const mid = Math.floor((low + high) / 2)
    const candidate = sortedItems[mid]
    const candidateName = typeof candidate?.getNormalizedName === 'function'
      ? candidate.getNormalizedName()
      : normalizeText(candidate?.name)

    const cmp = candidateName.localeCompare(normalizedTarget, undefined, { sensitivity: 'base' })

    if (cmp === 0) {
      return candidate
    }

    if (cmp < 0) {
      low = mid + 1
    } else {
      high = mid - 1
    }
  }

  return null
}
