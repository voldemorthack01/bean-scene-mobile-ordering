import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { BEAN_SCENE_COLORS, BEAN_SCENE_FONTS } from '../theme/beanSceneTheme'

/**
 * Catches unexpected JavaScript render errors and shows a Bean Scene recovery view.
 */
export default class ErrorBoundary extends React.Component {
  /**
   * Initialises the error boundary state.
   *
   * @param {object} props - Component props including children.
   */
  constructor (props) {
    super(props)
    this.state = {
      hasError: false,
      errorMessage: ''
    }
  }

  /**
   * Updates state when a descendant component throws during render.
   *
   * @param {Error} error - Thrown error instance.
   * @returns {{ hasError: boolean, errorMessage: string }} Derived error state.
   */
  static getDerivedStateFromError (error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected error occurred.'
    }
  }

  /**
   * Logs caught render errors for diagnostics.
   *
   * @param {Error} error - Thrown error instance.
   * @param {object} errorInfo - React component stack metadata.
   * @returns {void}
   */
  componentDidCatch (error, errorInfo) {
    console.error('Bean Scene UI ErrorBoundary caught an error:', error, errorInfo)
  }

  /**
   * Clears the error state to re-mount child components.
   *
   * @returns {void}
   */
  handleTryAgain = () => {
    this.setState({
      hasError: false,
      errorMessage: ''
    })
  }

  /**
   * Renders children normally or displays the friendly recovery view after an error.
   *
   * @returns {React.ReactNode} Active subtree or recovery UI.
   */
  render () {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <View style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.heading}>Something went wrong</Text>
          <Text style={styles.body}>
            Bean Scene Ordering encountered an unexpected display error. Please try again.
          </Text>
          {this.state.errorMessage ? (
            <Text style={styles.details}>{this.state.errorMessage}</Text>
          ) : null}
          <Pressable
            onPress={this.handleTryAgain}
            style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
            accessibilityRole='button'
            accessibilityLabel='Try Again'
          >
            <Text style={styles.buttonText}>Try Again</Text>
          </Pressable>
        </View>
      </View>
    )
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BEAN_SCENE_COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: BEAN_SCENE_COLORS.white,
    borderWidth: 1,
    borderColor: BEAN_SCENE_COLORS.lightGrey,
    borderRadius: 12,
    padding: 24,
    alignItems: 'center'
  },
  heading: {
    fontFamily: BEAN_SCENE_FONTS.light,
    fontSize: 24,
    color: BEAN_SCENE_COLORS.darkBlue,
    marginBottom: 12,
    textAlign: 'center'
  },
  body: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 15,
    lineHeight: 22,
    color: BEAN_SCENE_COLORS.darkBlue,
    textAlign: 'center',
    marginBottom: 12
  },
  details: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    lineHeight: 18,
    color: BEAN_SCENE_COLORS.midBlue,
    backgroundColor: BEAN_SCENE_COLORS.paleGold,
    padding: 10,
    borderRadius: 6,
    width: '100%',
    textAlign: 'center',
    marginBottom: 16
  },
  button: {
    backgroundColor: BEAN_SCENE_COLORS.lightBlue,
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 8
  },
  buttonPressed: {
    opacity: 0.85
  },
  buttonText: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 15,
    color: BEAN_SCENE_COLORS.white
  }
})
