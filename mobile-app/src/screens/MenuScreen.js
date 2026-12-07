import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  FlatList,
  Image,
  Pressable,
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
  Icon,
  Portal,
  Searchbar,
  Snackbar,
  Text
} from 'react-native-paper'
import * as menuApi from '../api/menuApi.js'
import * as authStorage from '../auth/authStorage.js'
import { useCart } from '../context/CartContext.js'
import { useNetwork } from '../context/NetworkContext.js'
import MenuItemModel from '../models/MenuItemModel.js'
import { BEAN_SCENE_COLORS, BEAN_SCENE_FONTS } from '../theme/beanSceneTheme.js'
import {
  binarySearchMenuItemByName,
  normalizeText,
  sortMenuItemsByName
} from '../utils/menuAlgorithms.js'

const DIETARY_BADGE_MAP = {
  'gluten free': 'GF',
  vegetarian: 'V',
  vegan: 'VG',
  'dairy free': 'DF',
  'nut allergen': 'NUT'
}

/**
 * Formats a dietary flag label into a compact badge code for menu cards.
 *
 * @param {string} flag - Full dietary or allergen label.
 * @returns {string} Short badge label such as "GF", "V", or "VG".
 */
function formatDietaryBadge (flag) {
  return DIETARY_BADGE_MAP[normalizeText(flag)] || String(flag || '')
}

/**
 * Sorts category DTOs by ascending `displayOrder`.
 *
 * @param {Array<Object>} categories - Raw category DTO list.
 * @returns {Array<Object>} New sorted array of categories.
 */
function sortCategoriesByOrder (categories) {
  if (!Array.isArray(categories)) {
    return []
  }
  return [...categories].sort((a, b) => Number(a?.displayOrder ?? 0) - Number(b?.displayOrder ?? 0))
}

/**
 * Formats an ISO timestamp string for the offline cache status notice.
 *
 * @param {string|null} isoTimestamp - Cached ISO date string.
 * @returns {string} Human-readable local date/time string or empty string.
 */
function formatCachedTimestamp (isoTimestamp) {
  if (!isoTimestamp) {
    return ''
  }
  const date = new Date(isoTimestamp)
  if (Number.isNaN(date.getTime())) {
    return ''
  }
  return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
}

/**
 * Renders a single Bean Scene menu item card with image banner, dietary badges,
 * long-press detail trigger, and quick-add action.
 *
 * @param {object} props - Component props.
 * @param {MenuItemModel} props.item - Hydrated menu item model.
 * @param {string} props.categoryLabel - Resolved category name.
 * @param {(item: MenuItemModel) => void} props.onAdd - Quick-add callback.
 * @param {(item: MenuItemModel) => void} props.onOpenDetails - Detail modal trigger.
 * @returns {React.JSX.Element} Menu card element.
 */
