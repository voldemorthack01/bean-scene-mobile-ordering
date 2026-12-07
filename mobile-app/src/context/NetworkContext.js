import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { AppState } from 'react-native'
import NetInfo from '@react-native-community/netinfo'

const NetworkContext = createContext(null)

/**
 * Provides live network connectivity status and AppState foreground lifecycle tracking.
 *
 * @param {object} props - Component props.
 * @param {React.ReactNode} props.children - Descendant components.
 * @returns {React.JSX.Element} Context provider wrapping the application tree.
 */
export function NetworkProvider ({ children }) {
  const [networkState, setNetworkState] = useState({
    isConnected: true,
    isInternetReachable: true
  })
  const [appState, setAppState] = useState(AppState.currentState || 'active')
  const [lastForegroundAt, setLastForegroundAt] = useState(() => Date.now())
  const appStateRef = useRef(AppState.currentState || 'active')

  useEffect(() => {
    let isMounted = true

    const handleNetInfoChange = (state) => {
      if (!isMounted || !state) {
        return
      }
      setNetworkState({
        isConnected: state.isConnected !== false,
        isInternetReachable: state.isInternetReachable
      })
    }

    const unsubscribeNetInfo = NetInfo.addEventListener(handleNetInfoChange)

    NetInfo.fetch()
      .then(handleNetInfoChange)
      .catch(() => {})

    const appStateSubscription = AppState.addEventListener('change', (nextAppState) => {
      if (!isMounted) {
        return
      }
      if (appStateRef.current !== 'active' && nextAppState === 'active') {
        setLastForegroundAt(Date.now())
      }
      appStateRef.current = nextAppState
      setAppState(nextAppState)
    })

    return () => {
      isMounted = false
      unsubscribeNetInfo()
      appStateSubscription.remove()
    }
  }, [])

  const isConnected = networkState.isConnected
  const isOffline = networkState.isConnected === false || networkState.isInternetReachable === false

  const value = useMemo(() => ({
    isConnected,
    isOffline,
    appState,
    lastForegroundAt
  }), [isConnected, isOffline, appState, lastForegroundAt])

  return (
    <NetworkContext.Provider value={value}>
      {children}
    </NetworkContext.Provider>
  )
}

/**
 * Accesses live network connectivity and AppState foreground timestamps from NetworkContext.
 *
 * @returns {{
 *   isConnected: boolean,
 *   isOffline: boolean,
 *   appState: string,
 *   lastForegroundAt: number
 * }} Network and lifecycle context value.
 */
export function useNetwork () {
  const context = useContext(NetworkContext)
  if (!context) {
    throw new Error('useNetwork must be used within a NetworkProvider')
  }
  return context
}
