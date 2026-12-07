import { Platform } from 'react-native'
import { getAuthToken } from '../auth/authStorage.js'

/**
 * Custom error thrown for failed HTTP responses, timeouts, or network failures.
 */
export class ApiError extends Error {
  /**
   * Creates an ApiError with HTTP status and optional validation details.
   *
   * @param {string} message - Human-readable error message.
   * @param {number} [status=0] - HTTP status code (0 for network errors, 408 for timeouts).
   * @param {*} [details=null] - Additional error details or field validation array.
   */
  constructor (message, status = 0, details = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

/**
 * Resolves the default API base URL from Expo env configuration or local platform defaults.
 *
 * @returns {string} Base API URL without a trailing slash.
 */
function resolveDefaultBaseUrl () {
  const envUrl = process.env.EXPO_PUBLIC_API_URL
  if (envUrl && typeof envUrl === 'string' && envUrl.trim()) {
    return envUrl.trim().replace(/\/+$/, '')
  }

  return Platform.OS === 'android'
    ? 'http://10.0.2.2:5000/api'
    : 'http://localhost:5000/api'
}

/**
 * Pauses execution for a given number of milliseconds between retry attempts.
 *
 * @param {number} ms - Delay duration in milliseconds.
 * @returns {Promise<void>} Resolves after the delay elapses.
 */
function wait (ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Reusable HTTP client supporting JWT attachment, timeouts, and safe GET retries.
 */
export class ApiClient {
  /**
   * Creates an ApiClient instance.
   *
   * @param {Object} [config={}] - Optional client overrides.
   * @param {string} [config.baseUrl] - Override API base URL.
   * @param {number} [config.timeoutMs=10000] - Default request timeout in milliseconds.
   * @param {number} [config.maxGetRetries=2] - Maximum retry attempts for GET requests.
   * @param {number} [config.retryDelayMs=350] - Base backoff delay in milliseconds.
   */
  constructor (config = {}) {
    this.baseUrl = config.baseUrl
      ? config.baseUrl.replace(/\/+$/, '')
      : resolveDefaultBaseUrl()
    this.defaultTimeoutMs = config.timeoutMs ?? 10000
    this.maxGetRetries = config.maxGetRetries ?? 2
    this.retryDelayMs = config.retryDelayMs ?? 350
  }

  /**
   * Builds a full request URL with optional query parameters.
   *
   * @param {string} path - Endpoint path relative to baseUrl (or absolute URL).
   * @param {Object} [params] - Optional key/value query parameters.
   * @returns {string} Fully resolved URL string.
   */
  buildUrl (path, params) {
    const normalizedPath = path.startsWith('http')
      ? path
      : `${this.baseUrl}${path.startsWith('/') ? path : `/${path}`}`

    if (!params || typeof params !== 'object') {
      return normalizedPath
    }

    const queryPairs = Object.entries(params)
      .filter(([, value]) => value !== undefined && value !== null && value !== '')
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)

    if (queryPairs.length === 0) {
      return normalizedPath
    }

    const separator = normalizedPath.includes('?') ? '&' : '?'
    return `${normalizedPath}${separator}${queryPairs.join('&')}`
  }

  /**
   * Executes an HTTP request with timeout protection, JWT auth header, and GET retry support.
   *
   * @param {string} method - HTTP verb (GET, POST, PUT, DELETE).
   * @param {string} path - Endpoint path relative to baseUrl.
   * @param {Object} [options={}] - Request options.
   * @param {*} [options.body] - JSON-serializable payload for write methods.
   * @param {Object} [options.headers] - Extra HTTP headers.
   * @param {Object} [options.params] - Query parameters appended to the URL.
   * @param {boolean} [options.auth=true] - Attach Bearer token automatically when true.
   * @param {number} [options.timeoutMs] - Per-request timeout override in milliseconds.
   * @param {AbortSignal} [options.signal] - Optional external AbortSignal (e.g. component unmount).
   * @returns {Promise<*>} Parsed JSON response body or null on empty response.
   * @throws {ApiError} When the request fails, times out, or returns a non-2xx status.
   */
  async request (method, path, options = {}) {
    const {
      body,
      headers = {},
      params,
      auth = true,
      timeoutMs = this.defaultTimeoutMs,
      signal: externalSignal
    } = options

    const upperMethod = method.toUpperCase()
    const url = this.buildUrl(path, params)
    const requestHeaders = {
      Accept: 'application/json',
      ...headers
    }

    if (auth !== false) {
      const token = await getAuthToken()
      if (token) {
        requestHeaders.Authorization = `Bearer ${token}`
      }
    }

    let serializedBody
    if (body !== undefined) {
      if (!requestHeaders['Content-Type']) {
        requestHeaders['Content-Type'] = 'application/json'
      }
      serializedBody = typeof body === 'string' ? body : JSON.stringify(body)
    }

    const maxAttempts = upperMethod === 'GET' ? 1 + this.maxGetRetries : 1

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const controller = new AbortController()
      let onExternalAbort = null

      if (externalSignal) {
        if (externalSignal.aborted) {
          controller.abort(externalSignal.reason)
        } else {
          onExternalAbort = () => controller.abort(externalSignal.reason)
          externalSignal.addEventListener('abort', onExternalAbort, { once: true })
        }
      }

      const timerId = setTimeout(() => {
        controller.abort(new Error('Request timeout'))
      }, timeoutMs)

      try {
        const response = await fetch(url, {
          method: upperMethod,
          headers: requestHeaders,
          body: serializedBody,
          signal: controller.signal
        })

        const rawText = await response.text()
        let payload = null

        if (rawText) {
          try {
            payload = JSON.parse(rawText)
          } catch {
            payload = { message: rawText }
          }
        }

        if (!response.ok) {
          const message = payload?.message || payload?.error || `Request failed (${response.status})`
          const details = payload?.errors || payload?.details || null
          const apiError = new ApiError(message, response.status, details)

          if (upperMethod === 'GET' && response.status >= 500 && attempt < maxAttempts) {
            await wait(this.retryDelayMs * attempt)
            continue
          }

          throw apiError
        }

        return payload
      } catch (err) {
        if (err instanceof ApiError) {
          throw err
        }

        if (externalSignal?.aborted) {
          throw err
        }

        if (upperMethod === 'GET' && attempt < maxAttempts) {
          await wait(this.retryDelayMs * attempt)
          continue
        }

        if (controller.signal.aborted) {
          throw new ApiError('Request timed out. Please check your connection.', 408)
        }

        throw new ApiError(err?.message || 'Network request failed', 0)
      } finally {
        clearTimeout(timerId)
        if (externalSignal && onExternalAbort) {
          externalSignal.removeEventListener('abort', onExternalAbort)
        }
      }
    }

    return null
  }

  /**
   * Sends an HTTP GET request.
   *
   * @param {string} path - Endpoint path.
   * @param {Object} [options={}] - Request options (params, auth, timeoutMs, signal).
   * @returns {Promise<*>} Parsed response payload.
   */
  get (path, options = {}) {
    return this.request('GET', path, options)
  }

  /**
   * Sends an HTTP POST request.
   *
   * @param {string} path - Endpoint path.
   * @param {*} [body] - JSON request body.
   * @param {Object} [options={}] - Request options.
   * @returns {Promise<*>} Parsed response payload.
   */
  post (path, body, options = {}) {
    return this.request('POST', path, { ...options, body })
  }

  /**
   * Sends an HTTP PUT request.
   *
   * @param {string} path - Endpoint path.
   * @param {*} [body] - JSON request body.
   * @param {Object} [options={}] - Request options.
   * @returns {Promise<*>} Parsed response payload.
   */
  put (path, body, options = {}) {
    return this.request('PUT', path, { ...options, body })
  }

  /**
   * Sends an HTTP DELETE request.
   *
   * @param {string} path - Endpoint path.
   * @param {Object} [options={}] - Request options.
   * @returns {Promise<*>} Parsed response payload.
   */
  delete (path, options = {}) {
    return this.request('DELETE', path, options)
  }
}

export const apiClient = new ApiClient()

export default apiClient
