import React, { useEffect, useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ActivityIndicator, Badge, Icon, IconButton, Text } from 'react-native-paper'
import BeanSceneLogo from '../components/BeanSceneLogo.js'
import OfflineBanner from '../components/OfflineBanner.js'
import { useAuth } from '../context/AuthContext.js'
import { useCart } from '../context/CartContext.js'
import CartScreen from '../screens/CartScreen.js'
import LoginScreen from '../screens/LoginScreen.js'
import ManageMenuScreen from '../screens/ManageMenuScreen.js'
import ManageStaffScreen from '../screens/ManageStaffScreen.js'
import MenuScreen from '../screens/MenuScreen.js'
import OrdersScreen from '../screens/OrdersScreen.js'
import ReportsScreen from '../screens/ReportsScreen.js'
import { BEAN_SCENE_COLORS, BEAN_SCENE_FONTS } from '../theme/beanSceneTheme.js'

const TABLET_BREAKPOINT = 768

const STAFF_TABS = [
  { key: 'Menu', label: 'Menu', icon: 'silverware-fork-knife', Component: MenuScreen },
  { key: 'Cart', label: 'Cart', icon: 'cart-outline', Component: CartScreen },
  { key: 'Orders', label: 'Orders', icon: 'clipboard-list-outline', Component: OrdersScreen }
]

const MANAGER_TABS = [
  { key: 'Manage', label: 'Manage', icon: 'food-variant', Component: ManageMenuScreen },
  { key: 'Staff', label: 'Staff', icon: 'account-group-outline', Component: ManageStaffScreen },
  { key: 'Reports', label: 'Reports', icon: 'chart-box-outline', Component: ReportsScreen }
]

/**
 * Responsive application navigation shell handling session bootstrap, RBAC routes,
 * bottom tabs on narrow viewports, and a left navigation rail on wide/tablet viewports.
 *
 * @returns {React.JSX.Element} Active screen shell based on auth state and viewport width.
 */
