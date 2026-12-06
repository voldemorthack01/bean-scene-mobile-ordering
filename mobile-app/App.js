import React, { useState } from 'react'
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { useFonts } from 'expo-font'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { ActivityIndicator, Button, Card, PaperProvider, Text } from 'react-native-paper'
import BeanSceneLogo from './src/components/BeanSceneLogo'
import ErrorBoundary from './src/components/ErrorBoundary'
import { BEAN_SCENE_COLORS, BEAN_SCENE_FONTS, beanSceneTheme } from './src/theme/beanSceneTheme'

/**
 * Temporary verification screen for confirming fonts, colours, SVG logo, and orientation.
 *
 * @returns {React.JSX.Element} Setup verification screen content.
 */
function SetupVerificationScreen () {
  const { width, height } = useWindowDimensions()
  const [verified, setVerified] = useState(false)
  const isLandscape = width > height

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.header}>
        <BeanSceneLogo variant='secondary' width={isLandscape ? 180 : 160} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.brandTitle}>Bean Scene Ordering</Text>

        <Text variant='headlineSmall' style={styles.heading}>
          Bean Scene Setup Verification
        </Text>

        <Text variant='bodyMedium' style={styles.bodyText}>
          Theme, custom Open Sans and Tangerine fonts, vector logo, and responsive rotation are active.
        </Text>

        <Card style={styles.infoCard} mode='outlined'>
          <Card.Content>
            <Text variant='titleMedium' style={styles.cardHeading}>
              Viewport & Palette Check
            </Text>
            <Text variant='bodyMedium' style={styles.bodyText}>
              Orientation: {isLandscape ? 'Landscape' : 'Portrait'} ({Math.round(width)} x {Math.round(height)})
            </Text>
            <View style={styles.badgeRow}>
              <View style={styles.goldBadge}>
                <Text variant='labelMedium' style={styles.badgeText}>
                  Bean Gold #EBC136
                </Text>
              </View>
              <View style={styles.paleGoldBadge}>
                <Text variant='labelMedium' style={styles.badgeText}>
                  Pale Gold #F8E8B5
                </Text>
              </View>
            </View>
          </Card.Content>
        </Card>

        <View style={styles.primaryLogoPreview}>
          <BeanSceneLogo variant='primary' width={140} />
        </View>

        <Button
          mode='contained'
          onPress={() => setVerified((prev) => !prev)}
          style={styles.verifyButton}
          contentStyle={styles.verifyButtonContent}
        >
          {verified ? 'Theme Verified' : 'Verify Primary Button'}
        </Button>
      </ScrollView>
    </SafeAreaView>
  )
}

/**
 * Root application component configuring providers, custom fonts, and error handling.
 *
 * @returns {React.JSX.Element} Root Expo React Native application tree.
 */
export default function App () {
  const [fontsLoaded, fontError] = useFonts({
    'OpenSans-Light': require('./assets/fonts/OpenSans-Light.ttf'),
    'OpenSans-Regular': require('./assets/fonts/OpenSans-Regular.ttf'),
    'OpenSans-SemiBold': require('./assets/fonts/OpenSans-SemiBold.ttf'),
    'OpenSans-Bold': require('./assets/fonts/OpenSans-Bold.ttf'),
    'Tangerine-Regular': require('./assets/fonts/Tangerine-Regular.ttf'),
    'Tangerine-Bold': require('./assets/fonts/Tangerine-Bold.ttf')
  })

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <PaperProvider theme={beanSceneTheme}>
          <StatusBar style='light' backgroundColor={BEAN_SCENE_COLORS.darkBlue} />
          <ErrorBoundary>
            {!fontsLoaded && !fontError ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size='large' color={BEAN_SCENE_COLORS.lightBlue} />
              </View>
            ) : (
              <SetupVerificationScreen />
            )}
          </ErrorBoundary>
        </PaperProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: BEAN_SCENE_COLORS.white,
    alignItems: 'center',
    justifyContent: 'center'
  },
  screen: {
    flex: 1,
    backgroundColor: BEAN_SCENE_COLORS.white
  },
  header: {
    backgroundColor: BEAN_SCENE_COLORS.darkBlue,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center'
  },
  content: {
    padding: 20,
    alignItems: 'center'
  },
  brandTitle: {
    fontFamily: BEAN_SCENE_FONTS.tangerineBold,
    fontSize: 52,
    lineHeight: 58,
    color: BEAN_SCENE_COLORS.darkBlue,
    textAlign: 'center',
    marginBottom: 4
  },
  heading: {
    color: BEAN_SCENE_COLORS.lightBlue,
    textAlign: 'center',
    marginBottom: 10
  },
  bodyText: {
    color: BEAN_SCENE_COLORS.darkBlue,
    textAlign: 'center',
    marginBottom: 16,
    maxWidth: 480
  },
  infoCard: {
    width: '100%',
    maxWidth: 480,
    borderColor: BEAN_SCENE_COLORS.lightGrey,
    backgroundColor: BEAN_SCENE_COLORS.white,
    marginBottom: 16
  },
  cardHeading: {
    color: BEAN_SCENE_COLORS.midBlue,
    textAlign: 'center',
    marginBottom: 8
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8
  },
  goldBadge: {
    backgroundColor: BEAN_SCENE_COLORS.gold,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6
  },
  paleGoldBadge: {
    backgroundColor: BEAN_SCENE_COLORS.paleGold,
    borderWidth: 1,
    borderColor: BEAN_SCENE_COLORS.darkGold,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6
  },
  badgeText: {
    color: BEAN_SCENE_COLORS.darkBlue
  },
  primaryLogoPreview: {
    marginBottom: 16
  },
  verifyButton: {
    borderRadius: 8
  },
  verifyButtonContent: {
    paddingHorizontal: 16,
    paddingVertical: 4
  }
})
