import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions
} from 'react-native'
import {
  ActivityIndicator,
  Button,
  Card,
  Icon,
  IconButton,
  Snackbar,
  Text,
  TextInput
} from 'react-native-paper'
import * as reportsApi from '../api/reportsApi.js'
import { useNetwork } from '../context/NetworkContext.js'
import { BEAN_SCENE_COLORS, BEAN_SCENE_FONTS } from '../theme/beanSceneTheme.js'
import { exportOrderReportToFile, readLastExportedReport } from '../utils/reportFileStorage.js'

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/
const CANONICAL_AREAS = ['Main', 'Outside', 'Balcony']
const LANDSCAPE_KPI_BREAKPOINT = 840
const DELETE_RED = '#B3261E'
const COMPLETED_GREEN = '#2E7D32'

/**
 * Formats a numeric value into AUD currency string.
 *
 * @param {number} amount - Monetary value.
 * @returns {string} Currency formatted string such as "$124.50".
 */
function formatCurrency (amount) {
  return `$${Number(amount || 0).toFixed(2)}`
}

/**
 * Formats an ISO timestamp string into a readable local date/time label.
 *
 * @param {string|null} isoTimestamp - ISO 8601 timestamp string.
 * @returns {string} Local date and time string.
 */
function formatTimestamp (isoTimestamp) {
  if (!isoTimestamp) {
    return 'Unknown time'
  }
  const parsed = new Date(isoTimestamp)
  if (Number.isNaN(parsed.getTime())) {
    return String(isoTimestamp)
  }
  return `${parsed.toLocaleDateString()} ${parsed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
}

/**
 * Extracts a clean user-facing error message from an ApiError or Error object.
 *
 * @param {unknown} err - Thrown error instance.
 * @param {string} fallback - Fallback message.
 * @returns {string} Readable error string.
 */
function extractErrorMessage (err, fallback) {
  if (err && typeof err === 'object') {
    if (Array.isArray(err.details) && err.details.length > 0) {
      return err.details.join('; ')
    }
    if (typeof err.message === 'string' && err.message.trim()) {
      return err.message.trim()
    }
  }
  return fallback
}

/**
 * Validates optional YYYY-MM-DD date filter inputs before sending to the API.
 *
 * @param {string} from - Optional start date string.
 * @param {string} to - Optional end date string.
 * @returns {string} Validation error message, or empty string when valid.
 */
function validateDateFilters (from, to) {
  const trimmedFrom = from.trim()
  const trimmedTo = to.trim()

  if (trimmedFrom && !DATE_ONLY_REGEX.test(trimmedFrom)) {
    return 'From date must use YYYY-MM-DD format.'
  }
  if (trimmedTo && !DATE_ONLY_REGEX.test(trimmedTo)) {
    return 'To date must use YYYY-MM-DD format.'
  }
  if (trimmedFrom && trimmedTo && trimmedFrom > trimmedTo) {
    return 'From date cannot be later than To date.'
  }
  return ''
}

/**
 * Manager Order Reports screen displaying live MongoDB aggregation KPIs,
 * dining area and category breakdowns, and local JSON file export/read via expo-file-system.
 *
 * @returns {React.JSX.Element} Reports screen view.
 */
export default function ReportsScreen () {
  const { isOffline } = useNetwork()
  const { width } = useWindowDimensions()
  const isFourColKpi = width >= LANDSCAPE_KPI_BREAKPOINT

  const [fromInput, setFromInput] = useState('')
  const [toInput, setToInput] = useState('')
  const [appliedFilters, setAppliedFilters] = useState({ from: '', to: '' })
  const [filterError, setFilterError] = useState('')

  const [report, setReport] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [loadError, setLoadError] = useState('')

  const [isExporting, setIsExporting] = useState(false)
  const [lastExportMeta, setLastExportMeta] = useState(null)
  const [isReadingLocal, setIsReadingLocal] = useState(false)
  const [localPreview, setLocalPreview] = useState(null)
  const [localStorageError, setLocalStorageError] = useState('')

  const [snackbarMessage, setSnackbarMessage] = useState('')
  const activeFetchControllerRef = useRef(null)

  /**
   * Fetches aggregated order statistics from GET /api/reports/orders.
   *
   * @param {{ from?: string, to?: string }} [filters] - Optional YYYY-MM-DD filter bounds.
   * @param {{ silent?: boolean }} [options] - Refresh indicator option.
   * @returns {Promise<void>}
   */
  const fetchReport = useCallback(async (filters = { from: '', to: '' }, { silent = false } = {}) => {
    if (activeFetchControllerRef.current) {
      activeFetchControllerRef.current.abort()
    }

    const controller = new AbortController()
    activeFetchControllerRef.current = controller

    if (silent) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }
    setLoadError('')

    try {
      const params = {}
      if (filters.from) {
        params.from = filters.from
      }
      if (filters.to) {
        params.to = filters.to
      }

      const data = await reportsApi.getOrderReport(params, { signal: controller.signal })
      if (!controller.signal.aborted) {
        setReport(data)
      }
    } catch (err) {
      if (controller.signal.aborted) {
        return
      }
      setLoadError(extractErrorMessage(err, 'Unable to load order activity report.'))
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    }
  }, [])

  useEffect(() => {
    fetchReport({ from: '', to: '' })
    return () => {
      if (activeFetchControllerRef.current) {
        activeFetchControllerRef.current.abort()
      }
    }
  }, [fetchReport])

  /**
   * Validates date filter inputs and refreshes the report from the server.
   *
   * @returns {void}
   */
  function handleApplyFilter () {
    if (isOffline) {
      setFilterError('Cannot fetch filtered reports while offline.')
      return
    }

    const validationError = validateDateFilters(fromInput, toInput)
    if (validationError) {
      setFilterError(validationError)
      return
    }

    setFilterError('')
    const nextFilters = {
      from: fromInput.trim(),
      to: toInput.trim()
    }
    setAppliedFilters(nextFilters)
    fetchReport(nextFilters, { silent: Boolean(report) })
  }

  /**
   * Clears any active date filters and reloads the full order report.
   *
   * @returns {void}
   */
  function handleClearFilter () {
    setFromInput('')
    setToInput('')
    setFilterError('')
    const cleared = { from: '', to: '' }
    setAppliedFilters(cleared)
    if (!isOffline) {
      fetchReport(cleared, { silent: Boolean(report) })
    }
  }

  /**
   * Exports the currently loaded order report to local disk as bean_scene_order_report.json.
   *
   * @returns {Promise<void>}
   */
  async function handleExportReport () {
    if (!report) {
      setSnackbarMessage('Load an order report before exporting.')
      return
    }

    setIsExporting(true)
    setLocalStorageError('')

    try {
      const exportResult = await exportOrderReportToFile({
        filters: appliedFilters,
        ...report
      })
      setLastExportMeta(exportResult)
      setSnackbarMessage(`Exported report JSON to ${exportResult.filePath}`)
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to export order report JSON.')
      setLocalStorageError(msg)
      setSnackbarMessage(msg)
    } finally {
      setIsExporting(false)
    }
  }

  /**
   * Reads the last exported JSON report straight from local device storage (works offline).
   *
   * @returns {Promise<void>}
   */
  async function handleReadLastExported () {
    setIsReadingLocal(true)
    setLocalStorageError('')

    try {
      const saved = await readLastExportedReport()
      if (!saved) {
        setLocalPreview(null)
        setLocalStorageError('No exported report file found yet. Export a report first.')
        setSnackbarMessage('No local report file found yet.')
        return
      }
      setLocalPreview(saved)
      setSnackbarMessage('Loaded last exported report from local storage.')
    } catch (err) {
      const msg = extractErrorMessage(err, 'Unable to read local report JSON.')
      setLocalStorageError(msg)
      setSnackbarMessage(msg)
    } finally {
      setIsReadingLocal(false)
    }
  }

  const areaRows = useMemo(() => {
    const incoming = Array.isArray(report?.byArea) ? report.byArea : []
    const byName = new Map(incoming.map((row) => [row.area, row]))
    const rows = CANONICAL_AREAS.map((areaName) => {
      const match = byName.get(areaName)
      return {
        area: areaName,
        orderCount: Number(match?.orderCount || 0),
        revenue: Number(match?.revenue || 0)
      }
    })
    for (const extra of incoming) {
      if (!CANONICAL_AREAS.includes(extra.area)) {
        rows.push({
          area: extra.area || 'Other',
          orderCount: Number(extra.orderCount || 0),
          revenue: Number(extra.revenue || 0)
        })
      }
    }
    return rows
  }, [report])

  const maxAreaRevenue = useMemo(() => {
    return areaRows.reduce((max, row) => Math.max(max, row.revenue), 0)
  }, [areaRows])

  const categoryRows = useMemo(() => {
    if (!Array.isArray(report?.byCategory)) {
      return []
    }
    return report.byCategory
  }, [report])

  const maxCategoryRevenue = useMemo(() => {
    return categoryRows.reduce((max, row) => Math.max(max, Number(row?.revenue || 0)), 0)
  }, [categoryRows])

  const kpiCards = [
    {
      key: 'totalOrders',
      label: 'Total Orders',
      value: String(report?.totalOrders ?? 0),
      icon: 'clipboard-list-outline',
      accentColor: BEAN_SCENE_COLORS.darkBlue
    },
    {
      key: 'inProgress',
      label: 'In-Progress',
      value: String(report?.inProgressCount ?? 0),
      icon: 'clock-outline',
      accentColor: BEAN_SCENE_COLORS.darkGold
    },
    {
      key: 'completed',
      label: 'Completed',
      value: String(report?.completedCount ?? 0),
      icon: 'check-circle-outline',
      accentColor: COMPLETED_GREEN
    },
    {
      key: 'revenue',
      label: 'Total Revenue',
      value: formatCurrency(report?.totalRevenue ?? 0),
      icon: 'cash-multiple',
      accentColor: BEAN_SCENE_COLORS.lightBlue
    }
  ]

  return (
    <View style={styles.container}>
      <View style={styles.headerSection}>
        <View style={styles.headerTopRow}>
          <View style={styles.titleBlock}>
            <Text style={styles.screenTitle}>Order Reports</Text>
            <Text style={styles.screenSubtitle}>
              Live sales KPIs & local JSON file export
            </Text>
          </View>

          <IconButton
            icon='refresh'
            iconColor={BEAN_SCENE_COLORS.midBlue}
            size={22}
            disabled={isOffline || isLoading || isRefreshing}
            onPress={() => fetchReport(appliedFilters, { silent: true })}
            accessibilityLabel='Refresh order report'
          />
        </View>

        {isOffline ? (
          <View style={styles.offlineNotice}>
            <Icon source='alert-circle-outline' size={18} color={BEAN_SCENE_COLORS.darkBlue} />
            <Text style={styles.offlineNoticeText}>
              Offline mode: live report queries are paused, but reading your last exported local JSON report still works.
            </Text>
          </View>
        ) : null}
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        removeClippedSubviews={false}
        keyboardShouldPersistTaps='handled'
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              if (!isOffline) {
                fetchReport(appliedFilters, { silent: true })
              }
            }}
            colors={[BEAN_SCENE_COLORS.lightBlue]}
            tintColor={BEAN_SCENE_COLORS.lightBlue}
          />
        }
      >
        <Card style={styles.sectionCard} mode='outlined'>
          <Card.Content style={styles.cardBody}>
            <View style={styles.sectionHeaderRow}>
              <Icon source='calendar-outline' size={20} color={BEAN_SCENE_COLORS.midBlue} />
              <Text style={styles.sectionTitle}>Date Range Filter (Optional)</Text>
            </View>

            <View style={styles.filterInputsRow}>
              <View style={styles.filterInputCell}>
                <TextInput
                  label='From (YYYY-MM-DD)'
                  value={fromInput}
                  onChangeText={setFromInput}
                  placeholder='2026-01-01'
                  mode='outlined'
                  autoCapitalize='none'
                  disabled={isOffline || isLoading}
                  outlineColor={BEAN_SCENE_COLORS.lightGrey}
                  activeOutlineColor={BEAN_SCENE_COLORS.lightBlue}
                  style={styles.input}
                />
              </View>
              <View style={styles.filterInputCell}>
                <TextInput
                  label='To (YYYY-MM-DD)'
                  value={toInput}
                  onChangeText={setToInput}
                  placeholder='2026-12-31'
                  mode='outlined'
                  autoCapitalize='none'
                  disabled={isOffline || isLoading}
                  outlineColor={BEAN_SCENE_COLORS.lightGrey}
                  activeOutlineColor={BEAN_SCENE_COLORS.lightBlue}
                  style={styles.input}
                />
              </View>
            </View>

            {filterError ? (
              <View style={styles.inlineErrorBox}>
                <Icon source='alert-circle-outline' size={16} color={DELETE_RED} />
                <Text style={styles.inlineErrorText}>{filterError}</Text>
              </View>
            ) : null}

            <View style={styles.filterActionsRow}>
              <Button
                mode='contained'
                buttonColor={BEAN_SCENE_COLORS.lightBlue}
                textColor={BEAN_SCENE_COLORS.white}
                disabled={isOffline || isLoading}
                onPress={handleApplyFilter}
              >
                Apply Filter
              </Button>
              <Button
                mode='outlined'
                textColor={BEAN_SCENE_COLORS.midBlue}
                onPress={handleClearFilter}
                disabled={isLoading}
              >
                Clear
              </Button>
              {(appliedFilters.from || appliedFilters.to) ? (
                <Text style={styles.activeFilterTag}>
                  Active: {appliedFilters.from || '...'} to {appliedFilters.to || '...'}
                </Text>
              ) : null}
            </View>
          </Card.Content>
        </Card>

        {loadError ? (
          <View style={styles.errorBanner}>
            <Icon source='alert-circle-outline' size={18} color={DELETE_RED} />
            <Text style={styles.errorBannerText}>{loadError}</Text>
          </View>
        ) : null}

        {isLoading && !isRefreshing ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator size='large' color={BEAN_SCENE_COLORS.lightBlue} />
            <Text style={styles.loadingText}>Aggregating order activity...</Text>
          </View>
        ) : null}

        {report ? (
          <View style={styles.reportBody}>
            <View style={styles.kpiGrid}>
              {kpiCards.map((kpi) => (
                <View
                  key={kpi.key}
                  style={[styles.kpiWrapper, isFourColKpi ? styles.kpiQuarter : styles.kpiHalf]}
                >
                  <Card style={styles.kpiCard} mode='outlined'>
                    <Card.Content style={styles.kpiContent}>
                      <View style={styles.kpiTopRow}>
                        <Text style={styles.kpiLabel}>{kpi.label}</Text>
                        <Icon source={kpi.icon} size={20} color={kpi.accentColor} />
                      </View>
                      <Text style={[styles.kpiValue, { color: kpi.accentColor }]}>
                        {kpi.value}
                      </Text>
                    </Card.Content>
                  </Card>
                </View>
              ))}
            </View>

            <Card style={styles.sectionCard} mode='outlined'>
              <Card.Content style={styles.cardBody}>
                <Text style={styles.sectionTitle}>Orders & Revenue by Dining Area</Text>
                {areaRows.map((row) => {
                  const ratio = maxAreaRevenue > 0 ? Math.max(0, Math.min(1, row.revenue / maxAreaRevenue)) : 0
                  return (
                    <View key={row.area} style={styles.breakdownRow}>
                      <View style={styles.breakdownHeader}>
                        <Text style={styles.breakdownLabel}>{row.area}</Text>
                        <Text style={styles.breakdownMetrics}>
                          {row.orderCount} order{row.orderCount === 1 ? '' : 's'} · {formatCurrency(row.revenue)}
                        </Text>
                      </View>
                      <View style={styles.progressTrack}>
                        <View
                          style={[
                            styles.progressFillArea,
                            { width: `${Math.round(ratio * 100)}%` }
                          ]}
                        />
                      </View>
                    </View>
                  )
                })}
              </Card.Content>
            </Card>

            <Card style={styles.sectionCard} mode='outlined'>
              <Card.Content style={styles.cardBody}>
                <Text style={styles.sectionTitle}>Items & Revenue by Category</Text>
                {categoryRows.length === 0 ? (
                  <Text style={styles.emptyCategoryText}>
                    No ordered menu items found for the selected period.
                  </Text>
                ) : (
                  categoryRows.map((row) => {
                    const revenue = Number(row?.revenue || 0)
                    const itemCount = Number(row?.itemCount || 0)
                    const ratio = maxCategoryRevenue > 0 ? Math.max(0, Math.min(1, revenue / maxCategoryRevenue)) : 0
                    return (
                      <View key={`${row.categoryId || row.categoryName}`} style={styles.breakdownRow}>
                        <View style={styles.breakdownHeader}>
                          <Text style={styles.breakdownLabel}>{row.categoryName || 'Uncategorised'}</Text>
                          <Text style={styles.breakdownMetrics}>
                            {itemCount} item{itemCount === 1 ? '' : 's'} · {formatCurrency(revenue)}
                          </Text>
                        </View>
                        <View style={styles.progressTrack}>
                          <View
                            style={[
                              styles.progressFillCategory,
                              { width: `${Math.round(ratio * 100)}%` }
                            ]}
                          />
                        </View>
                      </View>
                    )
                  })
                )}
              </Card.Content>
            </Card>
          </View>
        ) : null}

        <Card style={styles.exportCard} mode='outlined'>
          <Card.Content style={styles.cardBody}>
            <View style={styles.sectionHeaderRow}>
              <Icon source='file-document-outline' size={20} color={BEAN_SCENE_COLORS.darkBlue} />
              <Text style={styles.sectionTitle}>Local File System Export (JSON)</Text>
            </View>

            <Text style={styles.exportDescription}>
              Saves the order report to device storage (`bean_scene_order_report.json`) and reads the saved JSON back directly from disk — even when offline.
            </Text>

            <View style={styles.exportButtonsRow}>
              <Button
                mode='contained'
                icon='file-export-outline'
                buttonColor={BEAN_SCENE_COLORS.lightBlue}
                textColor={BEAN_SCENE_COLORS.white}
                loading={isExporting}
                disabled={!report || isExporting}
                onPress={handleExportReport}
              >
                Export Report JSON
              </Button>

              <Button
                mode='outlined'
                icon='file-document-outline'
                textColor={BEAN_SCENE_COLORS.darkBlue}
                loading={isReadingLocal}
                disabled={isReadingLocal}
                onPress={handleReadLastExported}
                style={styles.readLocalButton}
              >
                Read Last Exported Report
              </Button>
            </View>

            {lastExportMeta ? (
              <View style={styles.exportConfirmBox}>
                <Icon source='check-circle-outline' size={18} color={COMPLETED_GREEN} />
                <View style={styles.exportConfirmCopy}>
                  <Text style={styles.exportConfirmTitle}>
                    Report saved ({lastExportMeta.storageMode})
                  </Text>
                  <Text style={styles.filePathText} selectable>
                    URI: {lastExportMeta.filePath}
                  </Text>
                  <Text style={styles.timestampText}>
                    Exported: {formatTimestamp(lastExportMeta.exportedAt)}
                  </Text>
                </View>
              </View>
            ) : null}

            {localStorageError ? (
              <View style={styles.inlineErrorBox}>
                <Icon source='alert-circle-outline' size={16} color={DELETE_RED} />
                <Text style={styles.inlineErrorText}>{localStorageError}</Text>
              </View>
            ) : null}

            {localPreview ? (
              <View style={styles.previewPanel}>
                <Text style={styles.previewHeading}>Last Exported File Preview</Text>
                <Text style={styles.filePathText} selectable>
                  File Path: {localPreview.filePath}
                </Text>
                <Text style={styles.timestampText}>
                  Storage: {localPreview.storageMode} · Exported: {formatTimestamp(localPreview.exportedAt)}
                </Text>

                <View style={styles.previewSummaryRow}>
                  <Text style={styles.previewSummaryChip}>
                    Orders: {localPreview.report?.totalOrders ?? 0}
                  </Text>
                  <Text style={styles.previewSummaryChip}>
                    In-Progress: {localPreview.report?.inProgressCount ?? 0}
                  </Text>
                  <Text style={styles.previewSummaryChip}>
                    Completed: {localPreview.report?.completedCount ?? 0}
                  </Text>
                  <Text style={styles.previewSummaryChip}>
                    Revenue: {formatCurrency(localPreview.report?.totalRevenue ?? 0)}
                  </Text>
                </View>

                <View style={styles.jsonCodeBox}>
                  <Text style={styles.jsonCodeText} selectable>
                    {JSON.stringify(localPreview.report, null, 2)}
                  </Text>
                </View>
              </View>
            ) : null}
          </Card.Content>
        </Card>
      </ScrollView>

      <Snackbar
        visible={Boolean(snackbarMessage)}
        onDismiss={() => setSnackbarMessage('')}
        duration={3500}
        style={styles.snackbar}
        action={{
          label: 'Dismiss',
          textColor: BEAN_SCENE_COLORS.gold,
          onPress: () => setSnackbarMessage('')
        }}
      >
        {snackbarMessage}
      </Snackbar>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#F7FAFB'
  },
  headerSection: {
    backgroundColor: BEAN_SCENE_COLORS.white,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: BEAN_SCENE_COLORS.lightGrey,
    gap: 10
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  titleBlock: {
    flex: 1,
    minWidth: 0
  },
  screenTitle: {
    fontFamily: BEAN_SCENE_FONTS.light,
    fontSize: 24,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  screenSubtitle: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.midBlue
  },
  offlineNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: BEAN_SCENE_COLORS.paleGold,
    borderWidth: 1,
    borderColor: BEAN_SCENE_COLORS.gold,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  offlineNoticeText: {
    flex: 1,
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  scrollView: {
    flex: 1,
    minWidth: 0
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 92,
    gap: 14
  },
  sectionCard: {
    backgroundColor: BEAN_SCENE_COLORS.white,
    borderColor: BEAN_SCENE_COLORS.lightGrey,
    borderRadius: 10
  },
  exportCard: {
    backgroundColor: BEAN_SCENE_COLORS.white,
    borderColor: BEAN_SCENE_COLORS.midBlue,
    borderRadius: 10
  },
  cardBody: {
    gap: 12
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  sectionTitle: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 16,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  filterInputsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  filterInputCell: {
    flex: 1,
    minWidth: 140
  },
  input: {
    backgroundColor: BEAN_SCENE_COLORS.white
  },
  filterActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10
  },
  activeFilterTag: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.midBlue
  },
  inlineErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FDECEA',
    borderWidth: 1,
    borderColor: '#F5C2C0',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8
  },
  inlineErrorText: {
    flex: 1,
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: DELETE_RED
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FDECEA',
    borderWidth: 1,
    borderColor: '#F5C2C0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  errorBannerText: {
    flex: 1,
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    color: DELETE_RED
  },
  loadingCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 28,
    gap: 10
  },
  loadingText: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 14,
    color: BEAN_SCENE_COLORS.midBlue
  },
  reportBody: {
    gap: 14
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6
  },
  kpiWrapper: {
    paddingHorizontal: 6,
    marginBottom: 12
  },
  kpiHalf: {
    width: '50%'
  },
  kpiQuarter: {
    width: '25%'
  },
  kpiCard: {
    backgroundColor: BEAN_SCENE_COLORS.white,
    borderColor: BEAN_SCENE_COLORS.lightGrey,
    borderRadius: 10
  },
  kpiContent: {
    gap: 8
  },
  kpiTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6
  },
  kpiLabel: {
    flex: 1,
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.midBlue
  },
  kpiValue: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    fontSize: 22
  },
  breakdownRow: {
    gap: 6
  },
  breakdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  breakdownLabel: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 14,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  breakdownMetrics: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.midBlue
  },
  progressTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#E8EFF2',
    overflow: 'hidden'
  },
  progressFillArea: {
    height: '100%',
    borderRadius: 5,
    backgroundColor: BEAN_SCENE_COLORS.lightBlue
  },
  progressFillCategory: {
    height: '100%',
    borderRadius: 5,
    backgroundColor: BEAN_SCENE_COLORS.midBlue
  },
  emptyCategoryText: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.midBlue
  },
  exportDescription: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
    color: BEAN_SCENE_COLORS.midBlue
  },
  exportButtonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  readLocalButton: {
    borderColor: BEAN_SCENE_COLORS.darkBlue
  },
  exportConfirmBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#E8F5E9',
    borderWidth: 1,
    borderColor: '#B7DFB9',
    borderRadius: 8,
    padding: 10
  },
  exportConfirmCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2
  },
  exportConfirmTitle: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: COMPLETED_GREEN
  },
  filePathText: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  timestampText: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.midBlue
  },
  previewPanel: {
    backgroundColor: '#F7FAFB',
    borderWidth: 1,
    borderColor: BEAN_SCENE_COLORS.lightGrey,
    borderRadius: 8,
    padding: 12,
    gap: 8
  },
  previewHeading: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 14,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  previewSummaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  previewSummaryChip: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.darkBlue,
    backgroundColor: BEAN_SCENE_COLORS.paleGold,
    borderColor: BEAN_SCENE_COLORS.darkGold,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3
  },
  jsonCodeBox: {
    backgroundColor: BEAN_SCENE_COLORS.darkBlue,
    borderRadius: 8,
    padding: 12
  },
  jsonCodeText: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    lineHeight: 18,
    color: BEAN_SCENE_COLORS.white
  },
  snackbar: {
    backgroundColor: BEAN_SCENE_COLORS.darkBlue
  }
})
