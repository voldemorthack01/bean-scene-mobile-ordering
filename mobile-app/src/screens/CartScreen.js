import React, { useEffect, useState } from 'react'
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions
} from 'react-native'
import {
  Button,
  Card,
  Dialog,
  Icon,
  IconButton,
  Portal,
  Snackbar,
  Text,
  TextInput
} from 'react-native-paper'
import * as ordersApi from '../api/ordersApi.js'
import SwipeableRow from '../components/SwipeableRow.js'
import { useCart } from '../context/CartContext.js'
import { useNetwork } from '../context/NetworkContext.js'
import { BEAN_SCENE_COLORS, BEAN_SCENE_FONTS } from '../theme/beanSceneTheme.js'
import { RESTAURANT_TABLES } from '../utils/cartUtils.js'

const AREA_OPTIONS = Object.keys(RESTAURANT_TABLES)
const LANDSCAPE_SPLIT_BREAKPOINT = 900
const REMOVE_RED = '#B3261E'

/**
 * Formats a numeric price as a two-decimal AUD currency string.
 *
 * @param {number} amount - Monetary value to format.
 * @returns {string} Formatted currency string such as "$18.50".
 */
function formatPrice (amount) {
  return `$${Number(amount || 0).toFixed(2)}`
}

/**
 * Order builder and cart screen allowing staff to select a dining area and table,
 * adjust line item quantities and dietary/special notes, swipe left to remove items,
 * add general table notes, and submit orders to the live kitchen queue.
 *
 * @param {object} props - Component props.
 * @param {(tabKey: string) => void} [props.onNavigate] - Shell tab navigation callback.
 * @returns {React.JSX.Element} Responsive Cart screen.
 */
