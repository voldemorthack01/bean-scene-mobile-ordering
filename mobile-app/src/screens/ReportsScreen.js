import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Card, Icon, Text } from 'react-native-paper'
import { BEAN_SCENE_COLORS, BEAN_SCENE_FONTS } from '../theme/beanSceneTheme.js'

/**
 * Placeholder Reports screen to be replaced by order KPIs and JSON export in Task 3.3.
 *
 * @returns {React.JSX.Element} Reports placeholder view.
 */
export default function ReportsScreen () {
  return (
    <View style={styles.container}>
      <Card style={styles.card} mode='outlined'>
        <Card.Content style={styles.cardContent}>
          <Icon source='chart-box-outline' size={40} color={BEAN_SCENE_COLORS.midBlue} />
          <Text variant='headlineSmall' style={styles.title}>
            Order Reports
          </Text>
          <Text variant='bodyMedium' style={styles.subtitle}>
            Manager order KPIs, area breakdown, and JSON file export will be implemented in Task 3.3.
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
    color: BEAN_SCENE_COLORS.midBlue,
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
