import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Card, Icon, Text } from 'react-native-paper'
import { BEAN_SCENE_COLORS, BEAN_SCENE_FONTS } from '../theme/beanSceneTheme.js'

/**
 * Placeholder Manage Staff screen to be replaced by staff account CRUD in Task 3.3.
 *
 * @returns {React.JSX.Element} Manage Staff placeholder view.
 */
export default function ManageStaffScreen () {
  return (
    <View style={styles.container}>
      <Card style={styles.card} mode='outlined'>
        <Card.Content style={styles.cardContent}>
          <Icon source='account-group-outline' size={40} color={BEAN_SCENE_COLORS.midBlue} />
          <Text variant='headlineSmall' style={styles.title}>
            Manage Staff
          </Text>
          <Text variant='bodyMedium' style={styles.subtitle}>
            Manager controls for creating and managing staff accounts will be implemented in Task 3.3.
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
