import React from 'react'
import { StyleSheet, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { useFonts } from 'expo-font'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ActivityIndicator, PaperProvider } from 'react-native-paper'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import ErrorBoundary from './src/components/ErrorBoundary.js'
import { AuthProvider } from './src/context/AuthContext.js'
import { CartProvider } from './src/context/CartContext.js'
import { NetworkProvider } from './src/context/NetworkContext.js'
import AppNavigator from './src/navigation/AppNavigator.js'
import { BEAN_SCENE_COLORS, beanSceneTheme } from './src/theme/beanSceneTheme.js'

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
    'Tangerine-Bold': require('./assets/fonts/Tangerine-Bold.ttf'),
    ...MaterialCommunityIcons.font
  })

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <PaperProvider
          theme={beanSceneTheme}
          settings={{
            icon: (props) => <MaterialCommunityIcons {...props} />
          }}
        >
          <StatusBar style='light' backgroundColor={BEAN_SCENE_COLORS.darkBlue} />
          <ErrorBoundary>
            {!fontsLoaded && !fontError ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size='large' color={BEAN_SCENE_COLORS.lightBlue} />
              </View>
            ) : (
              <AuthProvider>
                <NetworkProvider>
                  <CartProvider>
                    <AppNavigator />
                  </CartProvider>
                </NetworkProvider>
              </AuthProvider>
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
    backgroundColor: BEAN_SCENE_COLORS.darkBlue,
    alignItems: 'center',
    justifyContent: 'center'
  }
})
