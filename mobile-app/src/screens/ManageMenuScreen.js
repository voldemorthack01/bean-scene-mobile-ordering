import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  FlatList,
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
  Chip,
  Dialog,
  HelperText,
  Icon,
  IconButton,
  Portal,
  SegmentedButtons,
  Snackbar,
  Switch,
  Text,
  TextInput
} from 'react-native-paper'
import * as menuApi from '../api/menuApi.js'
import { useNetwork } from '../context/NetworkContext.js'
import MenuItemModel from '../models/MenuItemModel.js'
import { BEAN_SCENE_COLORS, BEAN_SCENE_FONTS } from '../theme/beanSceneTheme.js'

const DIETARY_FLAG_OPTIONS = [
  'Gluten Free',
  'Vegetarian',
  'Vegan',
  'Dairy Free',
  'Nut Allergen'
]

const SPICE_LEVEL_OPTIONS = ['None', 'Mild', 'Medium', 'Hot']
const LANDSCAPE_COLUMN_BREAKPOINT = 760
const DELETE_RED = '#B3261E'
const AVAILABLE_GREEN = '#2E7D32'

/**
 * Sorts categories by ascending displayOrder and alphabetically by name.
 *
 * @param {Array<Object>} categories - Category DTO list.
 * @returns {Array<Object>} Sorted copy of categories.
 */
function sortCategories (categories) {
  if (!Array.isArray(categories)) {
    return []
  }
  return [...categories].sort((a, b) => {
    const orderDiff = Number(a?.displayOrder ?? 0) - Number(b?.displayOrder ?? 0)
    if (orderDiff !== 0) {
      return orderDiff
    }
    return String(a?.name || '').localeCompare(String(b?.name || ''), undefined, { sensitivity: 'base' })
  })
}

/**
 * Extracts a clean user-facing error message from an ApiError or generic Error.
 *
 * @param {unknown} err - Thrown error object.
 * @param {string} fallback - Default message if none is present.
 * @returns {string} Readable error message.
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
 * Creates initial form state for the Add/Edit Menu Item dialog.
 *
 * @param {import('../models/MenuItemModel.js').default|null} item - Existing item to edit, or null for create.
 * @param {Array<Object>} categories - Available categories for default selection.
 * @returns {Object} Form state object.
 */
function createInitialItemForm (item, categories) {
  if (!item) {
    return {
      name: '',
      description: '',
      price: '',
      categoryId: categories[0]?.id || '',
      photoUrl: '',
      dietaryFlags: [],
      isAvailable: true,
      prepTimeMins: '10',
      spiceLevel: 'None'
    }
  }

  return {
    name: item.name || '',
    description: item.description || '',
    price: item.price !== undefined && item.price !== null ? Number(item.price).toFixed(2) : '',
    categoryId: item.categoryId || categories[0]?.id || '',
    photoUrl: item.photoUrl || '',
    dietaryFlags: Array.isArray(item.dietaryFlags) ? [...item.dietaryFlags] : [],
    isAvailable: Boolean(item.isAvailable),
    prepTimeMins: String(item.metadata?.prepTimeMins ?? 10),
    spiceLevel: item.metadata?.spiceLevel || 'None'
  }
}

/**
 * Creates initial form state for the Add/Edit Category dialog.
 *
 * @param {Object|null} category - Existing category DTO to edit, or null for create.
 * @param {number} nextDisplayOrder - Suggested display order when creating a new category.
 * @returns {Object} Form state object.
 */
function createInitialCategoryForm (category, nextDisplayOrder) {
  if (!category) {
    return {
      name: '',
      description: '',
      displayOrder: String(nextDisplayOrder)
    }
  }

  return {
    name: category.name || '',
    description: category.description || '',
    displayOrder: String(category.displayOrder ?? 0)
  }
}

/**
 * Manager screen providing full CRUD for Menu Items (including live availability toggle)
 * and Menu Categories with conflict handling and offline write guards.
 *
 * @returns {React.JSX.Element} Manage Menu screen.
 */
