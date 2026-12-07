import React, { useEffect, useRef, useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, Icon, Surface, Text, TextInput } from 'react-native-paper'
import { ApiError } from '../api/apiClient.js'
import BeanSceneLogo from '../components/BeanSceneLogo.js'
import { useAuth } from '../context/AuthContext.js'
import { BEAN_SCENE_COLORS, BEAN_SCENE_FONTS } from '../theme/beanSceneTheme.js'

const TABLET_BREAKPOINT = 768
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Maps authentication errors into clear staff-facing alert messages.
 *
 * @param {unknown} error - Error thrown during login.
 * @returns {string} Human-readable message for the inline error banner.
 */
function formatLoginError (error) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return 'Invalid email or password. Please check your credentials and try again.'
    }
    if (error.status === 403) {
      return error.message || 'This staff account is currently inactive. Please contact a manager.'
    }
    if (error.status === 0 || error.status === 408) {
      return 'Unable to reach the Bean Scene server. Check your connection and try again.'
    }
  }

  return error?.message || 'Sign in failed. Please try again.'
}

/**
 * Staff and Manager authentication screen supporting portrait and tablet split-screen layouts.
 *
 * @returns {React.JSX.Element} Responsive LoginScreen UI.
 */
export default function LoginScreen () {
  const { login } = useAuth()
  const { width } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const isWideLayout = width >= TABLET_BREAKPOINT

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const passwordInputRef = useRef(null)
  const isMountedRef = useRef(true)

  useEffect(() => {
    return () => {
      isMountedRef.current = false
    }
  }, [])

  /**
   * Validates credentials and submits the login request via AuthContext.
   *
   * @returns {Promise<void>} Resolves once submission completes.
   */
  async function handleSignIn () {
    if (isSubmitting) {
      return
    }

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setErrorMessage('Please enter your Bean Scene staff email address.')
      return
    }

    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.')
      return
    }

    if (!password) {
      setErrorMessage('Please enter your password.')
      return
    }

    setErrorMessage('')
    setIsSubmitting(true)

    try {
      await login(trimmedEmail, password)
    } catch (error) {
      if (isMountedRef.current) {
        setErrorMessage(formatLoginError(error))
      }
    } finally {
      if (isMountedRef.current) {
        setIsSubmitting(false)
      }
    }
  }

  const brandPanel = (
    <View
      style={[
        styles.brandPanel,
        isWideLayout ? styles.brandPanelWide : styles.brandPanelPortrait,
        {
          paddingTop: isWideLayout ? Math.max(insets.top, 24) : Math.max(insets.top, 20),
          paddingLeft: Math.max(insets.left, 20),
          paddingRight: isWideLayout ? 20 : Math.max(insets.right, 20)
        }
      ]}
    >
      <BeanSceneLogo variant='secondary' width={isWideLayout ? 200 : 156} />
      <Text style={[styles.brandTitle, isWideLayout && styles.brandTitleWide]}>
        Bean Scene Ordering
      </Text>
      <Text style={styles.brandSubtitle}>Staff Ordering Portal</Text>
    </View>
  )

  const loginCard = (
    <Surface style={styles.loginCard} elevation={1}>
      <Text variant='headlineSmall' style={styles.formHeading}>
        Staff Sign In
      </Text>
      <Text variant='bodyMedium' style={styles.formSubheading}>
        Sign in with your Bean Scene employee credentials.
      </Text>

      {errorMessage ? (
        <View style={styles.errorAlert} accessibilityRole='alert'>
          <Icon source='alert-circle-outline' size={20} color='#8C1D18' />
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      ) : null}

      <TextInput
        mode='outlined'
        label='Staff Email'
        value={email}
        onChangeText={(value) => {
          setEmail(value)
          if (errorMessage) {
            setErrorMessage('')
          }
        }}
        keyboardType='email-address'
        autoCapitalize='none'
        autoCorrect={false}
        autoComplete='email'
        returnKeyType='next'
        onSubmitEditing={() => passwordInputRef.current?.focus()}
        left={<TextInput.Icon icon='email-outline' />}
        outlineColor={BEAN_SCENE_COLORS.lightGrey}
        activeOutlineColor={BEAN_SCENE_COLORS.lightBlue}
        textColor={BEAN_SCENE_COLORS.darkBlue}
        style={styles.input}
        disabled={isSubmitting}
      />

      <TextInput
        ref={passwordInputRef}
        mode='outlined'
        label='Password'
        value={password}
        onChangeText={(value) => {
          setPassword(value)
          if (errorMessage) {
            setErrorMessage('')
          }
        }}
        secureTextEntry={!showPassword}
        autoCapitalize='none'
        autoComplete='password'
        returnKeyType='done'
        onSubmitEditing={handleSignIn}
        left={<TextInput.Icon icon='lock-outline' />}
        right={
          <TextInput.Icon
            icon={showPassword ? 'eye-off-outline' : 'eye-outline'}
            onPress={() => setShowPassword((prev) => !prev)}
            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
          />
        }
        outlineColor={BEAN_SCENE_COLORS.lightGrey}
        activeOutlineColor={BEAN_SCENE_COLORS.lightBlue}
        textColor={BEAN_SCENE_COLORS.darkBlue}
        style={styles.input}
        disabled={isSubmitting}
      />

      <Button
        mode='contained'
        onPress={handleSignIn}
        loading={isSubmitting}
        disabled={isSubmitting}
        buttonColor={BEAN_SCENE_COLORS.lightBlue}
        textColor={BEAN_SCENE_COLORS.white}
        style={styles.signInButton}
        contentStyle={styles.signInButtonContent}
        labelStyle={styles.signInButtonLabel}
      >
        {isSubmitting ? 'Signing In...' : 'Sign In'}
      </Button>

      <Text style={styles.helperNote}>
        Access is restricted to authorised Bean Scene employees only. Contact your manager if you need login assistance.
      </Text>
    </Surface>
  )

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {isWideLayout ? (
        <View style={styles.splitContainer}>
          {brandPanel}
          <ScrollView
            contentContainerStyle={[
              styles.wideFormScroll,
              {
                paddingTop: Math.max(insets.top, 24),
                paddingBottom: Math.max(insets.bottom, 24),
                paddingRight: Math.max(insets.right, 24)
              }
            ]}
            keyboardShouldPersistTaps='handled'
          >
            {loginCard}
          </ScrollView>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.portraitScroll,
            { paddingBottom: Math.max(insets.bottom, 24) }
          ]}
          keyboardShouldPersistTaps='handled'
        >
          {brandPanel}
          <View style={styles.portraitCardWrapper}>{loginCard}</View>
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: BEAN_SCENE_COLORS.white
  },
  splitContainer: {
    flex: 1,
    flexDirection: 'row'
  },
  portraitScroll: {
    flexGrow: 1,
    backgroundColor: BEAN_SCENE_COLORS.white
  },
  brandPanel: {
    backgroundColor: BEAN_SCENE_COLORS.darkBlue,
    alignItems: 'center',
    justifyContent: 'center'
  },
  brandPanelPortrait: {
    paddingBottom: 24
  },
  brandPanelWide: {
    width: '44%',
    paddingVertical: 32
  },
  brandTitle: {
    fontFamily: BEAN_SCENE_FONTS.tangerineBold,
    fontSize: 44,
    lineHeight: 52,
    color: BEAN_SCENE_COLORS.white,
    textAlign: 'center',
    marginTop: 6
  },
  brandTitleWide: {
    fontSize: 54,
    lineHeight: 62
  },
  brandSubtitle: {
    fontFamily: BEAN_SCENE_FONTS.light,
    fontSize: 16,
    lineHeight: 22,
    color: BEAN_SCENE_COLORS.paleGold,
    textAlign: 'center',
    marginTop: 4
  },
  portraitCardWrapper: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
    alignItems: 'center'
  },
  wideFormScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingLeft: 24
  },
  loginCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: BEAN_SCENE_COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BEAN_SCENE_COLORS.lightGrey,
    padding: 24
  },
  formHeading: {
    fontFamily: BEAN_SCENE_FONTS.light,
    fontSize: 26,
    color: BEAN_SCENE_COLORS.darkBlue,
    marginBottom: 4
  },
  formSubheading: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: BEAN_SCENE_COLORS.midBlue,
    marginBottom: 18
  },
  errorAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FDECEC',
    borderWidth: 1,
    borderColor: '#D9534F',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 16
  },
  errorText: {
    flex: 1,
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    lineHeight: 18,
    color: '#8C1D18'
  },
  input: {
    backgroundColor: BEAN_SCENE_COLORS.white,
    marginBottom: 14
  },
  signInButton: {
    borderRadius: 8,
    marginTop: 4
  },
  signInButtonContent: {
    minHeight: 48
  },
  signInButtonLabel: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 15
  },
  helperNote: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
    color: BEAN_SCENE_COLORS.midBlue,
    textAlign: 'center',
    marginTop: 18
  }
})
