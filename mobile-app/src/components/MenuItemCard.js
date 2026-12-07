import React, { useState } from 'react'
import { Image, Pressable, StyleSheet, View } from 'react-native'
import { Button, Card, Icon, Text } from 'react-native-paper'
import { BEAN_SCENE_COLORS, BEAN_SCENE_FONTS } from '../theme/beanSceneTheme.js'
import { normalizeText } from '../utils/menuAlgorithms.js'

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
 * Renders a single Bean Scene menu item card with image banner, dietary badges,
 * long-press detail trigger, and quick-add action.
 *
 * @param {object} props - Component props.
 * @param {import('../models/MenuItemModel.js').default} props.item - Hydrated menu item model.
 * @param {string} props.categoryLabel - Resolved category name.
 * @param {(item: object) => void} props.onAdd - Quick-add callback.
 * @param {(item: object) => void} props.onSelectDetails - Detail modal trigger.
 * @returns {React.JSX.Element} Memoized menu card element.
 */
function MenuItemCard ({ item, categoryLabel, onAdd, onSelectDetails }) {
  const [imageError, setImageError] = useState(false)
  const hasPhoto = Boolean(item.photoUrl) && !imageError

  return (
    <Card style={styles.card} mode='outlined'>
      <Pressable
        onLongPress={() => onSelectDetails(item)}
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
          onPress={() => onSelectDetails(item)}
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

export default React.memo(MenuItemCard)

const styles = StyleSheet.create({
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
  }
})
