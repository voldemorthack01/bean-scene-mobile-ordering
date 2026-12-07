import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Card, Icon, Text } from 'react-native-paper'
import { BEAN_SCENE_COLORS, BEAN_SCENE_FONTS } from '../theme/beanSceneTheme.js'

/**
 * Placeholder Cart screen to be replaced by full order builder functionality in Task 3.2.
 *
 * @returns {React.JSX.Element} Cart placeholder view.
 */
export default function CartScreen () {
  return (
    <View style={styles.container}>
      <Card style={styles.card} mode='outlined'>
        <Card.Content style={styles.cardContent}>
          <Icon source='cart-outline' size={40} color={BEAN_SCENE_COLORS.lightBlue} />
          <Text variant='headlineSmall' style={styles.title}>
            Order Cart
          </Text>
          <Text variant='bodyMedium' style={styles.subtitle}>
            Table selection, item quantities, dietary notes, and order submission will be implemented in Task 3.2.
          </Text>
        </Card.Content>
      </Card>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BEAN_SCENE_COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24
  },
  card: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: BEAN_SCENE_COLORS.white,
    borderColor: BEAN_SCENE_COLORS.lightGrey
  },
  cardContent: {
    alignItems: 'center',
    paddingVertical: 28,
    gap: 12
  },
  title: {
    fontFamily: BEAN_SCENE_FONTS.light,
    color: BEAN_SCENE_COLORS.lightBlue,
    textAlign: 'center'
  },
  subtitle: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: BEAN_SCENE_COLORS.darkBlue,
    textAlign: 'center'
  }
})