export default function ManageMenuScreen () {
  const { isOffline } = useNetwork()
  const { width } = useWindowDimensions()
  const numColumns = width >= LANDSCAPE_COLUMN_BREAKPOINT ? 2 : 1

  const [activeTab, setActiveTab] = useState('items')
  const [menuItems, setMenuItems] = useState([])
  const [categories, setCategories] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [togglingItemId, setTogglingItemId] = useState(null)

  const [itemDialogVisible, setItemDialogVisible] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [itemForm, setItemForm] = useState(() => createInitialItemForm(null, []))
  const [itemDialogError, setItemDialogError] = useState('')
  const [isSavingItem, setIsSavingItem] = useState(false)

  const [categoryDialogVisible, setCategoryDialogVisible] = useState(false)
  const [editingCategory, setEditingCategory] = useState(null)
  const [categoryForm, setCategoryForm] = useState(() => createInitialCategoryForm(null, 1))
  const [categoryDialogError, setCategoryDialogError] = useState('')
  const [isSavingCategory, setIsSavingCategory] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteDialogError, setDeleteDialogError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  const [snackbarMessage, setSnackbarMessage] = useState('')
  const activeFetchControllerRef = useRef(null)

  const sortedCategories = useMemo(() => sortCategories(categories), [categories])

  const categoryNameMap = useMemo(() => {
    const map = {}
    for (const category of sortedCategories) {
      map[category.id] = category.name
    }
    return map
  }, [sortedCategories])

  const sortedMenuItems = useMemo(() => {
    return [...menuItems].sort((a, b) =>
      String(a?.name || '').localeCompare(String(b?.name || ''), undefined, { sensitivity: 'base' })
    )
  }, [menuItems])

  /**
   * Loads categories and menu items from the REST API with AbortController cleanup.
   *
   * @param {{ silent?: boolean }} [options={}] - Refresh options.
   * @returns {Promise<void>}
   */
  const fetchMenuData = useCallback(async ({ silent = false } = {}) => {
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
      const [fetchedCategories, fetchedItems] = await Promise.all([
        menuApi.getCategories({ signal: controller.signal }),
        menuApi.getMenuItems({}, { signal: controller.signal })
      ])

      if (!controller.signal.aborted) {
        setCategories(sortCategories(fetchedCategories))
        setMenuItems(fetchedItems)
      }
    } catch (err) {
      if (controller.signal.aborted) {
        return
      }
      setLoadError(extractErrorMessage(err, 'Unable to load menu items and categories.'))
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    }
  }, [])

  useEffect(() => {
    fetchMenuData()
    return () => {
      if (activeFetchControllerRef.current) {
        activeFetchControllerRef.current.abort()
      }
    }
  }, [fetchMenuData])

  /**
   * Opens the Add or Edit Menu Item modal dialog.
   *
   * @param {import('../models/MenuItemModel.js').default|null} [item=null] - Existing item to edit, or null to create.
   * @returns {void}
   */
  function handleOpenItemDialog (item = null) {
    setEditingItem(item)
    setItemForm(createInitialItemForm(item, sortedCategories))
    setItemDialogError('')
    setItemDialogVisible(true)
  }

  /**
   * Closes the Menu Item modal dialog and clears transient validation errors.
   *
   * @returns {void}
   */
  function handleCloseItemDialog () {
    if (isSavingItem) {
      return
    }
    setItemDialogVisible(false)
    setEditingItem(null)
    setItemDialogError('')
  }

  /**
   * Toggles a dietary flag inside the Menu Item form.
   *
   * @param {string} flag - Dietary flag label.
   * @returns {void}
   */
  function handleToggleDietaryFlag (flag) {
    setItemForm((prev) => {
      const exists = prev.dietaryFlags.includes(flag)
      return {
        ...prev,
        dietaryFlags: exists
          ? prev.dietaryFlags.filter((entry) => entry !== flag)
          : [...prev.dietaryFlags, flag]
      }
    })
  }

  /**
   * Validates and submits the Menu Item create or update request.
   *
   * @returns {Promise<void>}
   */
  async function handleSaveMenuItem () {
    if (isOffline) {
      setItemDialogError('Cannot save menu items while offline.')
      return
    }

    const trimmedName = itemForm.name.trim()
    const trimmedDescription = itemForm.description.trim()
    const parsedPrice = Number(itemForm.price)
    const parsedPrepTime = itemForm.prepTimeMins.trim() === '' ? 10 : Number(itemForm.prepTimeMins)

    if (!trimmedName) {
      setItemDialogError('Menu item name is required.')
      return
    }
    if (!trimmedDescription) {
      setItemDialogError('Description (including ingredients) is required.')
      return
    }
    if (itemForm.price.trim() === '' || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setItemDialogError('Price must be a valid number 0.00 or greater.')
      return
    }
    if (!itemForm.categoryId) {
      setItemDialogError('Please select a category for this menu item.')
      return
    }
    if (!Number.isFinite(parsedPrepTime) || parsedPrepTime < 0) {
      setItemDialogError('Prep time must be 0 minutes or greater.')
      return
    }

    const payload = {
      name: trimmedName,
      description: trimmedDescription,
      price: Number(parsedPrice.toFixed(2)),
      categoryId: itemForm.categoryId,
      photoUrl: itemForm.photoUrl.trim(),
      dietaryFlags: itemForm.dietaryFlags,
      isAvailable: Boolean(itemForm.isAvailable),
      metadata: {
        prepTimeMins: Math.round(parsedPrepTime),
        spiceLevel: itemForm.spiceLevel || 'None'
      }
    }

    setIsSavingItem(true)
    setItemDialogError('')

    try {
      if (editingItem) {
        const updated = await menuApi.updateMenuItem(editingItem.id, payload)
        if (updated) {
          setMenuItems((prev) => prev.map((entry) => (entry.id === updated.id ? updated : entry)))
        }
        setSnackbarMessage(`Updated "${trimmedName}".`)
      } else {
        const created = await menuApi.createMenuItem(payload)
        if (created) {
          setMenuItems((prev) => [...prev, created])
        }
        setSnackbarMessage(`Added "${trimmedName}" to menu.`)
      }
      setItemDialogVisible(false)
      setEditingItem(null)
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to save menu item.')
      setItemDialogError(msg)
      setSnackbarMessage(msg)
    } finally {
      setIsSavingItem(false)
    }
  }

  /**
   * Toggles live availability for a menu item via the Switch control.
   *
   * @param {import('../models/MenuItemModel.js').default} item - Target menu item.
   * @returns {Promise<void>}
   */
  async function handleToggleAvailability (item) {
    if (isOffline || togglingItemId === item.id) {
      return
    }

    const nextAvailable = !item.isAvailable
    setTogglingItemId(item.id)

    try {
      const updated = await menuApi.updateMenuItem(item.id, { isAvailable: nextAvailable })
      if (updated) {
        setMenuItems((prev) => prev.map((entry) => (entry.id === item.id ? updated : entry)))
      }
      setSnackbarMessage(
        `"${item.name}" marked as ${nextAvailable ? 'Available' : 'Unavailable'}.`
      )
    } catch (err) {
      setSnackbarMessage(extractErrorMessage(err, `Failed to update "${item.name}".`))
    } finally {
      setTogglingItemId(null)
    }
  }

  /**
   * Opens the Add or Edit Category modal dialog.
   *
   * @param {Object|null} [category=null] - Existing category DTO to edit, or null to create.
   * @returns {void}
   */
  function handleOpenCategoryDialog (category = null) {
    const maxOrder = sortedCategories.reduce(
      (max, entry) => Math.max(max, Number(entry?.displayOrder ?? 0)),
      0
    )
    setEditingCategory(category)
    setCategoryForm(createInitialCategoryForm(category, maxOrder + 1))
    setCategoryDialogError('')
    setCategoryDialogVisible(true)
  }

  /**
   * Closes the Category modal dialog.
   *
   * @returns {void}
   */
  function handleCloseCategoryDialog () {
    if (isSavingCategory) {
      return
    }
    setCategoryDialogVisible(false)
    setEditingCategory(null)
    setCategoryDialogError('')
  }

  /**
   * Validates and submits the Category create or update request.
   *
   * @returns {Promise<void>}
   */
  async function handleSaveCategory () {
    if (isOffline) {
      setCategoryDialogError('Cannot save categories while offline.')
      return
    }

    const trimmedName = categoryForm.name.trim()
    const trimmedDescription = categoryForm.description.trim()
    const parsedOrder = categoryForm.displayOrder.trim() === ''
      ? 0
      : Number(categoryForm.displayOrder)

    if (!trimmedName) {
      setCategoryDialogError('Category name is required.')
      return
    }
    if (!Number.isFinite(parsedOrder) || !Number.isInteger(parsedOrder)) {
      setCategoryDialogError('Display order must be a whole number.')
      return
    }

    const payload = {
      name: trimmedName,
      description: trimmedDescription,
      displayOrder: parsedOrder
    }

    setIsSavingCategory(true)
    setCategoryDialogError('')

    try {
      if (editingCategory) {
        const updated = await menuApi.updateCategory(editingCategory.id, payload)
        if (updated) {
          setCategories((prev) =>
            sortCategories(prev.map((entry) => (entry.id === updated.id ? updated : entry)))
          )
          setMenuItems((prev) =>
            prev.map((entry) =>
              entry.categoryId === updated.id
                ? new MenuItemModel({ ...entry, categoryName: updated.name })
                : entry
            )
          )
        }
        setSnackbarMessage(`Updated category "${trimmedName}".`)
      } else {
        const created = await menuApi.createCategory(payload)
        if (created) {
          setCategories((prev) => sortCategories([...prev, created]))
        }
        setSnackbarMessage(`Created category "${trimmedName}".`)
      }
      setCategoryDialogVisible(false)
      setEditingCategory(null)
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to save category.')
      setCategoryDialogError(msg)
      setSnackbarMessage(msg)
    } finally {
      setIsSavingCategory(false)
    }
  }

  /**
   * Opens the delete confirmation dialog for a menu item or category.
   *
   * @param {'item'|'category'} kind - Entity type to delete.
   * @param {Object} target - MenuItemModel or Category DTO.
   * @returns {void}
   */
  function handleRequestDelete (kind, target) {
    setDeleteTarget({ kind, target })
    setDeleteDialogError('')
  }

  /**
   * Closes the delete confirmation dialog.
   *
   * @returns {void}
   */
  function handleCloseDeleteDialog () {
    if (isDeleting) {
      return
    }
    setDeleteTarget(null)
    setDeleteDialogError('')
  }

  /**
   * Executes the confirmed delete request for either a menu item or category.
   * Displays 409 Conflict messages cleanly if a category still has assigned menu items.
   *
   * @returns {Promise<void>}
   */
  async function handleConfirmDelete () {
    if (!deleteTarget || isOffline) {
      return
    }

    const { kind, target } = deleteTarget
    setIsDeleting(true)
    setDeleteDialogError('')

    try {
      if (kind === 'item') {
        await menuApi.deleteMenuItem(target.id)
        setMenuItems((prev) => prev.filter((entry) => entry.id !== target.id))
        setSnackbarMessage(`Deleted menu item "${target.name}".`)
      } else {
        await menuApi.deleteCategory(target.id)
        setCategories((prev) => prev.filter((entry) => entry.id !== target.id))
        setSnackbarMessage(`Deleted category "${target.name}".`)
      }
      setDeleteTarget(null)
    } catch (err) {
      const msg = extractErrorMessage(
        err,
        kind === 'category' ? 'Unable to delete category.' : 'Unable to delete menu item.'
      )
      setDeleteDialogError(msg)
      setSnackbarMessage(msg)
    } finally {
      setIsDeleting(false)
    }
  }

  /**
   * Renders a single menu item management card with availability switch and edit/delete actions.
   *
   * @param {{ item: import('../models/MenuItemModel.js').default }} info - FlatList item wrapper.
   * @returns {React.JSX.Element} Menu item card.
   */
  function renderMenuItem ({ item }) {
    const categoryLabel = item.categoryName || categoryNameMap[item.categoryId] || 'Uncategorised'
    const isToggling = togglingItemId === item.id
    const prepTimeMins = item.metadata?.prepTimeMins ?? 10
    const spiceLevel = item.metadata?.spiceLevel || 'None'

    return (
      <View style={numColumns > 1 ? styles.gridCell : styles.fullCell}>
        <Card style={styles.itemCard} mode='outlined'>
          <Card.Content style={styles.cardContent}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardTitleBlock}>
                <Text style={styles.itemTitle} numberOfLines={2}>
                  {item.name}
                </Text>
                <View style={styles.categoryBadge}>
                  <Icon source='tag-outline' size={13} color={BEAN_SCENE_COLORS.midBlue} />
                  <Text style={styles.categoryBadgeText}>{categoryLabel}</Text>
                </View>
              </View>
              <Text style={styles.priceText}>{item.getFormattedPrice()}</Text>
            </View>

            {item.description ? (
              <Text style={styles.descriptionText} numberOfLines={2}>
                {item.description}
              </Text>
            ) : null}

            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Icon source='clock-outline' size={14} color={BEAN_SCENE_COLORS.midBlue} />
                <Text style={styles.metaText}>{prepTimeMins} min prep</Text>
              </View>
              {spiceLevel !== 'None' ? (
                <Text style={styles.metaText}>Spice: {spiceLevel}</Text>
              ) : null}
            </View>

            {item.dietaryFlags.length > 0 ? (
              <View style={styles.flagsRow}>
                {item.dietaryFlags.map((flag) => (
                  <View key={flag} style={styles.dietaryPill}>
                    <Text style={styles.dietaryPillText}>{flag}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            <View style={styles.cardFooterRow}>
              <View style={styles.availabilityRow}>
                <Switch
                  value={item.isAvailable}
                  onValueChange={() => handleToggleAvailability(item)}
                  disabled={isOffline || isToggling}
                  color={BEAN_SCENE_COLORS.lightBlue}
                  accessibilityLabel={`Toggle availability for ${item.name}`}
                />
                <Text
                  style={[
                    styles.availabilityLabel,
                    item.isAvailable ? styles.availableText : styles.unavailableText
                  ]}
                >
                  {item.isAvailable ? 'Available' : 'Unavailable'}
                </Text>
              </View>

              <View style={styles.actionIconsRow}>
                <IconButton
                  icon='pencil-outline'
                  iconColor={BEAN_SCENE_COLORS.midBlue}
                  size={20}
                  disabled={isOffline}
                  onPress={() => handleOpenItemDialog(item)}
                  accessibilityLabel={`Edit ${item.name}`}
                />
                <IconButton
                  icon='delete-outline'
                  iconColor={DELETE_RED}
                  size={20}
                  disabled={isOffline}
                  onPress={() => handleRequestDelete('item', item)}
                  accessibilityLabel={`Delete ${item.name}`}
                />
              </View>
            </View>
          </Card.Content>
        </Card>
      </View>
    )
  }

  /**
   * Renders a single category card sorted by displayOrder.
   *
   * @param {{ item: Object }} info - FlatList item wrapper.
   * @returns {React.JSX.Element} Category card.
   */
  function renderCategoryItem ({ item }) {
    return (
      <View style={numColumns > 1 ? styles.gridCell : styles.fullCell}>
        <Card style={styles.itemCard} mode='outlined'>
          <Card.Content style={styles.cardContent}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardTitleBlock}>
                <Text style={styles.itemTitle}>{item.name}</Text>
                <View style={styles.orderBadge}>
                  <Text style={styles.orderBadgeText}>Display Order: {item.displayOrder ?? 0}</Text>
                </View>
              </View>

              <View style={styles.actionIconsRow}>
                <IconButton
                  icon='pencil-outline'
                  iconColor={BEAN_SCENE_COLORS.midBlue}
                  size={20}
                  disabled={isOffline}
                  onPress={() => handleOpenCategoryDialog(item)}
                  accessibilityLabel={`Edit category ${item.name}`}
                />
                <IconButton
                  icon='delete-outline'
                  iconColor={DELETE_RED}
                  size={20}
                  disabled={isOffline}
                  onPress={() => handleRequestDelete('category', item)}
                  accessibilityLabel={`Delete category ${item.name}`}
                />
              </View>
            </View>

            <Text style={styles.descriptionText}>
              {item.description || 'No description provided.'}
            </Text>
          </Card.Content>
        </Card>
      </View>
    )
  }

  const isItemsTab = activeTab === 'items'

  return (
    <View style={styles.container}>
      <View style={styles.headerSection}>
        <View style={styles.headerTopRow}>
          <View style={styles.titleBlock}>
            <Text style={styles.screenTitle}>Manage Menu</Text>
            <Text style={styles.screenSubtitle}>
              {isItemsTab
                ? `${sortedMenuItems.length} menu item${sortedMenuItems.length === 1 ? '' : 's'}`
                : `${sortedCategories.length} categor${sortedCategories.length === 1 ? 'y' : 'ies'}`}
            </Text>
          </View>

          <View style={styles.headerActions}>
            <IconButton
              icon='refresh'
              iconColor={BEAN_SCENE_COLORS.midBlue}
              size={22}
              disabled={isLoading || isRefreshing}
              onPress={() => fetchMenuData({ silent: true })}
              accessibilityLabel='Refresh menu data'
            />
            <Button
              mode='contained'
              icon='plus'
              buttonColor={BEAN_SCENE_COLORS.lightBlue}
              textColor={BEAN_SCENE_COLORS.white}
              disabled={isOffline || (isItemsTab && sortedCategories.length === 0)}
              onPress={() => (isItemsTab ? handleOpenItemDialog(null) : handleOpenCategoryDialog(null))}
              style={styles.addButton}
              labelStyle={styles.addButtonLabel}
            >
              {isItemsTab ? 'Add Item' : 'Add Category'}
            </Button>
          </View>
        </View>

        <SegmentedButtons
          value={activeTab}
          onValueChange={setActiveTab}
          buttons={[
            {
              value: 'items',
              label: 'Menu Items',
              icon: 'silverware-fork-knife',
              checkedColor: BEAN_SCENE_COLORS.white,
              uncheckedColor: BEAN_SCENE_COLORS.darkBlue,
              style: activeTab === 'items' ? styles.segmentActive : styles.segmentInactive
            },
            {
              value: 'categories',
              label: 'Categories',
              icon: 'tag-outline',
              checkedColor: BEAN_SCENE_COLORS.white,
              uncheckedColor: BEAN_SCENE_COLORS.darkBlue,
              style: activeTab === 'categories' ? styles.segmentActive : styles.segmentInactive
            }
          ]}
          style={styles.segmentedButtons}
        />

        {isOffline ? (
          <View style={styles.offlineNotice}>
            <Icon source='alert-circle-outline' size={18} color={BEAN_SCENE_COLORS.darkBlue} />
            <Text style={styles.offlineNoticeText}>
              Offline mode: creating, editing, deleting, and toggling items are disabled until connection returns.
            </Text>
          </View>
        ) : null}

        {loadError ? (
          <View style={styles.errorBanner}>
            <Icon source='alert-circle-outline' size={18} color={DELETE_RED} />
            <Text style={styles.errorBannerText}>{loadError}</Text>
          </View>
        ) : null}
      </View>

      {isLoading && !isRefreshing ? (
        <View style={styles.centeredState}>
          <ActivityIndicator size='large' color={BEAN_SCENE_COLORS.lightBlue} />
          <Text style={styles.loadingText}>Loading menu catalog...</Text>
        </View>
      ) : (
        <FlatList
          key={`${activeTab}-${numColumns}`}
          data={isItemsTab ? sortedMenuItems : sortedCategories}
          keyExtractor={(entry) => entry.id}
          numColumns={numColumns}
          renderItem={isItemsTab ? renderMenuItem : renderCategoryItem}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          columnWrapperStyle={numColumns > 1 ? styles.columnWrapper : undefined}
          removeClippedSubviews={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => fetchMenuData({ silent: true })}
              colors={[BEAN_SCENE_COLORS.lightBlue]}
              tintColor={BEAN_SCENE_COLORS.lightBlue}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Icon
                source={isItemsTab ? 'silverware-fork-knife' : 'tag-outline'}
                size={40}
                color={BEAN_SCENE_COLORS.midBlue}
              />
              <Text style={styles.emptyTitle}>
                {isItemsTab ? 'No Menu Items Yet' : 'No Categories Yet'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {isItemsTab
                  ? 'Tap "Add Item" to publish a dish to the restaurant menu.'
                  : 'Tap "Add Category" to organise your menu sections.'}
              </Text>
            </View>
          }
        />
      )}

      <Portal>
        {itemDialogVisible ? (
          <Dialog
            visible={itemDialogVisible}
            onDismiss={handleCloseItemDialog}
            style={styles.dialog}
          >
            <Dialog.Title style={styles.dialogTitle}>
              {editingItem ? 'Edit Menu Item' : 'Add Menu Item'}
            </Dialog.Title>
            <Dialog.ScrollArea style={styles.dialogScrollArea}>
              <ScrollView
                style={styles.dialogScrollView}
                contentContainerStyle={styles.dialogScrollContent}
                removeClippedSubviews={false}
                keyboardShouldPersistTaps='handled'
              >
                <View style={styles.dialogFormBody}>
                  {itemDialogError ? (
                    <View style={styles.dialogErrorBox}>
                      <Icon source='alert-circle-outline' size={18} color={DELETE_RED} />
                      <Text style={styles.dialogErrorText}>{itemDialogError}</Text>
                    </View>
                  ) : null}

                  <TextInput
                    label='Dish Name *'
                    value={itemForm.name}
                    onChangeText={(value) => setItemForm((prev) => ({ ...prev, name: value }))}
                    mode='outlined'
                    disabled={isSavingItem}
                    outlineColor={BEAN_SCENE_COLORS.lightGrey}
                    activeOutlineColor={BEAN_SCENE_COLORS.lightBlue}
                    style={styles.input}
                  />

                  <TextInput
                    label='Description & Ingredients *'
                    value={itemForm.description}
                    onChangeText={(value) => setItemForm((prev) => ({ ...prev, description: value }))}
                    mode='outlined'
                    multiline
                    numberOfLines={3}
                    disabled={isSavingItem}
                    outlineColor={BEAN_SCENE_COLORS.lightGrey}
                    activeOutlineColor={BEAN_SCENE_COLORS.lightBlue}
                    style={styles.input}
                  />

                  <View style={styles.twoInputRow}>
                    <View style={styles.halfInputWrapper}>
                      <TextInput
                        label='Price ($) *'
                        value={itemForm.price}
                        onChangeText={(value) => setItemForm((prev) => ({ ...prev, price: value }))}
                        mode='outlined'
                        keyboardType='decimal-pad'
                        disabled={isSavingItem}
                        outlineColor={BEAN_SCENE_COLORS.lightGrey}
                        activeOutlineColor={BEAN_SCENE_COLORS.lightBlue}
                        style={styles.input}
                      />
                    </View>
                    <View style={styles.halfInputWrapper}>
                      <TextInput
                        label='Prep Time (mins)'
                        value={itemForm.prepTimeMins}
                        onChangeText={(value) => setItemForm((prev) => ({ ...prev, prepTimeMins: value }))}
                        mode='outlined'
                        keyboardType='number-pad'
                        disabled={isSavingItem}
                        outlineColor={BEAN_SCENE_COLORS.lightGrey}
                        activeOutlineColor={BEAN_SCENE_COLORS.lightBlue}
                        style={styles.input}
                      />
                    </View>
                  </View>

                  <Text style={styles.fieldLabel}>Category *</Text>
                  <View style={styles.chipGroup}>
                    {sortedCategories.map((category) => {
                      const selected = itemForm.categoryId === category.id
                      return (
                        <Chip
                          key={category.id}
                          selected={selected}
                          onPress={() => setItemForm((prev) => ({ ...prev, categoryId: category.id }))}
                          style={[styles.selectorChip, selected && styles.selectorChipSelected]}
                          textStyle={[
                            styles.selectorChipText,
                            selected && styles.selectorChipTextSelected
                          ]}
                        >
                          {category.name}
                        </Chip>
                      )
                    })}
                  </View>

                  <Text style={styles.fieldLabel}>Dietary & Allergen Flags</Text>
                  <View style={styles.chipGroup}>
                    {DIETARY_FLAG_OPTIONS.map((flag) => {
                      const selected = itemForm.dietaryFlags.includes(flag)
                      return (
                        <Chip
                          key={flag}
                          selected={selected}
                          onPress={() => handleToggleDietaryFlag(flag)}
                          style={[styles.selectorChip, selected && styles.dietaryChipSelected]}
                          textStyle={styles.selectorChipText}
                        >
                          {flag}
                        </Chip>
                      )
                    })}
                  </View>

                  <Text style={styles.fieldLabel}>Spice Level</Text>
                  <View style={styles.chipGroup}>
                    {SPICE_LEVEL_OPTIONS.map((level) => {
                      const selected = itemForm.spiceLevel === level
                      return (
                        <Chip
                          key={level}
                          selected={selected}
                          onPress={() => setItemForm((prev) => ({ ...prev, spiceLevel: level }))}
                          style={[styles.selectorChip, selected && styles.selectorChipSelected]}
                          textStyle={[
                            styles.selectorChipText,
                            selected && styles.selectorChipTextSelected
                          ]}
                        >
                          {level}
                        </Chip>
                      )
                    })}
                  </View>

                  <TextInput
                    label='Photo URL (optional)'
                    value={itemForm.photoUrl}
                    onChangeText={(value) => setItemForm((prev) => ({ ...prev, photoUrl: value }))}
                    mode='outlined'
                    autoCapitalize='none'
                    keyboardType='url'
                    disabled={isSavingItem}
                    outlineColor={BEAN_SCENE_COLORS.lightGrey}
                    activeOutlineColor={BEAN_SCENE_COLORS.lightBlue}
                    style={styles.input}
                  />

                  <View style={styles.switchFieldRow}>
                    <View style={styles.switchFieldCopy}>
                      <Text style={styles.switchFieldTitle}>Available for Ordering</Text>
                      <Text style={styles.switchFieldHint}>
                        Unavailable dishes remain hidden or disabled for staff.
                      </Text>
                    </View>
                    <Switch
                      value={itemForm.isAvailable}
                      onValueChange={(value) => setItemForm((prev) => ({ ...prev, isAvailable: value }))}
                      disabled={isSavingItem}
                      color={BEAN_SCENE_COLORS.lightBlue}
                    />
                  </View>
                </View>
              </ScrollView>
            </Dialog.ScrollArea>
            <Dialog.Actions>
              <View style={styles.dialogActionsRow}>
                <Button
                  onPress={handleCloseItemDialog}
                  disabled={isSavingItem}
                  textColor={BEAN_SCENE_COLORS.midBlue}
                >
                  Cancel
                </Button>
                <Button
                  mode='contained'
                  onPress={handleSaveMenuItem}
                  loading={isSavingItem}
                  disabled={isSavingItem || isOffline}
                  buttonColor={BEAN_SCENE_COLORS.lightBlue}
                  textColor={BEAN_SCENE_COLORS.white}
                >
                  {editingItem ? 'Save Changes' : 'Create Item'}
                </Button>
              </View>
            </Dialog.Actions>
          </Dialog>
        ) : null}

        {categoryDialogVisible ? (
          <Dialog
            visible={categoryDialogVisible}
            onDismiss={handleCloseCategoryDialog}
            style={styles.dialog}
          >
            <Dialog.Title style={styles.dialogTitle}>
              {editingCategory ? 'Edit Category' : 'Add Category'}
            </Dialog.Title>
            <Dialog.Content>
              <View style={styles.dialogFormBody}>
                {categoryDialogError ? (
                  <View style={styles.dialogErrorBox}>
                    <Icon source='alert-circle-outline' size={18} color={DELETE_RED} />
                    <Text style={styles.dialogErrorText}>{categoryDialogError}</Text>
                  </View>
                ) : null}

                <TextInput
                  label='Category Name *'
                  value={categoryForm.name}
                  onChangeText={(value) => setCategoryForm((prev) => ({ ...prev, name: value }))}
                  mode='outlined'
                  disabled={isSavingCategory}
                  outlineColor={BEAN_SCENE_COLORS.lightGrey}
                  activeOutlineColor={BEAN_SCENE_COLORS.lightBlue}
                  style={styles.input}
                />

                <TextInput
                  label='Description'
                  value={categoryForm.description}
                  onChangeText={(value) => setCategoryForm((prev) => ({ ...prev, description: value }))}
                  mode='outlined'
                  multiline
                  numberOfLines={2}
                  disabled={isSavingCategory}
                  outlineColor={BEAN_SCENE_COLORS.lightGrey}
                  activeOutlineColor={BEAN_SCENE_COLORS.lightBlue}
                  style={styles.input}
                />

                <TextInput
                  label='Display Order'
                  value={categoryForm.displayOrder}
                  onChangeText={(value) => setCategoryForm((prev) => ({ ...prev, displayOrder: value }))}
                  mode='outlined'
                  keyboardType='number-pad'
                  disabled={isSavingCategory}
                  outlineColor={BEAN_SCENE_COLORS.lightGrey}
                  activeOutlineColor={BEAN_SCENE_COLORS.lightBlue}
                  style={styles.input}
                />
                <HelperText type='info' style={styles.helperText}>
                  Lower numbers appear first in the staff menu filter bar.
                </HelperText>
              </View>
            </Dialog.Content>
            <Dialog.Actions>
              <View style={styles.dialogActionsRow}>
                <Button
                  onPress={handleCloseCategoryDialog}
                  disabled={isSavingCategory}
                  textColor={BEAN_SCENE_COLORS.midBlue}
                >
                  Cancel
                </Button>
                <Button
                  mode='contained'
                  onPress={handleSaveCategory}
                  loading={isSavingCategory}
                  disabled={isSavingCategory || isOffline}
                  buttonColor={BEAN_SCENE_COLORS.lightBlue}
                  textColor={BEAN_SCENE_COLORS.white}
                >
                  {editingCategory ? 'Save Changes' : 'Create Category'}
                </Button>
              </View>
            </Dialog.Actions>
          </Dialog>
        ) : null}

        {deleteTarget ? (
          <Dialog
            visible={Boolean(deleteTarget)}
            onDismiss={handleCloseDeleteDialog}
            style={styles.dialog}
          >
            <Dialog.Title style={styles.dialogTitle}>
              {deleteTarget.kind === 'item' ? 'Delete Menu Item?' : 'Delete Category?'}
            </Dialog.Title>
            <Dialog.Content>
              <View style={styles.dialogFormBody}>
                <Text style={styles.deleteConfirmText}>
                  Are you sure you want to delete "{deleteTarget.target?.name}"? This action cannot be undone.
                </Text>
                {deleteDialogError ? (
                  <View style={styles.dialogErrorBox}>
                    <Icon source='alert-circle-outline' size={18} color={DELETE_RED} />
                    <Text style={styles.dialogErrorText}>{deleteDialogError}</Text>
                  </View>
                ) : null}
              </View>
            </Dialog.Content>
            <Dialog.Actions>
              <View style={styles.dialogActionsRow}>
                <Button
                  onPress={handleCloseDeleteDialog}
                  disabled={isDeleting}
                  textColor={BEAN_SCENE_COLORS.midBlue}
                >
                  Cancel
                </Button>
                <Button
                  mode='contained'
                  onPress={handleConfirmDelete}
                  loading={isDeleting}
                  disabled={isDeleting || isOffline}
                  buttonColor={DELETE_RED}
                  textColor={BEAN_SCENE_COLORS.white}
                >
                  Delete
                </Button>
              </View>
            </Dialog.Actions>
          </Dialog>
        ) : null}
      </Portal>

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
    gap: 12
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10
  },
  titleBlock: {
    flexShrink: 1,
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  addButton: {
    borderRadius: 8
  },
  addButtonLabel: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13
  },
  segmentedButtons: {
    alignSelf: 'stretch'
  },
  segmentActive: {
    backgroundColor: BEAN_SCENE_COLORS.darkBlue
  },
  segmentInactive: {
    backgroundColor: BEAN_SCENE_COLORS.white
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
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FDECEA',
    borderWidth: 1,
    borderColor: '#F5C2C0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  errorBannerText: {
    flex: 1,
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    color: DELETE_RED
  },
  centeredState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    padding: 24
  },
  loadingText: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 14,
    color: BEAN_SCENE_COLORS.midBlue
  },
  list: {
    flex: 1,
    minWidth: 0
  },
  listContent: {
    padding: 16,
    paddingBottom: 92,
    gap: 12
  },
  columnWrapper: {
    gap: 12
  },
  fullCell: {
    width: '100%'
  },
  gridCell: {
    flex: 1,
    minWidth: 0
  },
  itemCard: {
    backgroundColor: BEAN_SCENE_COLORS.white,
    borderColor: BEAN_SCENE_COLORS.lightGrey,
    borderRadius: 10
  },
  cardContent: {
    gap: 8
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10
  },
  cardTitleBlock: {
    flex: 1,
    minWidth: 0,
    gap: 4
  },
  itemTitle: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 16,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    backgroundColor: '#EAF3F6',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2
  },
  categoryBadgeText: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.midBlue
  },
  orderBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#EAF3F6',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2
  },
  orderBadgeText: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.midBlue
  },
  priceText: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    fontSize: 16,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  descriptionText: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
    color: BEAN_SCENE_COLORS.midBlue
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  metaText: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.midBlue
  },
  flagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6
  },
  dietaryPill: {
    backgroundColor: BEAN_SCENE_COLORS.paleGold,
    borderColor: BEAN_SCENE_COLORS.darkGold,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2
  },
  dietaryPillText: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  cardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: BEAN_SCENE_COLORS.lightGrey,
    paddingTop: 8,
    marginTop: 4
  },
  availabilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  availabilityLabel: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13
  },
  availableText: {
    color: AVAILABLE_GREEN
  },
  unavailableText: {
    color: DELETE_RED
  },
  actionIconsRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
    gap: 8
  },
  emptyTitle: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 17,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  emptySubtitle: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 14,
    color: BEAN_SCENE_COLORS.midBlue,
    textAlign: 'center'
  },
  dialog: {
    backgroundColor: BEAN_SCENE_COLORS.white,
    maxWidth: 560,
    width: '92%',
    alignSelf: 'center'
  },
  dialogTitle: {
    fontFamily: BEAN_SCENE_FONTS.light,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  dialogScrollArea: {
    maxHeight: 440,
    paddingHorizontal: 0
  },
  dialogScrollView: {
    flexGrow: 0,
    minWidth: 0
  },
  dialogScrollContent: {
    paddingHorizontal: 20,
    paddingVertical: 8
  },
  dialogFormBody: {
    gap: 10
  },
  dialogErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FDECEA',
    borderWidth: 1,
    borderColor: '#F5C2C0',
    borderRadius: 8,
    padding: 10
  },
  dialogErrorText: {
    flex: 1,
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: DELETE_RED
  },
  input: {
    backgroundColor: BEAN_SCENE_COLORS.white
  },
  twoInputRow: {
    flexDirection: 'row',
    gap: 10
  },
  halfInputWrapper: {
    flex: 1,
    minWidth: 0
  },
  fieldLabel: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.darkBlue,
    marginTop: 4
  },
  chipGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  selectorChip: {
    backgroundColor: '#F0F5F7',
    borderColor: BEAN_SCENE_COLORS.lightGrey,
    borderWidth: 1
  },
  selectorChipSelected: {
    backgroundColor: BEAN_SCENE_COLORS.lightBlue,
    borderColor: BEAN_SCENE_COLORS.lightBlue
  },
  dietaryChipSelected: {
    backgroundColor: BEAN_SCENE_COLORS.paleGold,
    borderColor: BEAN_SCENE_COLORS.darkGold
  },
  selectorChipText: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  selectorChipTextSelected: {
    color: BEAN_SCENE_COLORS.white
  },
  switchFieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: '#F7FAFB',
    borderWidth: 1,
    borderColor: BEAN_SCENE_COLORS.lightGrey,
    borderRadius: 8,
    padding: 12,
    marginTop: 4
  },
  switchFieldCopy: {
    flex: 1,
    minWidth: 0
  },
  switchFieldTitle: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 14,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  switchFieldHint: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.midBlue
  },
  helperText: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.midBlue,
    paddingHorizontal: 0
  },
  deleteConfirmText: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  dialogActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  snackbar: {
    backgroundColor: BEAN_SCENE_COLORS.darkBlue
  }
})
