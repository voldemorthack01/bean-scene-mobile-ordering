import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
  useWindowDimensions
} from 'react-native'
import {
  ActivityIndicator,
  Button,
  Card,
  Dialog,
  Icon,
  IconButton,
  Portal,
  Snackbar,
  Text
} from 'react-native-paper'
import * as ordersApi from '../api/ordersApi.js'
import SwipeableRow from '../components/SwipeableRow.js'
import { useAuth } from '../context/AuthContext.js'
import { useNetwork } from '../context/NetworkContext.js'
import { BEAN_SCENE_COLORS, BEAN_SCENE_FONTS } from '../theme/beanSceneTheme.js'

const LANDSCAPE_BOARD_BREAKPOINT = 840
const COMPLETE_GREEN = '#2E7D32'
const DELETE_RED = '#B3261E'

/**
 * Formats an order creation ISO timestamp into a concise kitchen display string.
 *
 * @param {string|null} isoDate - Order creation timestamp.
 * @returns {string} Formatted local time and date string.
 */
function formatOrderTimestamp (isoDate) {
  if (!isoDate) {
    return 'Just now'
  }
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) {
    return 'Just now'
  }
  const timePart = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const datePart = date.toLocaleDateString([], { day: 'numeric', month: 'short' })
  return `${timePart} · ${datePart}`
}

/**
 * Renders a single kitchen order card with table/area badge, status pill,
 * ordered dishes, highlighted dietary/special requests, and status actions.
 *
 * @param {object} props - Component props.
 * @param {import('../models/OrderModel.js').default} props.order - Hydrated order model.
 * @param {boolean} props.isOffline - Current offline status.
 * @param {boolean} props.isUpdating - Whether a status update is in flight for this order.
 * @param {boolean} props.isManager - Whether the signed-in user has Manager privileges.
 * @param {(order: import('../models/OrderModel.js').default, nextStatus: 'in-progress'|'completed') => void} props.onUpdateStatus - Status change callback.
 * @param {(order: import('../models/OrderModel.js').default) => void} props.onRequestDelete - Delete confirmation trigger.
 * @returns {React.JSX.Element} Kitchen order card wrapped in swipe gesture support when in-progress.
 */
