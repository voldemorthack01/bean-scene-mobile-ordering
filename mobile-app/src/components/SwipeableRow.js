import React, { useCallback, useEffect, useRef } from 'react'
import { Animated, Platform, StyleSheet, View } from 'react-native'
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler'

const DEFAULT_RIGHT_WIDTH = 96

/**
 * Swipe-left row wrapper built with react-native-gesture-handler v3 pan gestures
 * and React Native Animated (no Reanimated worklet dependency required).
 *
 * @param {object} props - Component props.
 * @param {React.ReactNode} props.children - Foreground card or row content.
 * @param {(close: () => void) => React.ReactNode} [props.renderRightActions] - Renders right-side action revealed on swipe-left.
 * @param {number} [props.rightWidth=96] - Width in pixels of the revealed right action area.
 * @param {boolean} [props.enabled=true] - Whether swipe-left gestures are enabled.
 * @param {object} [props.containerStyle] - Optional style for the outer wrapper.
 * @returns {React.JSX.Element} Swipeable container wrapping the row content.
 */
export default function SwipeableRow ({
  children,
  renderRightActions,
  rightWidth = DEFAULT_RIGHT_WIDTH,
  enabled = true,
  containerStyle
}) {
  const translateX = useRef(new Animated.Value(0)).current
  const startOffsetRef = useRef(0)
  const currentOffsetRef = useRef(0)
  const useNativeDriver = Platform.OS !== 'web'

  const springTo = useCallback((target) => {
    currentOffsetRef.current = target
    Animated.spring(translateX, {
      toValue: target,
      useNativeDriver,
      bounciness: 0,
      speed: 20
    }).start()
  }, [translateX, useNativeDriver])

  const close = useCallback(() => {
    springTo(0)
  }, [springTo])

  useEffect(() => {
    if (!enabled) {
      currentOffsetRef.current = 0
      translateX.setValue(0)
    }
  }, [enabled, translateX])

  const panGesture = usePanGesture({
    disableReanimated: true,
    enabled: Boolean(enabled && renderRightActions),
    activeOffsetX: [-12, 12],
    failOffsetY: [-10, 10],
    onBegin: () => {
      startOffsetRef.current = currentOffsetRef.current
    },
    onUpdate: (event) => {
      const next = Math.min(0, Math.max(-rightWidth, startOffsetRef.current + event.translationX))
      currentOffsetRef.current = next
      translateX.setValue(next)
    },
    onFinalize: (event) => {
      const projected = startOffsetRef.current + event.translationX + event.velocityX * 0.08
      const shouldOpen = !event.canceled && projected <= -(rightWidth * 0.45)
      springTo(shouldOpen ? -rightWidth : 0)
    }
  })

  return (
    <View style={[styles.container, containerStyle]}>
      {enabled && renderRightActions ? (
        <View style={[styles.rightActions, { width: rightWidth }]}>
          {renderRightActions(close)}
        </View>
      ) : null}

      <GestureDetector gesture={panGesture} touchAction='pan-y'>
        <Animated.View style={[styles.foreground, { transform: [{ translateX }] }]}>
          {children}
        </Animated.View>
      </GestureDetector>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 8
  },
  rightActions: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    zIndex: 0,
    justifyContent: 'center',
    alignItems: 'stretch'
  },
  foreground: {
    zIndex: 1
  }
})
