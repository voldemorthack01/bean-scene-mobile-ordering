const MIN_PASSWORD_LENGTH = 8

/**
 * Validates a staff password against Bean Scene complexity rules:
 * minimum 8 characters, at least 1 uppercase, 1 lowercase, 1 number, and 1 symbol.
 *
 * @param {string} password - Plaintext password to validate.
 * @returns {{ isValid: boolean, errors: string[], message: string }} Validation result object.
 */
function validatePassword (password) {
  const errors = []

  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    errors.push(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long`)
  }

  if (typeof password === 'string') {
    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter')
    }
    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter')
    }
    if (!/[0-9]/.test(password)) {
      errors.push('Password must contain at least one number')
    }
    if (!/[^A-Za-z0-9\s]/.test(password)) {
      errors.push('Password must contain at least one symbol')
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    message: errors.join('; ')
  }
}

module.exports = {
  MIN_PASSWORD_LENGTH,
  validatePassword
}
