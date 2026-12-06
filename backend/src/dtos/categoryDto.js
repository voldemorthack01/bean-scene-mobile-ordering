/**
 * Maps a Mongoose Category document to a clean category DTO.
 *
 * @param {Object|null} categoryDoc - Mongoose Category document or plain object.
 * @returns {Object|null} Category DTO or null if input is missing.
 */
function toCategoryDto (categoryDoc) {
  if (!categoryDoc) {
    return null
  }

  return {
    id: String(categoryDoc._id || categoryDoc.id),
    name: categoryDoc.name,
    description: categoryDoc.description || '',
    displayOrder: typeof categoryDoc.displayOrder === 'number' ? categoryDoc.displayOrder : 0
  }
}

module.exports = {
  toCategoryDto
}