export default function AppNavigator () {
  const { user, isBootstrapping, isAuthenticated, isManager, logout } = useAuth()
  const { itemCount } = useCart()
  const { width } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const isWideLayout = width >= TABLET_BREAKPOINT

  const [activeTab, setActiveTab] = useState('Menu')
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const accessibleTabs = useMemo(() => {
    return isManager ? [...STAFF_TABS, ...MANAGER_TABS] : STAFF_TABS
  }, [isManager])

  useEffect(() => {
    setActiveTab('Menu')
  }, [user?.id])

  useEffect(() => {
    if (!accessibleTabs.some((tab) => tab.key === activeTab)) {
      setActiveTab('Menu')
    }
  }, [accessibleTabs, activeTab])

  /**
   * Signs out the authenticated user and resets navigation back to LoginScreen.
   *
   * @returns {Promise<void>} Resolves once logout completes.
   */
  async function handleLogout () {
    if (isLoggingOut) {
      return
    }
    setIsLoggingOut(true)
    try {
      await logout()
    } finally {
      setIsLoggingOut(false)
    }
  }

  if (isBootstrapping) {
    return (
      <View style={styles.bootstrapContainer}>
        <BeanSceneLogo variant='secondary' width={isWideLayout ? 180 : 150} />
        <ActivityIndicator
          size='large'
          color={BEAN_SCENE_COLORS.lightBlue}
          style={styles.bootstrapSpinner}
        />
        <Text style={styles.bootstrapText}>Restoring staff session...</Text>
      </View>
    )
  }

  if (!isAuthenticated) {
    return <LoginScreen />
  }

  const currentTab = accessibleTabs.find((tab) => tab.key === activeTab) || accessibleTabs[0]
  const ActiveScreen = currentTab.Component
  const displayName = user?.getFullName() || user?.email || ''

  return (
    <View style={styles.shell}>
      <View
        style={[
          styles.topAppBar,
          {
            paddingTop: insets.top + 6,
            paddingLeft: Math.max(insets.left, 10),
            paddingRight: Math.max(insets.right, 8)
          }
        ]}
      >
        <BeanSceneLogo
          variant='secondary'
          width={isWideLayout ? 150 : 120}
          style={styles.topBarLogo}
        />

        <View style={styles.topBarActions}>
          {isWideLayout && displayName ? (
            <Text style={styles.staffName} numberOfLines={1}>
              {displayName}
            </Text>
          ) : null}

          <View style={[styles.rolePill, isManager ? styles.managerPill : styles.staffPill]}>
            <Text style={[styles.rolePillText, isManager ? styles.managerPillText : styles.staffPillText]}>
              {isManager ? 'Manager' : 'Staff'}
            </Text>
          </View>

          <IconButton
            icon='logout'
            iconColor={BEAN_SCENE_COLORS.white}
            size={22}
            onPress={handleLogout}
            disabled={isLoggingOut}
            style={styles.logoutButton}
            accessibilityLabel='Sign out'
          />
        </View>
      </View>

      <OfflineBanner />

      {isWideLayout ? (
        <View style={styles.wideBody}>
          <View
            style={[
              styles.navRail,
              {
                paddingLeft: insets.left,
                paddingBottom: insets.bottom
              }
            ]}
          >
            <ScrollView
              contentContainerStyle={styles.navRailContent}
              showsVerticalScrollIndicator={false}
            >
              {accessibleTabs.map((tab) => {
                const isActive = tab.key === currentTab.key
                return (
                  <Pressable
                    key={tab.key}
                    onPress={() => setActiveTab(tab.key)}
                    style={({ pressed }) => [
                      styles.railItem,
                      pressed && styles.navItemPressed
                    ]}
                    accessibilityRole='tab'
                    accessibilityState={{ selected: isActive }}
                    accessibilityLabel={tab.label}
                  >
                    <View style={[styles.railIconPill, isActive && styles.activeIndicator]}>
                      <Icon
                        source={tab.icon}
                        size={22}
                        color={isActive ? BEAN_SCENE_COLORS.darkBlue : BEAN_SCENE_COLORS.midBlue}
                      />
                      {tab.key === 'Cart' && itemCount > 0 ? (
                        <Badge size={18} style={styles.cartBadge}>
                          {itemCount > 99 ? '99+' : itemCount}
                        </Badge>
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.navLabel,
                        isActive && styles.navLabelActive
                      ]}
                      numberOfLines={1}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                )
              })}
            </ScrollView>
          </View>

          <View style={[styles.screenArea, { paddingRight: insets.right, paddingBottom: insets.bottom }]}>
            <ActiveScreen onNavigate={setActiveTab} />
          </View>
        </View>
      ) : (
        <View style={styles.portraitBody}>
          <View style={styles.screenArea}>
            <ActiveScreen onNavigate={setActiveTab} />
          </View>

          <View
            style={[
              styles.bottomBar,
              {
                paddingBottom: Math.max(insets.bottom, 6),
                paddingLeft: insets.left,
                paddingRight: insets.right
              }
            ]}
          >
            {accessibleTabs.map((tab) => {
              const isActive = tab.key === currentTab.key
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => setActiveTab(tab.key)}
                  style={({ pressed }) => [
                    styles.bottomTabItem,
                    pressed && styles.navItemPressed
                  ]}
                  accessibilityRole='tab'
                  accessibilityState={{ selected: isActive }}
                  accessibilityLabel={tab.label}
                >
                  <View style={[styles.bottomIconPill, isActive && styles.activeIndicator]}>
                    <Icon
                      source={tab.icon}
                      size={22}
                      color={isActive ? BEAN_SCENE_COLORS.darkBlue : BEAN_SCENE_COLORS.midBlue}
                    />
                    {tab.key === 'Cart' && itemCount > 0 ? (
                      <Badge size={18} style={styles.cartBadge}>
                        {itemCount > 99 ? '99+' : itemCount}
                      </Badge>
                    ) : null}
                  </View>
                  <Text
                    style={[
                      styles.navLabel,
                      isActive && styles.navLabelActive
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.85}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              )
            })}
          </View>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  bootstrapContainer: {
    flex: 1,
    backgroundColor: BEAN_SCENE_COLORS.darkBlue,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24
  },
  bootstrapSpinner: {
    marginTop: 20,
    marginBottom: 14
  },
  bootstrapText: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 15,
    color: BEAN_SCENE_COLORS.white
  },
  shell: {
    flex: 1,
    backgroundColor: BEAN_SCENE_COLORS.white
  },
  topAppBar: {
    backgroundColor: BEAN_SCENE_COLORS.darkBlue,
    paddingBottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  topBarLogo: {
    paddingVertical: 4,
    paddingHorizontal: 4
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1
  },
  staffName: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 14,
    color: BEAN_SCENE_COLORS.white,
    maxWidth: 200
  },
  rolePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16
  },
  managerPill: {
    backgroundColor: BEAN_SCENE_COLORS.gold
  },
  staffPill: {
    backgroundColor: BEAN_SCENE_COLORS.midBlue
  },
  rolePillText: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    fontSize: 13,
    lineHeight: 16
  },
  managerPillText: {
    color: BEAN_SCENE_COLORS.darkBlue
  },
  staffPillText: {
    color: BEAN_SCENE_COLORS.white
  },
  logoutButton: {
    minWidth: 48,
    minHeight: 48,
    margin: 0
  },
  portraitBody: {
    flex: 1,
    minHeight: 0
  },
  wideBody: {
    flex: 1,
    flexDirection: 'row',
    minWidth: 0,
    minHeight: 0
  },
  screenArea: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    backgroundColor: BEAN_SCENE_COLORS.white
  },
  navRail: {
    width: 88,
    backgroundColor: BEAN_SCENE_COLORS.white,
    borderRightWidth: 1,
    borderRightColor: BEAN_SCENE_COLORS.lightGrey
  },
  navRailContent: {
    paddingVertical: 12,
    gap: 6
  },
  railItem: {
    minHeight: 60,
    paddingVertical: 6,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4
  },
  railIconPill: {
    width: 56,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center'
  },
  bottomBar: {
    flexDirection: 'row',
    backgroundColor: BEAN_SCENE_COLORS.white,
    borderTopWidth: 1,
    borderTopColor: BEAN_SCENE_COLORS.lightGrey,
    paddingTop: 6
  },
  bottomTabItem: {
    flex: 1,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
    gap: 3
  },
  bottomIconPill: {
    width: 48,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  activeIndicator: {
    backgroundColor: '#E3F2F5'
  },
  navItemPressed: {
    opacity: 0.75
  },
  navLabel: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    lineHeight: 16,
    color: BEAN_SCENE_COLORS.midBlue,
    textAlign: 'center'
  },
  navLabelActive: {
    fontFamily: BEAN_SCENE_FONTS.bold,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: 0,
    backgroundColor: BEAN_SCENE_COLORS.gold,
    color: BEAN_SCENE_COLORS.darkBlue,
    fontFamily: BEAN_SCENE_FONTS.bold,
    fontSize: 11
  }
})
