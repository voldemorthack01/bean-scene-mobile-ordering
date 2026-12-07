import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Icon, Text } from 'react-native-paper'
import { useNetwork } from '../context/NetworkContext.js'
import { BEAN_SCENE_COLORS, BEAN_SCENE_FONTS } from '../theme/beanSceneTheme.js'

/**
 * Displays a slim Bean Gold warning banner whenever the device is offline.
 *
 * @returns {React.JSX.Element | null} Offline banner element, or null when online.
 */
export default function OfflineBanner () {
  const { isOffline } = useNetwork()

  if (!isOffline) {
    return null
  }

  return (
    <View
      style={styles.banner}
      accessibilityRole='alert'
      accessibilityLiveRegion='polite'
    >
      <Icon source='wifi-off' size={18} color={BEAN_SCENE_COLORS.darkBlue} />
      <Text style={styles.text}>Offline Mode – Showing cached menu items</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: BEAN_SCENE_COLORS.gold,
    borderBottomWidth: 1,
    borderBottomColor: BEAN_SCENE_COLORS.darkGold,
    paddingVertical: 8,
    paddingHorizontal: 16
  },
  text: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    fontSize: 13,
    lineHeight: 18,
    color: BEAN_SCENE_COLORS.darkBlue
  }
})