function KitchenOrderCard ({
  order,
  isOffline,
  isUpdating,
  isManager,
  onUpdateStatus,
  onRequestDelete
}) {
  const isInProgress = order.isInProgress()
  const swipeEnabled = isInProgress && !isOffline && !isUpdating

  const cardElement = (
    <Card style={styles.orderCard} mode='outlined'>
      <Card.Content style={styles.orderCardContent}>
        <View style={styles.cardTopRow}>
          <View style={styles.badgeCluster}>
            <View style={styles.tableBadge}>
              <Text style={styles.tableBadgeText}>
                {order.tableNumber}{order.area ? ` · ${order.area}` : ''}
              </Text>
            </View>

            <View
              style={[
                styles.statusPill,
                isInProgress ? styles.statusInProgress : styles.statusCompleted
              ]}
            >
              <Text
                style={[
                  styles.statusPillText,
                  isInProgress ? styles.statusInProgressText : styles.statusCompletedText
                ]}
              >
                {isInProgress ? 'In-Progress' : 'Completed'}
              </Text>
            </View>
          </View>

          <View style={styles.topRightActions}>
            <Text style={styles.orderTotal}>{order.getFormattedTotal()}</Text>
            {isManager ? (
              <IconButton
                icon='delete-outline'
                iconColor={DELETE_RED}
                size={20}
                disabled={isOffline || isUpdating}
                onPress={() => onRequestDelete(order)}
                style={styles.deleteBtn}
                accessibilityLabel={`Delete order for Table ${order.tableNumber}`}
              />
            ) : null}
          </View>
        </View>

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Icon source='clock-outline' size={15} color={BEAN_SCENE_COLORS.midBlue} />
            <Text style={styles.metaText}>{formatOrderTimestamp(order.createdAt)}</Text>
          </View>
          <Text style={styles.metaText}>
            Staff: {order.createdByName || 'Bean Scene Staff'}
          </Text>
        </View>

        <View style={styles.itemsList}>
          {order.items.map((item, idx) => {
            const hasItemNotes = Boolean(item.dietaryNotes || item.specialRequest)
            const lineSubtotal = (Number(item.unitPrice || 0) * Number(item.quantity || 0)).toFixed(2)
            return (
              <View key={`${order.id}-${item.menuItemId || item.name}-${idx}`} style={styles.orderLineBlock}>
                <View style={styles.orderLineRow}>
                  <Text style={styles.orderLineName}>
                    {item.quantity}x {item.name}
                  </Text>
                  <Text style={styles.orderLinePrice}>${lineSubtotal}</Text>
                </View>

                {hasItemNotes ? (
                  <View style={styles.highlightBox}>
                    {item.dietaryNotes ? (
                      <Text style={styles.highlightText}>
                        <Text style={styles.highlightLabel}>Dietary: </Text>
                        {item.dietaryNotes}
                      </Text>
                    ) : null}
                    {item.specialRequest ? (
                      <Text style={styles.highlightText}>
                        <Text style={styles.highlightLabel}>Request: </Text>
                        {item.specialRequest}
                      </Text>
                    ) : null}
                  </View>
                ) : null}
              </View>
            )
          })}
        </View>

        {order.notes ? (
          <View style={styles.highlightBox}>
            <Text style={styles.highlightText}>
              <Text style={styles.highlightLabel}>Order Note: </Text>
              {order.notes}
            </Text>
          </View>
        ) : null}

        <View style={styles.cardFooterRow}>
          {isInProgress ? (
            <Button
              mode='contained'
              icon='check-circle-outline'
              loading={isUpdating}
              disabled={isOffline || isUpdating}
              onPress={() => onUpdateStatus(order, 'completed')}
              buttonColor={BEAN_SCENE_COLORS.lightBlue}
              textColor={BEAN_SCENE_COLORS.white}
              contentStyle={styles.actionBtnContent}
              labelStyle={styles.actionBtnLabel}
              style={styles.completeBtn}
            >
              Mark Completed
            </Button>
          ) : (
            <Button
              mode='outlined'
              icon='undo'
              loading={isUpdating}
              disabled={isOffline || isUpdating}
              onPress={() => onUpdateStatus(order, 'in-progress')}
              textColor={BEAN_SCENE_COLORS.midBlue}
              contentStyle={styles.actionBtnContent}
              labelStyle={styles.actionBtnLabel}
              style={styles.reopenBtn}
            >
              Reopen
            </Button>
          )}
        </View>
      </Card.Content>
    </Card>
  )

  if (!isInProgress) {
    return cardElement
  }

  return (
    <SwipeableRow
      enabled={swipeEnabled}
      rightWidth={102}
      containerStyle={styles.swipeContainer}
      renderRightActions={(close) => (
        <Pressable
          onPress={() => {
            close()
            onUpdateStatus(order, 'completed')
          }}
          style={({ pressed }) => [
            styles.swipeCompleteAction,
            pressed && styles.pressedOpacity
          ]}
          accessibilityRole='button'
          accessibilityLabel={`Complete order for Table ${order.tableNumber}`}
        >
          <Icon source='check-circle-outline' size={24} color={BEAN_SCENE_COLORS.white} />
          <Text style={styles.swipeCompleteText}>Complete</Text>
        </Pressable>
      )}
    >
      {cardElement}
    </SwipeableRow>
  )
}

/**
 * Live kitchen orders queue screen featuring foreground AppState auto-refresh,
 * pull-to-refresh, swipe-left completion on active orders, portrait segmented tabs,
 * and a 2-column landscape kitchen board.
 *
 * @returns {React.JSX.Element} Responsive Orders screen.
 */
