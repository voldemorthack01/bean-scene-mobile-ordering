/**
 * Maps a Mongoose StaffUser document to a safe public DTO without passwordHash.
 *
 * @param {Object|null} staffDoc - Mongoose StaffUser document or plain object.
 * @returns {Object|null} Sanitized staff DTO or null if input is missing.
 */
function toStaffDto (staffDoc) {
  if (!staffDoc) {
    return null
  }

  return {
    id: String(staffDoc._id || staffDoc.id),
    firstName: staffDoc.firstName,
    lastName: staffDoc.lastName,
    email: staffDoc.email,
    role: staffDoc.role,
    isActive: Boolean(staffDoc.isActive),
    createdAt: staffDoc.createdAt
  }
}

module.exports = {
  toStaffDto
}