export default function CartScreen ({ onNavigate }) {
  const {
    cart,
    itemCount,
    updateItemQuantity,
    updateItemNotes,
    removeItem,
    setTableNumber,
    setOrderNotes,
    clearCart
  } = useCart()
  const { isOffline } = useNetwork()
  const { width } = useWindowDimensions()
  const isLandscapeSplit = width >= LANDSCAPE_SPLIT_BREAKPOINT

  const [selectedArea, setSelectedArea] = useState(cart.area || 'Main')
  const [editingIndex, setEditingIndex] = useState(null)
  const [draftDietaryNotes, setDraftDietaryNotes] = useState('')
  const [draftSpecialRequest, setDraftSpecialRequest] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [snackbarMessage, setSnackbarMessage] = useState('')

  useEffect(() => {
    if (cart.area && AREA_OPTIONS.includes(cart.area)) {
      setSelectedArea(cart.area)
    }
  }, [cart.area])

  const editingItem = editingIndex !== null ? cart.items[editingIndex] || null : null
  const areaTables = RESTAURANT_TABLES[selectedArea] || RESTAURANT_TABLES.Main

  /**
   * Opens the per-item dietary and special request editor dialog.
   *
   * @param {number} index - Zero-based index of the cart line item.
   * @returns {void}
   */
  function handleOpenNotesDialog (index) {
    const targetItem = cart.items[index]
    if (!targetItem) {
      return
    }
    setEditingIndex(index)
    setDraftDietaryNotes(targetItem.dietaryNotes || '')
    setDraftSpecialRequest(targetItem.specialRequest || '')
  }

  /**
   * Closes the item notes editor dialog without saving pending edits.
   *
   * @returns {void}
   */
  function handleCloseNotesDialog () {
    setEditingIndex(null)
    setDraftDietaryNotes('')
    setDraftSpecialRequest('')
  }

  /**
   * Saves dietary and special request notes back to the selected cart line item.
   *
   * @returns {void}
   */
  function handleSaveItemNotes () {
    if (editingIndex === null) {
      return
    }
    updateItemNotes(editingIndex, draftDietaryNotes, draftSpecialRequest)
    handleCloseNotesDialog()
  }

  /**
   * Selects a restaurant table code and clears prior submission validation messages.
   *
   * @param {string} tableCode - Table identifier such as "M4" or "O2".
   * @returns {void}
   */
  function handleSelectTable (tableCode) {
    setTableNumber(tableCode)
    if (submitError) {
      setSubmitError('')
    }
  }

  /**
   * Validates table, item count, and connectivity, then submits the order to the API.
   *
   * @returns {Promise<void>} Resolves once order submission finishes.
   */
  async function handleSubmitOrder () {
    if (isSubmitting || isOffline) {
      return
    }
    if (!cart.tableNumber) {
      setSubmitError('Please select a dining table before submitting this order.')
      return
    }
    if (cart.items.length === 0) {
      setSubmitError('Add at least one menu item before submitting.')
      return
    }

    setIsSubmitting(true)
    setSubmitError('')

    try {
      const submittedTable = cart.tableNumber
      await ordersApi.createOrder({
        tableNumber: submittedTable,
        items: cart.items.map((item) => ({
          menuItemId: item.menuItemId,
          name: item.name,
          unitPrice: Number(item.unitPrice || 0),
          quantity: Number(item.quantity || 1),
          dietaryNotes: String(item.dietaryNotes || '').trim(),
          specialRequest: String(item.specialRequest || '').trim()
        })),
        notes: String(cart.notes || '').trim()
      })

      clearCart()
      setSnackbarMessage(`Order submitted for Table ${submittedTable}!`)
    } catch (err) {
      setSubmitError(err?.message || 'Unable to submit order. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const tablePickerSection = (
    <Card style={styles.sectionCard} mode='outlined'>
      <Card.Content style={styles.sectionCardContent}>
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleGroup}>
            <Icon source='table-furniture' size={22} color={BEAN_SCENE_COLORS.midBlue} />
            <Text style={styles.sectionTitle}>Dining Area & Table</Text>
          </View>
          {cart.tableNumber ? (
            <View style={styles.selectedTableBadge}>
              <Text style={styles.selectedTableBadgeText}>
                {cart.tableNumber} · {cart.area}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.areaSegmentRow}>
          {AREA_OPTIONS.map((area) => {
            const isSelected = selectedArea === area
            return (
              <Pressable
                key={area}
                onPress={() => setSelectedArea(area)}
                style={({ pressed }) => [
                  styles.areaSegmentBtn,
                  isSelected && styles.areaSegmentBtnActive,
                  pressed && styles.pressedOpacity
                ]}
                accessibilityRole='tab'
                accessibilityState={{ selected: isSelected }}
              >
                <Text
                  style={[
                    styles.areaSegmentText,
                    isSelected && styles.areaSegmentTextActive
                  ]}
                >
                  {area}
                </Text>
              </Pressable>
            )
          })}
        </View>

        <View style={styles.tableGrid}>
          {areaTables.map((tableCode) => {
            const isSelected = cart.tableNumber === tableCode
            return (
              <Pressable
                key={tableCode}
                onPress={() => handleSelectTable(tableCode)}
                style={({ pressed }) => [
                  styles.tableButton,
                  isSelected && styles.tableButtonSelected,
                  pressed && styles.pressedOpacity
                ]}
                accessibilityRole='button'
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`Table ${tableCode}`}
              >
                <Text
                  style={[
                    styles.tableButtonText,
                    isSelected && styles.tableButtonTextSelected
                  ]}
                >
                  {tableCode}
                </Text>
              </Pressable>
            )
          })}
        </View>
      </Card.Content>
    </Card>
  )

  const lineItemsSection = (
    <View style={styles.itemsSection}>
      <View style={styles.itemsHeaderRow}>
        <Text style={styles.sectionTitle}>Order Items ({itemCount})</Text>
        <Text style={styles.swipeHintText}>Swipe left on an item to remove</Text>
      </View>

      {cart.items.map((item, index) => {
        const lineSubtotal = Number(item.unitPrice || 0) * Number(item.quantity || 0)
        const hasItemNotes = Boolean(item.dietaryNotes || item.specialRequest)
        const itemKey = `${item.menuItemId || item.name}-${index}`

        return (
          <SwipeableRow
            key={itemKey}
            rightWidth={96}
            containerStyle={styles.swipeContainer}
            renderRightActions={(close) => (
              <Pressable
                onPress={() => {
                  close()
                  removeItem(index)
                }}
                style={({ pressed }) => [
                  styles.swipeRemoveButton,
                  pressed && styles.pressedOpacity
                ]}
                accessibilityRole='button'
                accessibilityLabel={`Remove ${item.name} from order`}
              >
                <Icon source='delete-outline' size={22} color={BEAN_SCENE_COLORS.white} />
                <Text style={styles.swipeRemoveText}>Remove</Text>
              </Pressable>
            )}
          >
            <Card style={styles.itemCard} mode='outlined'>
              <Card.Content style={styles.itemCardContent}>
                <View style={styles.itemTopRow}>
                  <View style={styles.itemTitleBlock}>
                    <Text style={styles.itemName}>{item.name}</Text>
                    <Text style={styles.itemUnitPrice}>
                      {formatPrice(item.unitPrice)} each
                    </Text>
                  </View>

                  <View style={styles.itemRightHeader}>
                    <Text style={styles.itemSubtotal}>{formatPrice(lineSubtotal)}</Text>
                    <IconButton
                      icon='delete-outline'
                      iconColor={REMOVE_RED}
                      size={20}
                      onPress={() => removeItem(index)}
                      style={styles.deleteIconBtn}
                      accessibilityLabel={`Delete ${item.name}`}
                    />
                  </View>
                </View>

                {hasItemNotes ? (
                  <View style={styles.itemNotesHighlight}>
                    {item.dietaryNotes ? (
                      <Text style={styles.itemNotesText}>
                        <Text style={styles.itemNotesLabel}>Dietary: </Text>
                        {item.dietaryNotes}
                      </Text>
                    ) : null}
                    {item.specialRequest ? (
                      <Text style={styles.itemNotesText}>
                        <Text style={styles.itemNotesLabel}>Request: </Text>
                        {item.specialRequest}
                      </Text>
                    ) : null}
                  </View>
                ) : null}

                <View style={styles.itemControlsRow}>
                  <View style={styles.stepperGroup}>
                    <IconButton
                      icon='minus'
                      size={18}
                      iconColor={BEAN_SCENE_COLORS.darkBlue}
                      onPress={() => updateItemQuantity(index, -1)}
                      style={styles.stepperButton}
                      accessibilityLabel={`Decrease quantity of ${item.name}`}
                    />
                    <Text style={styles.quantityValue}>{item.quantity}</Text>
                    <IconButton
                      icon='plus'
                      size={18}
                      iconColor={BEAN_SCENE_COLORS.darkBlue}
                      onPress={() => updateItemQuantity(index, 1)}
                      style={styles.stepperButton}
                      accessibilityLabel={`Increase quantity of ${item.name}`}
                    />
                  </View>

                  <Button
                    mode='outlined'
                    icon='note-edit-outline'
                    onPress={() => handleOpenNotesDialog(index)}
                    textColor={BEAN_SCENE_COLORS.midBlue}
                    style={styles.editNotesBtn}
                    contentStyle={styles.editNotesBtnContent}
                    labelStyle={styles.editNotesBtnLabel}
                  >
                    Edit Notes
                  </Button>
                </View>
              </Card.Content>
            </Card>
          </SwipeableRow>
        )
      })}
    </View>
  )

  const orderNotesAndSummarySection = (
    <View style={styles.summaryStack}>
      <Card style={styles.sectionCard} mode='outlined'>
        <Card.Content style={styles.sectionCardContent}>
          <Text style={styles.sectionTitle}>General Order Notes</Text>
          <TextInput
            mode='outlined'
            multiline
            numberOfLines={3}
            placeholder='Add general table or kitchen timing notes (optional)...'
            value={cart.notes}
            onChangeText={setOrderNotes}
            outlineColor={BEAN_SCENE_COLORS.lightGrey}
            activeOutlineColor={BEAN_SCENE_COLORS.lightBlue}
            textColor={BEAN_SCENE_COLORS.darkBlue}
            style={styles.notesInput}
            accessibilityLabel='General order notes'
          />
        </Card.Content>
      </Card>

      <Card style={styles.summaryCard} mode='outlined'>
        <Card.Content style={styles.summaryContent}>
          <Text style={styles.sectionTitle}>Order Summary</Text>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Selected Table</Text>
            <Text style={styles.summaryValue}>
              {cart.tableNumber ? `${cart.tableNumber} (${cart.area})` : 'Not selected'}
            </Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Items</Text>
            <Text style={styles.summaryValue}>{itemCount}</Text>
          </View>

          <View style={styles.summaryDivider} />

          <View style={styles.summaryRow}>
            <Text style={styles.totalLabel}>Total Price</Text>
            <Text style={styles.totalValue}>{formatPrice(cart.totalPrice)}</Text>
          </View>

          {isOffline ? (
            <View style={styles.offlineNotice}>
              <Icon source='alert-circle-outline' size={20} color={BEAN_SCENE_COLORS.darkBlue} />
              <Text style={styles.offlineNoticeText}>
                You are offline. Submitting orders requires an active network connection.
              </Text>
            </View>
          ) : null}

          {!isOffline && !cart.tableNumber ? (
            <Text style={styles.validationHint}>
              Select a table above to enable order submission.
            </Text>
          ) : null}

          {submitError ? (
            <Text style={styles.errorText}>{submitError}</Text>
          ) : null}

          <Button
            mode='contained'
            icon='clipboard-check-outline'
            onPress={handleSubmitOrder}
            loading={isSubmitting}
            disabled={isSubmitting || isOffline || !cart.tableNumber || cart.items.length === 0}
            buttonColor={BEAN_SCENE_COLORS.lightBlue}
            textColor={BEAN_SCENE_COLORS.white}
            contentStyle={styles.submitBtnContent}
            labelStyle={styles.submitBtnLabel}
            style={styles.submitBtn}
          >
            {isSubmitting ? 'Submitting Order...' : 'Submit Order'}
          </Button>
        </Card.Content>
      </Card>
    </View>
  )

  return (
    <View style={styles.screenRoot}>
      {cart.items.length === 0 ? (
        <View style={styles.emptyStateContainer}>
          <Card style={styles.emptyCard} mode='outlined'>
            <Card.Content style={styles.emptyCardContent}>
              <Icon source='cart-outline' size={52} color={BEAN_SCENE_COLORS.lightBlue} />
              <Text style={styles.emptyTitle}>Your current order is empty</Text>
              <Text style={styles.emptySubtitle}>
                Browse the menu to add dishes and drinks, then choose a table to send the order to the kitchen.
              </Text>
              {onNavigate ? (
                <Button
                  mode='contained'
                  icon='silverware-fork-knife'
                  onPress={() => onNavigate('Menu')}
                  buttonColor={BEAN_SCENE_COLORS.lightBlue}
                  textColor={BEAN_SCENE_COLORS.white}
                  contentStyle={styles.browseBtnContent}
                  labelStyle={styles.browseBtnLabel}
                  style={styles.browseBtn}
                >
                  Browse Menu
                </Button>
              ) : null}
            </Card.Content>
          </Card>
        </View>
      ) : isLandscapeSplit ? (
        <View style={styles.landscapeContainer}>
          <View style={styles.leftColumn}>
            <ScrollView
              contentContainerStyle={styles.columnScrollContent}
              keyboardShouldPersistTaps='handled'
              showsVerticalScrollIndicator={false}
            >
              {tablePickerSection}
              {orderNotesAndSummarySection}
            </ScrollView>
          </View>

          <View style={styles.rightColumn}>
            <ScrollView
              contentContainerStyle={styles.columnScrollContent}
              keyboardShouldPersistTaps='handled'
              showsVerticalScrollIndicator={false}
            >
              {lineItemsSection}
            </ScrollView>
          </View>
        </View>
      ) : (
        <ScrollView
          style={styles.portraitScroll}
          contentContainerStyle={styles.portraitScrollContent}
          keyboardShouldPersistTaps='handled'
        >
          {tablePickerSection}
          {lineItemsSection}
          {orderNotesAndSummarySection}
        </ScrollView>
      )}

      <Portal>
        <Dialog
          visible={editingIndex !== null}
          onDismiss={handleCloseNotesDialog}
          style={styles.dialog}
        >
          <Dialog.Title style={styles.dialogTitle}>Edit Item Notes</Dialog.Title>
          <Dialog.Content>
            <View style={styles.dialogBody}>
              <Text style={styles.dialogItemName}>
                {editingItem?.name || 'Order Item'}
              </Text>
              <TextInput
                mode='outlined'
                label='Dietary Notes (e.g. Gluten Free, No Nuts)'
                value={draftDietaryNotes}
                onChangeText={setDraftDietaryNotes}
                outlineColor={BEAN_SCENE_COLORS.lightGrey}
                activeOutlineColor={BEAN_SCENE_COLORS.lightBlue}
                textColor={BEAN_SCENE_COLORS.darkBlue}
              />
              <TextInput
                mode='outlined'
                label='Special Request (e.g. Sauce on side)'
                value={draftSpecialRequest}
                onChangeText={setDraftSpecialRequest}
                multiline
                numberOfLines={2}
                outlineColor={BEAN_SCENE_COLORS.lightGrey}
                activeOutlineColor={BEAN_SCENE_COLORS.lightBlue}
                textColor={BEAN_SCENE_COLORS.darkBlue}
              />
            </View>
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              onPress={handleCloseNotesDialog}
              textColor={BEAN_SCENE_COLORS.midBlue}
            >
              Cancel
            </Button>
            <Button
              mode='contained'
              onPress={handleSaveItemNotes}
              buttonColor={BEAN_SCENE_COLORS.lightBlue}
              textColor={BEAN_SCENE_COLORS.white}
            >
              Save Notes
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
  emptyStateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24
  },
  emptyCard: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: BEAN_SCENE_COLORS.white,
    borderColor: BEAN_SCENE_COLORS.lightGrey
  },
  emptyCardContent: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 24,
    gap: 12
  },
  emptyTitle: {
    fontFamily: BEAN_SCENE_FONTS.light,
    fontSize: 24,
    lineHeight: 30,
    color: BEAN_SCENE_COLORS.darkBlue,
    textAlign: 'center'
  },
  emptySubtitle: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: BEAN_SCENE_COLORS.midBlue,
    textAlign: 'center'
  },
  browseBtn: {
    marginTop: 6,
    borderRadius: 8
  },
  browseBtnContent: {
    minHeight: 48,
    paddingHorizontal: 14
  },
  browseBtnLabel: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 15
  },
  portraitScroll: {
    flex: 1
  },
  portraitScrollContent: {
    padding: 16,
    gap: 16,
    paddingBottom: 28
  },
  landscapeContainer: {
    flex: 1,
    flexDirection: 'row',
    minWidth: 0,
    minHeight: 0,
    padding: 16,
    gap: 16
  },
  leftColumn: {
    flex: 1,
    minWidth: 0,
    minHeight: 0
  },
  rightColumn: {
    flex: 1.15,
    minWidth: 0,
    minHeight: 0
  },
  columnScrollContent: {
    gap: 16,
    paddingBottom: 24
  },
  sectionCard: {
    backgroundColor: BEAN_SCENE_COLORS.white,
    borderColor: BEAN_SCENE_COLORS.lightGrey
  },
  sectionCardContent: {
    gap: 12
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap'
  },
  sectionTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  sectionTitle: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 17,
    lineHeight: 22,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  selectedTableBadge: {
    backgroundColor: BEAN_SCENE_COLORS.lightBlue,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12
  },
  selectedTableBadgeText: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.white
  },
  areaSegmentRow: {
    flexDirection: 'row',
    gap: 8
  },
  areaSegmentBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BEAN_SCENE_COLORS.lightGrey,
    backgroundColor: BEAN_SCENE_COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8
  },
  areaSegmentBtnActive: {
    backgroundColor: BEAN_SCENE_COLORS.darkBlue,
    borderColor: BEAN_SCENE_COLORS.darkBlue
  },
  areaSegmentText: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 14,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  areaSegmentTextActive: {
    color: BEAN_SCENE_COLORS.white
  },
  tableGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  tableButton: {
    minWidth: 58,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BEAN_SCENE_COLORS.lightGrey,
    backgroundColor: BEAN_SCENE_COLORS.white,
    alignItems: 'center',
    justifyContent: 'center'
  },
  tableButtonSelected: {
    backgroundColor: BEAN_SCENE_COLORS.lightBlue,
    borderColor: BEAN_SCENE_COLORS.lightBlue
  },
  tableButtonText: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 14,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  tableButtonTextSelected: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    color: BEAN_SCENE_COLORS.white
  },
  itemsSection: {
    gap: 12
  },
  itemsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6
  },
  swipeHintText: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.midBlue
  },
  swipeContainer: {
    borderRadius: 8
  },
  swipeRemoveButton: {
    flex: 1,
    backgroundColor: REMOVE_RED,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 12
  },
  swipeRemoveText: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.white
  },
  itemCard: {
    backgroundColor: BEAN_SCENE_COLORS.white,
    borderColor: BEAN_SCENE_COLORS.lightGrey
  },
  itemCardContent: {
    gap: 10
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10
  },
  itemTitleBlock: {
    flex: 1,
    minWidth: 0,
    gap: 2
  },
  itemName: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 16,
    lineHeight: 22,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  itemUnitPrice: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.midBlue
  },
  itemRightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2
  },
  itemSubtotal: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    fontSize: 16,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  deleteIconBtn: {
    margin: 0,
    minWidth: 44,
    minHeight: 44
  },
  itemNotesHighlight: {
    backgroundColor: BEAN_SCENE_COLORS.paleGold,
    borderLeftWidth: 3,
    borderLeftColor: BEAN_SCENE_COLORS.darkGold,
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 4
  },
  itemNotesText: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    lineHeight: 18,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  itemNotesLabel: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  itemControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8
  },
  stepperGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: BEAN_SCENE_COLORS.lightGrey,
    borderRadius: 8,
    backgroundColor: '#F7FAFB'
  },
  stepperButton: {
    margin: 0,
    minWidth: 44,
    minHeight: 44
  },
  quantityValue: {
    minWidth: 28,
    textAlign: 'center',
    fontFamily: BEAN_SCENE_FONTS.bold,
    fontSize: 15,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  editNotesBtn: {
    borderColor: BEAN_SCENE_COLORS.lightBlue,
    borderRadius: 8
  },
  editNotesBtnContent: {
    minHeight: 44
  },
  editNotesBtnLabel: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13
  },
  summaryStack: {
    gap: 16
  },
  notesInput: {
    backgroundColor: BEAN_SCENE_COLORS.white,
    fontSize: 14
  },
  summaryCard: {
    backgroundColor: BEAN_SCENE_COLORS.white,
    borderColor: BEAN_SCENE_COLORS.lightGrey
  },
  summaryContent: {
    gap: 10
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  summaryLabel: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 14,
    color: BEAN_SCENE_COLORS.midBlue
  },
  summaryValue: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 14,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  summaryDivider: {
    height: 1,
    backgroundColor: BEAN_SCENE_COLORS.lightGrey,
    marginVertical: 2
  },
  totalLabel: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    fontSize: 17,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  totalValue: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    fontSize: 19,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  offlineNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: BEAN_SCENE_COLORS.paleGold,
    borderLeftWidth: 3,
    borderLeftColor: BEAN_SCENE_COLORS.darkGold,
    borderRadius: 6,
    padding: 10
  },
  offlineNoticeText: {
    flex: 1,
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    lineHeight: 18,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  validationHint: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.midBlue
  },
  errorText: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: REMOVE_RED
  },
  submitBtn: {
    marginTop: 4,
    borderRadius: 8
  },
  submitBtnContent: {
    minHeight: 48
  },
  submitBtnLabel: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    fontSize: 15
  },
  dialog: {
    backgroundColor: BEAN_SCENE_COLORS.white
  },
  dialogTitle: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  dialogBody: {
    gap: 12
  },
  dialogItemName: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 15,
    color: BEAN_SCENE_COLORS.midBlue
  },
  snackbar: {
    backgroundColor: BEAN_SCENE_COLORS.darkBlue
  },
  pressedOpacity: {
    opacity: 0.78
  }
})
