import { Platform } from 'react-native'
import { File, Paths } from 'expo-file-system'

export const REPORT_FILE_NAME = 'bean_scene_order_report.json'
const WEB_STORAGE_KEY = 'bean_scene_order_report_json'

/**
 * Triggers a browser JSON file download on Expo Web when DOM APIs are available.
 *
 * @param {string} serializedJson - Formatted JSON report payload.
 * @returns {void}
 */
function triggerWebJsonDownload (serializedJson) {
  if (typeof window === 'undefined' || typeof document === 'undefined' || typeof Blob === 'undefined') {
    return
  }

  try {
    const blob = new Blob([serializedJson], { type: 'application/json' })
    const objectUrl = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = objectUrl
    link.download = REPORT_FILE_NAME
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(objectUrl)
  } catch {
    // Ignore optional browser download failures; localStorage still holds the exported JSON.
  }
}

/**
 * Creates a File reference for the local Bean Scene order report in the app documents directory.
 *
 * @returns {File} Expo File instance pointing to bean_scene_order_report.json.
 */
function getNativeReportFile () {
  return new File(Paths.document, REPORT_FILE_NAME)
}

/**
 * Exports an aggregated order report payload to local device storage as formatted JSON.
 * Uses Expo FileSystem (File/Paths) on Android/iOS and localStorage + Blob download on Web.
 *
 * @param {Object} reportData - Aggregated order report returned by reportsApi.getOrderReport.
 * @returns {Promise<{ filePath: string, exportedAt: string, storageMode: string }>} Saved file metadata.
 */
export async function exportOrderReportToFile (reportData) {
  if (!reportData || typeof reportData !== 'object') {
    throw new Error('Cannot export an empty order report.')
  }

  const exportedAt = new Date().toISOString()
  const payload = {
    exportedAt,
    report: reportData
  }
  const serializedJson = JSON.stringify(payload, null, 2)

  if (Platform.OS === 'web') {
    if (typeof window === 'undefined' || !window.localStorage) {
      throw new Error('Web localStorage is unavailable in this browser environment.')
    }
    window.localStorage.setItem(WEB_STORAGE_KEY, serializedJson)
    triggerWebJsonDownload(serializedJson)
    return {
      filePath: `localStorage://${REPORT_FILE_NAME}`,
      exportedAt,
      storageMode: 'web-localStorage'
    }
  }

  const file = getNativeReportFile()
  if (!file.exists) {
    file.create({ intermediates: true, overwrite: true })
  }
  await file.write(serializedJson)

  return {
    filePath: file.uri,
    exportedAt,
    storageMode: 'expo-file-system'
  }
}

/**
 * Reads and parses the last exported Bean Scene order report JSON from local device storage.
 * Works offline on both native devices (expo-file-system) and Expo Web (localStorage).
 *
 * @returns {Promise<{ filePath: string, exportedAt: string|null, report: Object, storageMode: string }|null>}
 * Parsed report envelope and file metadata, or null when no report has been exported yet.
 */
export async function readLastExportedReport () {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null
    }
    const rawJson = window.localStorage.getItem(WEB_STORAGE_KEY)
    if (!rawJson) {
      return null
    }
    const parsed = JSON.parse(rawJson)
    return {
      filePath: `localStorage://${REPORT_FILE_NAME}`,
      exportedAt: parsed?.exportedAt || null,
      report: parsed?.report ?? parsed,
      storageMode: 'web-localStorage'
    }
  }

  const file = getNativeReportFile()
  if (!file.exists) {
    return null
  }

  const rawJson = await file.text()
  if (!rawJson || !rawJson.trim()) {
    return null
  }

  const parsed = JSON.parse(rawJson)
  return {
    filePath: file.uri,
    exportedAt: parsed?.exportedAt || null,
    report: parsed?.report ?? parsed,
    storageMode: 'expo-file-system'
  }
}