export default function OrdersScreen () {
  const { isManager } = useAuth()
  const { isOffline, lastForegroundAt } = useNetwork()
  const { width } = useWindowDimensions()
  const isLandscapeBoard = width >= LANDSCAPE_BOARD_BREAKPOINT

  const [orders, setOrders] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [activePortraitTab, setActivePortraitTab] = useState('in-progress')
  const [updatingOrderIds, setUpdatingOrderIds] = useState({})
  const [orderPendingDelete, setOrderPendingDelete] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [snackbarMessage, setSnackbarMessage] = useState('')

  const isMountedRef = useRef(true)
  const abortControllerRef = useRef(null)
  const prevForegroundAtRef = useRef(lastForegroundAt)

  const fetchOrders = useCallback(async ({ silent = false, showRefreshSpinner = false } = {}) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    const controller = new AbortController()
    abortControllerRef.current = controller

    if (showRefreshSpinner) {
      setIsRefreshing(true)
    } else if (!silent) {
      setIsLoading(true)
    }

    try {
      const fetchedOrders = await ordersApi.getOrders({}, { signal: controller.signal })
      if (!isMountedRef.current || controller.signal.aborted) {
        return
      }
      setOrders(fetchedOrders)
      setLoadError('')
    } catch (err) {
      if (!isMountedRef.current || controller.signal.aborted || err?.name === 'AbortError') {
        return
      }
      setLoadError(err?.message || 'Unable to load kitchen orders.')
    } finally {
      if (isMountedRef.current && abortControllerRef.current === controller) {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    }
  }, [])

  useEffect(() => {
    isMountedRef.current = true
    fetchOrders()

    return () => {
      isMountedRef.current = false
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [fetchOrders])

  useEffect(() => {
    if (lastForegroundAt !== prevForegroundAtRef.current) {
      prevForegroundAtRef.current = lastForegroundAt
      if (!isOffline) {
        fetchOrders({ silent: true })
      }
    }
  }, [lastForegroundAt, isOffline, fetchOrders])

  const { inProgressOrders, completedOrders } = useMemo(() => {
    const active = []
    const completed = []

    orders.forEach((order) => {
      if (order.status === 'completed') {
        completed.push(order)
      } else {
        active.push(order)
      }
    })

    return {
      inProgressOrders: active,
      completedOrders: completed
    }
  }, [orders])

  /**
   * Updates an order's kitchen status and refreshes the live queue.
   *
   * @param {import('../models/OrderModel.js').default} order - Target order model.
   * @param {'in-progress'|'completed'} nextStatus - New order status.
   * @returns {Promise<void>} Resolves once status update and refresh complete.
   */
  const handleUpdateStatus = useCallback(async (order, nextStatus) => {
    if (!order?.id || isOffline || updatingOrderIds[order.id]) {
      return
    }

    setUpdatingOrderIds((prev) => ({ ...prev, [order.id]: true }))
    try {
      const updated = await ordersApi.updateOrder(order.id, { status: nextStatus })
      if (!isMountedRef.current) {
        return
      }
      if (updated) {
        setOrders((prev) => prev.map((entry) => (entry.id === order.id ? updated : entry)))
      }
      setSnackbarMessage(
        nextStatus === 'completed'
          ? `Table ${order.tableNumber} marked completed.`
          : `Table ${order.tableNumber} reopened.`
      )
      await fetchOrders({ silent: true })
    } catch (err) {
      if (isMountedRef.current) {
        setSnackbarMessage(err?.message || 'Unable to update order status.')
      }
    } finally {
      if (isMountedRef.current) {
        setUpdatingOrderIds((prev) => {
          const next = { ...prev }
          delete next[order.id]
          return next
        })
      }
    }
  }, [isOffline, updatingOrderIds, fetchOrders])

  /**
   * Deletes the selected order after Manager confirmation.
   *
   * @returns {Promise<void>} Resolves once deletion completes.
   */
  async function handleConfirmDelete () {
    if (!orderPendingDelete?.id || isDeleting || isOffline) {
      return
    }

    const targetOrder = orderPendingDelete
    setIsDeleting(true)
    try {
      await ordersApi.deleteOrder(targetOrder.id)
      if (!isMountedRef.current) {
        return
      }
      setOrders((prev) => prev.filter((entry) => entry.id !== targetOrder.id))
      setOrderPendingDelete(null)
      setSnackbarMessage(`Deleted order for Table ${targetOrder.tableNumber}.`)
    } catch (err) {
      if (isMountedRef.current) {
        setSnackbarMessage(err?.message || 'Unable to delete order.')
      }
    } finally {
      if (isMountedRef.current) {
        setIsDeleting(false)
      }
    }
  }

  const renderOrderItem = useCallback(({ item }) => (
    <KitchenOrderCard
      order={item}
      isOffline={isOffline}
      isUpdating={Boolean(updatingOrderIds[item.id])}
      isManager={isManager}
      onUpdateStatus={handleUpdateStatus}
      onRequestDelete={setOrderPendingDelete}
    />
  ), [isOffline, updatingOrderIds, isManager, handleUpdateStatus])

  const renderColumnEmpty = (title, message) => (
    <View style={styles.emptyColumn}>
      <Icon source='clipboard-check-outline' size={36} color={BEAN_SCENE_COLORS.midBlue} />
      <Text style={styles.emptyColumnTitle}>{title}</Text>
      <Text style={styles.emptyColumnText}>{message}</Text>
    </View>
  )

  const portraitOrders = activePortraitTab === 'in-progress' ? inProgressOrders : completedOrders

  return (
    <View style={styles.screenRoot}>
      <View style={styles.headerBar}>
        <View style={styles.headerTextGroup}>
          <Text style={styles.headerTitle}>Kitchen Orders</Text>
          <Text style={styles.headerSubtitle}>
            {inProgressOrders.length} active · {completedOrders.length} completed
          </Text>
        </View>

        <IconButton
          icon='refresh'
          iconColor={BEAN_SCENE_COLORS.darkBlue}
          size={24}
          disabled={isLoading || isRefreshing || isOffline}
          onPress={() => fetchOrders({ showRefreshSpinner: true })}
          style={styles.refreshBtn}
          accessibilityLabel='Refresh kitchen orders'
        />
      </View>

      {isOffline ? (
        <View style={styles.offlineNotice}>
          <Icon source='alert-circle-outline' size={18} color={BEAN_SCENE_COLORS.darkBlue} />
          <Text style={styles.offlineNoticeText}>
            Offline — live kitchen updates and status changes are paused until reconnected.
          </Text>
        </View>
      ) : null}

      {isLoading && orders.length === 0 ? (
        <View style={styles.centerState}>
          <ActivityIndicator size='large' color={BEAN_SCENE_COLORS.lightBlue} />
          <Text style={styles.centerStateText}>Loading kitchen queue...</Text>
        </View>
      ) : loadError && orders.length === 0 ? (
        <View style={styles.centerState}>
          <Icon source='alert-circle-outline' size={42} color={BEAN_SCENE_COLORS.midBlue} />
          <Text style={styles.errorTitle}>Unable to Load Orders</Text>
          <Text style={styles.centerStateText}>{loadError}</Text>
          <Button
            mode='contained'
            icon='refresh'
            onPress={() => fetchOrders()}
            buttonColor={BEAN_SCENE_COLORS.lightBlue}
            textColor={BEAN_SCENE_COLORS.white}
            contentStyle={styles.retryBtnContent}
          >
            Retry
          </Button>
        </View>
      ) : isLandscapeBoard ? (
        <View style={styles.boardRow}>
          <View style={styles.boardColumn}>
            <View style={styles.columnHeader}>
              <View style={[styles.columnDot, styles.inProgressDot]} />
              <Text style={styles.columnHeaderTitle}>
                In-Progress ({inProgressOrders.length})
              </Text>
              <Text style={styles.columnHint}>Swipe left to complete</Text>
            </View>

            <FlatList
              style={styles.columnList}
              data={inProgressOrders}
              keyExtractor={(item) => item.id}
              renderItem={renderOrderItem}
              contentContainerStyle={[
                styles.boardListContent,
                inProgressOrders.length === 0 && styles.listContentEmpty
              ]}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={() => fetchOrders({ showRefreshSpinner: true })}
                  colors={[BEAN_SCENE_COLORS.lightBlue]}
                  tintColor={BEAN_SCENE_COLORS.lightBlue}
                />
              }
              ListEmptyComponent={renderColumnEmpty(
                'No Active Orders',
                'New table orders submitted from the Cart screen will appear here.'
              )}
            />
          </View>

          <View style={styles.boardColumn}>
            <View style={styles.columnHeader}>
              <View style={[styles.columnDot, styles.completedDot]} />
              <Text style={styles.columnHeaderTitle}>
                Completed ({completedOrders.length})
              </Text>
            </View>

            <FlatList
              style={styles.columnList}
              data={completedOrders}
              keyExtractor={(item) => item.id}
              renderItem={renderOrderItem}
              contentContainerStyle={[
                styles.boardListContent,
                completedOrders.length === 0 && styles.listContentEmpty
              ]}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={() => fetchOrders({ showRefreshSpinner: true })}
                  colors={[BEAN_SCENE_COLORS.lightBlue]}
                  tintColor={BEAN_SCENE_COLORS.lightBlue}
                />
              }
              ListEmptyComponent={renderColumnEmpty(
                'No Completed Orders',
                'Completed orders will be listed here for reference or reopening.'
              )}
            />
          </View>
        </View>
      ) : (
        <View style={styles.portraitContainer}>
          <View style={styles.portraitTabsRow}>
            <Pressable
              onPress={() => setActivePortraitTab('in-progress')}
              style={({ pressed }) => [
                styles.portraitTabBtn,
                activePortraitTab === 'in-progress' && styles.portraitTabBtnActive,
                pressed && styles.pressedOpacity
              ]}
              accessibilityRole='tab'
              accessibilityState={{ selected: activePortraitTab === 'in-progress' }}
            >
              <Text
                style={[
                  styles.portraitTabText,
                  activePortraitTab === 'in-progress' && styles.portraitTabTextActive
                ]}
              >
                In-Progress ({inProgressOrders.length})
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setActivePortraitTab('completed')}
              style={({ pressed }) => [
                styles.portraitTabBtn,
                activePortraitTab === 'completed' && styles.portraitTabBtnActive,
                pressed && styles.pressedOpacity
              ]}
              accessibilityRole='tab'
              accessibilityState={{ selected: activePortraitTab === 'completed' }}
            >
              <Text
                style={[
                  styles.portraitTabText,
                  activePortraitTab === 'completed' && styles.portraitTabTextActive
                ]}
              >
                Completed ({completedOrders.length})
              </Text>
            </Pressable>
          </View>

          <FlatList
            style={styles.columnList}
            data={portraitOrders}
            keyExtractor={(item) => item.id}
            renderItem={renderOrderItem}
            contentContainerStyle={[
              styles.listContent,
              portraitOrders.length === 0 && styles.listContentEmpty
            ]}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={() => fetchOrders({ showRefreshSpinner: true })}
                colors={[BEAN_SCENE_COLORS.lightBlue]}
                tintColor={BEAN_SCENE_COLORS.lightBlue}
              />
            }
            ListEmptyComponent={renderColumnEmpty(
              activePortraitTab === 'in-progress' ? 'No Active Orders' : 'No Completed Orders',
              activePortraitTab === 'in-progress'
                ? 'Submit an order from the Cart screen or pull down to refresh.'
                : 'Swipe left or tap Mark Completed on active orders to move them here.'
            )}
          />
        </View>
      )}

      <Portal>
        <Dialog
          visible={Boolean(orderPendingDelete)}
          onDismiss={() => setOrderPendingDelete(null)}
          style={styles.dialog}
        >
          <Dialog.Title style={styles.dialogTitle}>Delete Order</Dialog.Title>
          <Dialog.Content>
            <View style={styles.dialogBody}>
              <Text style={styles.dialogMessage}>
                Remove the order for Table {orderPendingDelete?.tableNumber || ''}? This cannot be undone.
              </Text>
            </View>
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              onPress={() => setOrderPendingDelete(null)}
              disabled={isDeleting}
              textColor={BEAN_SCENE_COLORS.midBlue}
            >
              Cancel
            </Button>
            <Button
              mode='contained'
              onPress={handleConfirmDelete}
              loading={isDeleting}
              disabled={isDeleting}
              buttonColor={DELETE_RED}
              textColor={BEAN_SCENE_COLORS.white}
            >
              Delete
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar
        visible={Boolean(snackbarMessage)}
        onDismiss={() => setSnackbarMessage('')}
        duration={3000}
        style={styles.snackbar}
      >
        {snackbarMessage}
      </Snackbar>
    </View>
  )
}

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    backgroundColor: '#F7FAFB'
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: BEAN_SCENE_COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: BEAN_SCENE_COLORS.lightGrey
  },
  headerTextGroup: {
    flex: 1,
    minWidth: 0
  },
  headerTitle: {
    fontFamily: BEAN_SCENE_FONTS.light,
    fontSize: 22,
    lineHeight: 28,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  headerSubtitle: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.midBlue
  },
  refreshBtn: {
    margin: 0,
    minWidth: 48,
    minHeight: 48
  },
  offlineNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: BEAN_SCENE_COLORS.paleGold,
    borderBottomWidth: 1,
    borderBottomColor: BEAN_SCENE_COLORS.darkGold,
    paddingHorizontal: 16,
    paddingVertical: 8
  },
  offlineNoticeText: {
    flex: 1,
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12
  },
  centerStateText: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: BEAN_SCENE_COLORS.midBlue,
    textAlign: 'center'
  },
  errorTitle: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 18,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  retryBtnContent: {
    minHeight: 48,
    paddingHorizontal: 14
  },
  portraitContainer: {
    flex: 1,
    minWidth: 0,
    minHeight: 0
  },
  portraitTabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
    gap: 8
  },
  portraitTabBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BEAN_SCENE_COLORS.lightGrey,
    backgroundColor: BEAN_SCENE_COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10
  },
  portraitTabBtnActive: {
    backgroundColor: BEAN_SCENE_COLORS.darkBlue,
    borderColor: BEAN_SCENE_COLORS.darkBlue
  },
  portraitTabText: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 14,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  portraitTabTextActive: {
    color: BEAN_SCENE_COLORS.white
  },
  boardRow: {
    flex: 1,
    flexDirection: 'row',
    minWidth: 0,
    minHeight: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 16
  },
  boardColumn: {
    flex: 1,
    minWidth: 0,
    minHeight: 0
  },
  columnHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 4,
    paddingBottom: 8
  },
  columnDot: {
    width: 10,
    height: 10,
    borderRadius: 5
  },
  inProgressDot: {
    backgroundColor: BEAN_SCENE_COLORS.gold
  },
  completedDot: {
    backgroundColor: BEAN_SCENE_COLORS.midBlue
  },
  columnHeaderTitle: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 16,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  columnHint: {
    marginLeft: 'auto',
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.midBlue
  },
  columnList: {
    flex: 1,
    minWidth: 0,
    minHeight: 0
  },
  boardListContent: {
    paddingVertical: 10,
    gap: 12,
    paddingBottom: 24
  },
  listContent: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
    paddingBottom: 24
  },
  listContentEmpty: {
    flexGrow: 1,
    justifyContent: 'center'
  },
  emptyColumn: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8
  },
  emptyColumnTitle: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 16,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  emptyColumnText: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
    color: BEAN_SCENE_COLORS.midBlue,
    textAlign: 'center'
  },
  swipeContainer: {
    borderRadius: 8
  },
  swipeCompleteAction: {
    flex: 1,
    backgroundColor: COMPLETE_GREEN,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 10
  },
  swipeCompleteText: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.white
  },
  orderCard: {
    backgroundColor: BEAN_SCENE_COLORS.white,
    borderColor: BEAN_SCENE_COLORS.lightGrey
  },
  orderCardContent: {
    gap: 10
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  badgeCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    flex: 1,
    minWidth: 0
  },
  tableBadge: {
    backgroundColor: BEAN_SCENE_COLORS.darkBlue,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6
  },
  tableBadgeText: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.white
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12
  },
  statusInProgress: {
    backgroundColor: BEAN_SCENE_COLORS.gold
  },
  statusCompleted: {
    backgroundColor: BEAN_SCENE_COLORS.midBlue
  },
  statusPillText: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    fontSize: 13
  },
  statusInProgressText: {
    color: BEAN_SCENE_COLORS.darkBlue
  },
  statusCompletedText: {
    color: BEAN_SCENE_COLORS.white
  },
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2
  },
  orderTotal: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    fontSize: 16,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  deleteBtn: {
    margin: 0,
    minWidth: 44,
    minHeight: 44
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5
  },
  metaText: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.midBlue
  },
  itemsList: {
    borderTopWidth: 1,
    borderTopColor: BEAN_SCENE_COLORS.lightGrey,
    paddingTop: 8,
    gap: 8
  },
  orderLineBlock: {
    gap: 4
  },
  orderLineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8
  },
  orderLineName: {
    flex: 1,
    minWidth: 0,
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 14,
    lineHeight: 20,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  orderLinePrice: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 14,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  highlightBox: {
    backgroundColor: BEAN_SCENE_COLORS.paleGold,
    borderLeftWidth: 3,
    borderLeftColor: BEAN_SCENE_COLORS.darkGold,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 3
  },
  highlightText: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    lineHeight: 18,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  highlightLabel: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  cardFooterRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingTop: 2
  },
  completeBtn: {
    borderRadius: 8
  },
  reopenBtn: {
    borderColor: BEAN_SCENE_COLORS.midBlue,
    borderRadius: 8
  },
  actionBtnContent: {
    minHeight: 44
  },
  actionBtnLabel: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13
  },
  dialog: {
    backgroundColor: BEAN_SCENE_COLORS.white
  },
  dialogTitle: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  dialogBody: {
    gap: 8
  },
  dialogMessage: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  snackbar: {
    backgroundColor: BEAN_SCENE_COLORS.darkBlue
  },
  pressedOpacity: {
    opacity: 0.78
  }
})