function MenuItemCard ({ item, categoryLabel, onAdd, onOpenDetails }) {
  const [imageError, setImageError] = useState(false)
  const hasPhoto = Boolean(item.photoUrl) && !imageError

  return (
    <Card style={styles.card} mode='outlined'>
      <Pressable
        onLongPress={() => onOpenDetails(item)}
        delayLongPress={300}
        style={({ pressed }) => [styles.cardPressable, pressed && styles.cardPressed]}
        accessibilityHint='Long press to view full dish details and allergens'
      >
        <View style={styles.bannerContainer}>
          {hasPhoto ? (
            <Image
              source={{ uri: item.photoUrl }}
              style={styles.cardImage}
              resizeMode='cover'
              onError={() => setImageError(true)}
            />
          ) : (
            <View style={styles.placeholderBanner}>
              <Icon
                source='silverware-fork-knife'
                size={34}
                color={BEAN_SCENE_COLORS.paleGold}
              />
              {categoryLabel ? (
                <Text style={styles.placeholderCategory} numberOfLines={1}>
                  {categoryLabel}
                </Text>
              ) : null}
            </View>
          )}

          {!item.isAvailable ? (
            <View style={styles.unavailablePill}>
              <Text style={styles.unavailablePillText}>Unavailable</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.cardBody}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.dishName} numberOfLines={2}>
              {item.name}
            </Text>
            <Text style={styles.dishPrice}>
              {item.getFormattedPrice()}
            </Text>
          </View>

          <Text style={styles.dishDescription} numberOfLines={2}>
            {item.description || 'No description provided.'}
          </Text>

          {item.dietaryFlags.length > 0 ? (
            <View style={styles.dietaryRow}>
              {item.dietaryFlags.map((flag) => (
                <View key={flag} style={styles.dietaryPill}>
                  <Text style={styles.dietaryPillText}>
                    {formatDietaryBadge(flag)}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </Pressable>

      <View style={styles.cardActions}>
        <Button
          mode='text'
          icon='information-outline'
          compact
          onPress={() => onOpenDetails(item)}
          textColor={BEAN_SCENE_COLORS.midBlue}
          contentStyle={styles.actionButtonContent}
          labelStyle={styles.detailsButtonLabel}
        >
          Details
        </Button>

        <Button
          mode='contained'
          onPress={() => onAdd(item)}
          disabled={!item.isAvailable}
          buttonColor={BEAN_SCENE_COLORS.lightBlue}
          textColor={BEAN_SCENE_COLORS.white}
          contentStyle={styles.actionButtonContent}
          labelStyle={styles.addButtonLabel}
        >
          + Add
        </Button>
      </View>
    </Card>
  )
}

/**
 * Menu browsing screen with live API fetching, AsyncStorage offline cache fallback,
 * category filter chips, custom A–Z/Z–A sort, binary-search exact match callout,
 * responsive grid layout, pull-to-refresh, and long-press detail modal.
 *
 * @param {object} props - Component props.
 * @param {(tabKey: string) => void} [props.onNavigate] - Optional navigation tab switcher.
 * @returns {React.JSX.Element} MenuScreen view.
 */
export default function MenuScreen ({ onNavigate }) {
  const { width } = useWindowDimensions()
  const { isOffline } = useNetwork()
  const { addItem } = useCart()

  const [categories, setCategories] = useState([])
  const [menuItems, setMenuItems] = useState([])
  const [selectedCategoryId, setSelectedCategoryId] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortDirection, setSortDirection] = useState('asc')
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isUsingCache, setIsUsingCache] = useState(false)
  const [cachedAt, setCachedAt] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [selectedItem, setSelectedItem] = useState(null)
  const [snackbarState, setSnackbarState] = useState({
    visible: false,
    message: '',
    showCartAction: false
  })

  const isMountedRef = useRef(true)
  const abortControllerRef = useRef(null)
  const wasOfflineRef = useRef(isOffline)

  const numColumns = width >= 1100 ? 3 : width >= 700 ? 2 : 1

  const showSnackbar = useCallback((message, showCartAction = false) => {
    setSnackbarState({
      visible: true,
      message,
      showCartAction
    })
  }, [])

  const loadFromOfflineCache = useCallback(async (emptyCacheMessage) => {
    const cached = await authStorage.getMenuCache()
    if (!isMountedRef.current) {
      return false
    }

    if (cached && (cached.menuItems.length > 0 || cached.categories.length > 0)) {
      const hydrated = cached.menuItems
        .map((entry) => MenuItemModel.fromDto(entry))
        .filter(Boolean)

      setCategories(sortCategoriesByOrder(cached.categories))
      setMenuItems(hydrated)
      setIsUsingCache(true)
      setCachedAt(cached.cachedAt || null)
      setLoadError(null)
      return true
    }

    setLoadError(emptyCacheMessage)
    return false
  }, [])

  const loadMenu = useCallback(async ({ isRefresh = false } = {}) => {
    abortControllerRef.current?.abort()
    const controller = new AbortController()
    abortControllerRef.current = controller

    if (isRefresh) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }

    try {
      if (isOffline) {
        if (isRefresh) {
          showSnackbar('Offline — showing cached menu')
        }
        await loadFromOfflineCache('You are offline and no cached menu is saved yet.')
        return
      }

      const [rawCategories, rawMenuItems] = await Promise.all([
        menuApi.getCategories({ signal: controller.signal }),
        menuApi.getMenuItems({}, { signal: controller.signal })
      ])

      if (!isMountedRef.current || controller.signal.aborted) {
        return
      }

      const sortedCategories = sortCategoriesByOrder(rawCategories)
      const hydratedItems = rawMenuItems
        .map((entry) => MenuItemModel.fromDto(entry))
        .filter(Boolean)

      setCategories(sortedCategories)
      setMenuItems(hydratedItems)
      setIsUsingCache(false)
      setCachedAt(null)
      setLoadError(null)

      try {
        await authStorage.saveMenuCache(sortedCategories, rawMenuItems)
      } catch {
        // Cache persistence should not interrupt live menu browsing
      }
    } catch (err) {
      if (!isMountedRef.current || controller.signal.aborted) {
        return
      }

      const isNetworkFailure = !err?.status || err.status === 0 || err.status === 408 || err.status >= 500
      if (isNetworkFailure) {
        const loadedCache = await loadFromOfflineCache(
          err?.message || 'Unable to reach server and no offline cache is available.'
        )
        if (loadedCache && isRefresh) {
          showSnackbar('Network unavailable — loaded from offline cache')
        }
      } else {
        setLoadError(err?.message || 'Unable to load menu items.')
      }
    } finally {
      if (isMountedRef.current && abortControllerRef.current === controller) {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    }
  }, [isOffline, loadFromOfflineCache, showSnackbar])

  useEffect(() => {
    isMountedRef.current = true
    loadMenu()

    return () => {
      isMountedRef.current = false
      abortControllerRef.current?.abort()
    }
  }, [])

  useEffect(() => {
    if (wasOfflineRef.current && !isOffline) {
      loadMenu()
    }
    wasOfflineRef.current = isOffline
  }, [isOffline, loadMenu])

  const categoryNameById = useMemo(() => {
    const lookup = {}
    categories.forEach((cat) => {
      if (cat?.id) {
        lookup[String(cat.id)] = cat.name || ''
      }
    })
    return lookup
  }, [categories])

  const sortedAscItems = useMemo(() => {
    return sortMenuItemsByName(menuItems, 'asc')
  }, [menuItems])

  const exactMatchItem = useMemo(() => {
    return binarySearchMenuItemByName(sortedAscItems, searchQuery)
  }, [sortedAscItems, searchQuery])

  const filteredAndSortedItems = useMemo(() => {
    const normalizedQuery = normalizeText(searchQuery)
    const isAllCategory = !selectedCategoryId || String(selectedCategoryId).toLowerCase() === 'all'

    const filtered = menuItems.filter((item) => {
      if (!isAllCategory && String(item.categoryId || '') !== String(selectedCategoryId)) {
        return false
      }

      if (!normalizedQuery) {
        return true
      }

      const categoryLabel = item.categoryName || categoryNameById[String(item.categoryId || '')] || ''
      const inName = normalizeText(item.name).includes(normalizedQuery)
      const inDescription = normalizeText(item.description).includes(normalizedQuery)
      const inCategory = normalizeText(categoryLabel).includes(normalizedQuery)
      const inDietary = item.dietaryFlags.some((flag) => normalizeText(flag).includes(normalizedQuery))

      return inName || inDescription || inCategory || inDietary
    })

    return sortMenuItemsByName(filtered, sortDirection)
  }, [menuItems, selectedCategoryId, searchQuery, sortDirection, categoryNameById])

  const handleToggleSort = useCallback(() => {
    setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
  }, [])

  const handleAddToOrder = useCallback((item) => {
    if (!item || !item.isAvailable) {
      return
    }
    addItem(item)
    showSnackbar(`Added ${item.name} to order`, true)
  }, [addItem, showSnackbar])

  const handleRefresh = useCallback(() => {
    if (isOffline) {
      showSnackbar('Offline — pull-to-refresh disabled while disconnected')
      return
    }
    loadMenu({ isRefresh: true })
  }, [isOffline, loadMenu, showSnackbar])

  const formattedCachedTime = useMemo(() => formatCachedTimestamp(cachedAt), [cachedAt])

  const extraGridData = useMemo(() => ({
    selectedCategoryId,
    sortDirection,
    searchQuery,
    numColumns
  }), [selectedCategoryId, sortDirection, searchQuery, numColumns])

  const renderMenuGridItem = useCallback(({ item }) => {
    const categoryLabel = item.categoryName || categoryNameById[String(item.categoryId || '')] || ''
    return (
      <View
        style={[
          styles.gridCell,
          numColumns > 1 ? { width: `${100 / numColumns}%` } : styles.gridCellSingle
        ]}
      >
        <MenuItemCard
          item={item}
          categoryLabel={categoryLabel}
          onAdd={handleAddToOrder}
          onOpenDetails={setSelectedItem}
        />
      </View>
    )
  }, [categoryNameById, numColumns, handleAddToOrder])

  const listHeader = (isUsingCache || exactMatchItem) ? (
    <View style={styles.listHeaderStack}>
      {isUsingCache ? (
        <View style={styles.cacheNoticeBanner}>
          <Icon source='database-clock-outline' size={18} color={BEAN_SCENE_COLORS.darkBlue} />
          <Text style={styles.cacheNoticeText}>
            Loaded from offline cache
            {formattedCachedTime ? ` (${formattedCachedTime})` : ''}
          </Text>
        </View>
      ) : null}

      {exactMatchItem ? (
        <View style={styles.exactMatchBanner}>
          <View style={styles.exactMatchInfo}>
            <View style={styles.exactMatchLabelRow}>
              <Icon source='check-decagram' size={18} color={BEAN_SCENE_COLORS.darkBlue} />
              <Text style={styles.exactMatchBadge}>Exact Match</Text>
            </View>
            <Text style={styles.exactMatchTitle} numberOfLines={1}>
              {exactMatchItem.name} — {exactMatchItem.getFormattedPrice()}
            </Text>
          </View>

          <View style={styles.exactMatchActions}>
            <Button
              mode='outlined'
              compact
              onPress={() => setSelectedItem(exactMatchItem)}
              textColor={BEAN_SCENE_COLORS.darkBlue}
              style={styles.exactMatchOutlineBtn}
              contentStyle={styles.exactMatchBtnContent}
            >
              Details
            </Button>
            <Button
              mode='contained'
              compact
              disabled={!exactMatchItem.isAvailable}
              onPress={() => handleAddToOrder(exactMatchItem)}
              buttonColor={BEAN_SCENE_COLORS.lightBlue}
              textColor={BEAN_SCENE_COLORS.white}
              contentStyle={styles.exactMatchBtnContent}
            >
              + Add
            </Button>
          </View>
        </View>
      ) : null}
    </View>
  ) : null

  const selectedCategoryLabel = selectedItem
    ? (selectedItem.categoryName || categoryNameById[String(selectedItem.categoryId || '')] || 'Menu Item')
    : ''

  return (
    <View style={styles.container}>
      <View style={styles.controlsPanel}>
        <View style={styles.searchRow}>
          <Searchbar
            placeholder='Search dishes or ingredients...'
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchBar}
            inputStyle={styles.searchInput}
            iconColor={BEAN_SCENE_COLORS.midBlue}
            placeholderTextColor={BEAN_SCENE_COLORS.midBlue}
            accessibilityLabel='Search menu dishes or ingredients'
          />

          <Button
            mode='outlined'
            icon={sortDirection === 'asc' ? 'sort-alphabetical-ascending' : 'sort-alphabetical-descending'}
            onPress={handleToggleSort}
            textColor={BEAN_SCENE_COLORS.darkBlue}
            style={styles.sortButton}
            contentStyle={styles.sortButtonContent}
            labelStyle={styles.sortButtonLabel}
            accessibilityLabel={`Sort menu ${sortDirection === 'asc' ? 'A to Z' : 'Z to A'}`}
          >
            {sortDirection === 'asc' ? 'A–Z' : 'Z–A'}
          </Button>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScrollContent}
        >
          <Chip
            selected={selectedCategoryId === 'all'}
            onPress={() => setSelectedCategoryId('all')}
            showSelectedCheck={false}
            style={[
              styles.categoryChip,
              selectedCategoryId === 'all' && styles.categoryChipSelected
            ]}
            textStyle={[
              styles.categoryChipText,
              selectedCategoryId === 'all' && styles.categoryChipTextSelected
            ]}
          >
            All
          </Chip>

          {categories.map((category) => {
            const isSelected = String(selectedCategoryId) === String(category.id)
            return (
              <Chip
                key={category.id}
                selected={isSelected}
                onPress={() => setSelectedCategoryId(String(category.id))}
                showSelectedCheck={false}
                style={[
                  styles.categoryChip,
                  isSelected && styles.categoryChipSelected
                ]}
                textStyle={[
                  styles.categoryChipText,
                  isSelected && styles.categoryChipTextSelected
                ]}
              >
                {category.name}
              </Chip>
            )
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size='large' color={BEAN_SCENE_COLORS.lightBlue} />
          <Text style={styles.centerStateText}>Loading Bean Scene menu...</Text>
        </View>
      ) : loadError && menuItems.length === 0 ? (
        <View style={styles.centerState}>
          <Icon source='alert-circle-outline' size={42} color={BEAN_SCENE_COLORS.midBlue} />
          <Text style={styles.errorTitle}>Menu Unavailable</Text>
          <Text style={styles.centerStateText}>{loadError}</Text>
          <Button
            mode='contained'
            onPress={() => loadMenu()}
            buttonColor={BEAN_SCENE_COLORS.lightBlue}
            textColor={BEAN_SCENE_COLORS.white}
            contentStyle={styles.actionButtonContent}
          >
            Retry
          </Button>
        </View>
      ) : (
        <FlatList
          key={`menu-grid-${numColumns}`}
          style={styles.menuList}
          data={filteredAndSortedItems}
          extraData={extraGridData}
          keyExtractor={(item) => item.id || item.name}
          numColumns={numColumns}
          renderItem={renderMenuGridItem}
          ListHeaderComponent={listHeader}
          contentContainerStyle={[
            styles.gridContent,
            filteredAndSortedItems.length === 0 && styles.gridContentEmpty
          ]}
          columnWrapperStyle={numColumns > 1 ? styles.gridColumnWrapper : undefined}
          removeClippedSubviews={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={[BEAN_SCENE_COLORS.lightBlue]}
              tintColor={BEAN_SCENE_COLORS.lightBlue}
            />
          }
          ListEmptyComponent={
            <View style={styles.centerState}>
              <Icon source='food-off-outline' size={40} color={BEAN_SCENE_COLORS.midBlue} />
              <Text style={styles.errorTitle}>No Matching Dishes</Text>
              <Text style={styles.centerStateText}>
                Try clearing the search query or selecting another category.
              </Text>
              {(searchQuery || selectedCategoryId !== 'all') ? (
                <Button
                  mode='outlined'
                  onPress={() => {
                    setSearchQuery('')
                    setSelectedCategoryId('all')
                  }}
                  textColor={BEAN_SCENE_COLORS.darkBlue}
                  style={styles.resetFilterBtn}
                >
                  Reset Filters
                </Button>
              ) : null}
            </View>
          }
        />
      )}

      <Portal>
        {selectedItem ? (
          <Dialog
            visible
            onDismiss={() => setSelectedItem(null)}
            style={styles.detailDialog}
          >
            <Dialog.Title style={styles.dialogTitle}>
              {selectedItem.name}
            </Dialog.Title>
            <Dialog.ScrollArea style={styles.dialogScrollArea}>
              <ScrollView contentContainerStyle={styles.dialogContent}>
                <View style={styles.dialogMetaRow}>
                  <View style={styles.dialogCategoryBadge}>
                    <Text style={styles.dialogCategoryText}>{selectedCategoryLabel}</Text>
                  </View>
                  <Text style={styles.dialogPrice}>{selectedItem.getFormattedPrice()}</Text>
                  <View
                    style={[
                      styles.statusBadge,
                      selectedItem.isAvailable ? styles.statusAvailable : styles.statusUnavailable
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        selectedItem.isAvailable
                          ? styles.statusAvailableText
                          : styles.statusUnavailableText
                      ]}
                    >
                      {selectedItem.isAvailable ? 'Available' : 'Unavailable'}
                    </Text>
                  </View>
                </View>

                <Text style={styles.dialogSectionLabel}>Ingredients & Description</Text>
                <Text style={styles.dialogBodyText}>
                  {selectedItem.description || 'No description or ingredients listed.'}
                </Text>

                <View style={styles.kitchenMetaRow}>
                  <View style={styles.kitchenMetaChip}>
                    <Icon source='clock-outline' size={16} color={BEAN_SCENE_COLORS.darkBlue} />
                    <Text style={styles.kitchenMetaText}>
                      {selectedItem.metadata?.prepTimeMins ?? 10} mins prep
                    </Text>
                  </View>
                  <View style={styles.kitchenMetaChip}>
                    <Icon source='chili-mild' size={16} color={BEAN_SCENE_COLORS.darkBlue} />
                    <Text style={styles.kitchenMetaText}>
                      Spice: {selectedItem.metadata?.spiceLevel || 'None'}
                    </Text>
                  </View>
                </View>

                <Text style={styles.dialogSectionLabel}>Dietary & Allergen Flags</Text>
                {selectedItem.dietaryFlags.length > 0 ? (
                  <View style={styles.dialogFlagsRow}>
                    {selectedItem.dietaryFlags.map((flag) => (
                      <View key={flag} style={styles.dialogFlagPill}>
                        <Text style={styles.dialogFlagText}>{flag}</Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.dialogBodyText}>None listed</Text>
                )}
              </ScrollView>
            </Dialog.ScrollArea>

            <Dialog.Actions style={styles.dialogActions}>
              <Button
                onPress={() => setSelectedItem(null)}
                textColor={BEAN_SCENE_COLORS.midBlue}
                contentStyle={styles.actionButtonContent}
              >
                Close
              </Button>
              <Button
                mode='contained'
                icon='plus'
                disabled={!selectedItem.isAvailable}
                buttonColor={BEAN_SCENE_COLORS.lightBlue}
                textColor={BEAN_SCENE_COLORS.white}
                contentStyle={styles.actionButtonContent}
                onPress={() => {
                  handleAddToOrder(selectedItem)
                  setSelectedItem(null)
                }}
              >
                Add to Order
              </Button>
            </Dialog.Actions>
          </Dialog>
        ) : null}
      </Portal>

      <Snackbar
        visible={snackbarState.visible}
        onDismiss={() => setSnackbarState((prev) => ({ ...prev, visible: false }))}
        duration={2200}
        style={styles.snackbar}
        action={
          snackbarState.showCartAction && onNavigate
            ? {
                label: 'View Cart',
                textColor: BEAN_SCENE_COLORS.gold,
                onPress: () => onNavigate('Cart')
              }
            : undefined
        }
      >
        {snackbarState.message}
      </Snackbar>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    backgroundColor: BEAN_SCENE_COLORS.white
  },
  controlsPanel: {
    backgroundColor: BEAN_SCENE_COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: BEAN_SCENE_COLORS.lightGrey,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 10
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  searchBar: {
    flex: 1,
    backgroundColor: '#F4F7F8',
    borderWidth: 1,
    borderColor: BEAN_SCENE_COLORS.lightGrey,
    elevation: 0,
    minHeight: 48
  },
  searchInput: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 14,
    color: BEAN_SCENE_COLORS.darkBlue,
    minHeight: 48
  },
  sortButton: {
    borderColor: BEAN_SCENE_COLORS.lightGrey,
    backgroundColor: BEAN_SCENE_COLORS.white,
    justifyContent: 'center'
  },
  sortButtonContent: {
    minHeight: 46,
    paddingHorizontal: 4
  },
  sortButtonLabel: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13
  },
  categoryScrollContent: {
    gap: 8,
    paddingVertical: 2
  },
  categoryChip: {
    backgroundColor: BEAN_SCENE_COLORS.white,
    borderWidth: 1,
    borderColor: BEAN_SCENE_COLORS.lightGrey,
    minHeight: 38
  },
  categoryChipSelected: {
    backgroundColor: BEAN_SCENE_COLORS.darkBlue,
    borderColor: BEAN_SCENE_COLORS.darkBlue
  },
  categoryChipText: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  categoryChipTextSelected: {
    color: BEAN_SCENE_COLORS.white
  },
  listHeaderStack: {
    gap: 10,
    marginBottom: 8
  },
  cacheNoticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: BEAN_SCENE_COLORS.paleGold,
    borderLeftWidth: 4,
    borderLeftColor: BEAN_SCENE_COLORS.darkGold,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  cacheNoticeText: {
    flex: 1,
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  exactMatchBanner: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: BEAN_SCENE_COLORS.paleGold,
    borderWidth: 1,
    borderColor: BEAN_SCENE_COLORS.darkGold,
    borderRadius: 8,
    padding: 12
  },
  exactMatchInfo: {
    flex: 1,
    minWidth: 180,
    gap: 2
  },
  exactMatchLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  exactMatchBadge: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  exactMatchTitle: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 15,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  exactMatchActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  exactMatchOutlineBtn: {
    borderColor: BEAN_SCENE_COLORS.darkBlue
  },
  exactMatchBtnContent: {
    minHeight: 40
  },
  menuList: {
    flex: 1,
    minHeight: 0
  },
  gridContent: {
    padding: 12,
    paddingBottom: 24
  },
  gridContentEmpty: {
    flexGrow: 1
  },
  gridColumnWrapper: {
    flexDirection: 'row',
    alignItems: 'stretch'
  },
  gridCell: {
    padding: 6
  },
  gridCellSingle: {
    width: '100%'
  },
  card: {
    flexGrow: 1,
    backgroundColor: BEAN_SCENE_COLORS.white,
    borderColor: BEAN_SCENE_COLORS.lightGrey,
    borderRadius: 10,
    overflow: 'hidden',
    justifyContent: 'space-between'
  },
  cardPressable: {
    flexGrow: 1
  },
  cardPressed: {
    opacity: 0.9
  },
  bannerContainer: {
    height: 112,
    position: 'relative',
    backgroundColor: BEAN_SCENE_COLORS.darkBlue
  },
  cardImage: {
    width: '100%',
    height: '100%'
  },
  placeholderBanner: {
    flex: 1,
    backgroundColor: BEAN_SCENE_COLORS.darkBlue,
    borderBottomWidth: 3,
    borderBottomColor: BEAN_SCENE_COLORS.midBlue,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12
  },
  placeholderCategory: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.white,
    opacity: 0.9
  },
  unavailablePill: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: BEAN_SCENE_COLORS.darkBlue,
    borderWidth: 1,
    borderColor: BEAN_SCENE_COLORS.gold,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 3
  },
  unavailablePillText: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.gold
  },
  cardBody: {
    padding: 12,
    gap: 6
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8
  },
  dishName: {
    flex: 1,
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 16,
    lineHeight: 22,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  dishPrice: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    fontSize: 15,
    lineHeight: 22,
    color: BEAN_SCENE_COLORS.midBlue
  },
  dishDescription: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  dietaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4
  },
  dietaryPill: {
    backgroundColor: BEAN_SCENE_COLORS.paleGold,
    borderWidth: 1,
    borderColor: BEAN_SCENE_COLORS.darkGold,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2
  },
  dietaryPillText: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: BEAN_SCENE_COLORS.lightGrey,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8
  },
  actionButtonContent: {
    minHeight: 44
  },
  detailsButtonLabel: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13
  },
  addButtonLabel: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    fontSize: 14
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 10
  },
  errorTitle: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 17,
    color: BEAN_SCENE_COLORS.darkBlue,
    textAlign: 'center'
  },
  centerStateText: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: BEAN_SCENE_COLORS.midBlue,
    textAlign: 'center',
    maxWidth: 360
  },
  resetFilterBtn: {
    borderColor: BEAN_SCENE_COLORS.lightGrey,
    marginTop: 4
  },
  detailDialog: {
    backgroundColor: BEAN_SCENE_COLORS.white,
    maxWidth: 520,
    alignSelf: 'center',
    width: '92%'
  },
  dialogTitle: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 20,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  dialogScrollArea: {
    borderColor: BEAN_SCENE_COLORS.lightGrey,
    maxHeight: 380,
    paddingHorizontal: 0
  },
  dialogContent: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    gap: 10
  },
  dialogMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10
  },
  dialogCategoryBadge: {
    backgroundColor: '#E3F2F5',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  dialogCategoryText: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  dialogPrice: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    fontSize: 16,
    color: BEAN_SCENE_COLORS.midBlue
  },
  statusBadge: {
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  statusAvailable: {
    backgroundColor: '#E3F2F5'
  },
  statusUnavailable: {
    backgroundColor: '#FDECEC'
  },
  statusBadgeText: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    fontSize: 13
  },
  statusAvailableText: {
    color: BEAN_SCENE_COLORS.darkBlue
  },
  statusUnavailableText: {
    color: '#9B1C1C'
  },
  dialogSectionLabel: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 14,
    color: BEAN_SCENE_COLORS.midBlue,
    marginTop: 4
  },
  dialogBodyText: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 14,
    lineHeight: 21,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  kitchenMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 2
  },
  kitchenMetaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F4F7F8',
    borderWidth: 1,
    borderColor: BEAN_SCENE_COLORS.lightGrey,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  kitchenMetaText: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  dialogFlagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  dialogFlagPill: {
    backgroundColor: BEAN_SCENE_COLORS.paleGold,
    borderWidth: 1,
    borderColor: BEAN_SCENE_COLORS.darkGold,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  dialogFlagText: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  dialogActions: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8
  },
  snackbar: {
    backgroundColor: BEAN_SCENE_COLORS.darkBlue
  }
})
