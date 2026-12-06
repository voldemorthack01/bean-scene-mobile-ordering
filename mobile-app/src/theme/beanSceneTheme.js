import { MD3LightTheme, configureFonts } from 'react-native-paper'

/**
 * Official Bean Scene brand colour palette.
 */
export const BEAN_SCENE_COLORS = {
  darkBlue: '#083944',
  midBlue: '#2F6672',
  lightBlue: '#4AA1B5',
  white: '#FFFFFF',
  gold: '#EBC136',
  paleGold: '#F8E8B5',
  darkGold: '#CC9E09',
  lightGrey: '#E0E0E0'
}

/**
 * Loaded custom font family keys registered via expo-font.
 */
export const BEAN_SCENE_FONTS = {
  light: 'OpenSans-Light',
  regular: 'OpenSans-Regular',
  semiBold: 'OpenSans-SemiBold',
  bold: 'OpenSans-Bold',
  tangerine: 'Tangerine-Regular',
  tangerineBold: 'Tangerine-Bold'
}

const fontConfig = {
  displayLarge: {
    fontFamily: BEAN_SCENE_FONTS.light,
    fontWeight: 'normal'
  },
  displayMedium: {
    fontFamily: BEAN_SCENE_FONTS.light,
    fontWeight: 'normal'
  },
  displaySmall: {
    fontFamily: BEAN_SCENE_FONTS.light,
    fontWeight: 'normal'
  },
  headlineLarge: {
    fontFamily: BEAN_SCENE_FONTS.light,
    fontWeight: 'normal'
  },
  headlineMedium: {
    fontFamily: BEAN_SCENE_FONTS.light,
    fontWeight: 'normal'
  },
  headlineSmall: {
    fontFamily: BEAN_SCENE_FONTS.light,
    fontWeight: 'normal'
  },
  titleLarge: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontWeight: 'normal'
  },
  titleMedium: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontWeight: 'normal'
  },
  titleSmall: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontWeight: 'normal'
  },
  labelLarge: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontWeight: 'normal'
  },
  labelMedium: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontWeight: 'normal',
    fontSize: 13,
    lineHeight: 18
  },
  labelSmall: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontWeight: 'normal',
    fontSize: 13,
    lineHeight: 18
  },
  bodyLarge: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontWeight: 'normal',
    fontSize: 16,
    lineHeight: 24
  },
  bodyMedium: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontWeight: 'normal',
    fontSize: 14,
    lineHeight: 20
  },
  bodySmall: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontWeight: 'normal',
    fontSize: 13,
    lineHeight: 18
  },
  default: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontWeight: 'normal'
  }
}

/**
 * React Native Paper MD3 light theme customised with Bean Scene tokens.
 */
export const beanSceneTheme = {
  ...MD3LightTheme,
  roundness: 8,
  fonts: configureFonts({ config: fontConfig }),
  colors: {
    ...MD3LightTheme.colors,
    primary: BEAN_SCENE_COLORS.lightBlue,
    onPrimary: BEAN_SCENE_COLORS.white,
    primaryContainer: BEAN_SCENE_COLORS.midBlue,
    onPrimaryContainer: BEAN_SCENE_COLORS.white,
    secondary: BEAN_SCENE_COLORS.darkBlue,
    onSecondary: BEAN_SCENE_COLORS.white,
    secondaryContainer: BEAN_SCENE_COLORS.paleGold,
    onSecondaryContainer: BEAN_SCENE_COLORS.darkBlue,
    tertiary: BEAN_SCENE_COLORS.gold,
    onTertiary: BEAN_SCENE_COLORS.darkBlue,
    tertiaryContainer: BEAN_SCENE_COLORS.paleGold,
    onTertiaryContainer: BEAN_SCENE_COLORS.darkBlue,
    background: BEAN_SCENE_COLORS.white,
    onBackground: BEAN_SCENE_COLORS.darkBlue,
    surface: BEAN_SCENE_COLORS.white,
    onSurface: BEAN_SCENE_COLORS.darkBlue,
    surfaceVariant: '#F4F7F8',
    onSurfaceVariant: BEAN_SCENE_COLORS.midBlue,
    outline: BEAN_SCENE_COLORS.lightGrey,
    outlineVariant: BEAN_SCENE_COLORS.darkGold
  }
}
