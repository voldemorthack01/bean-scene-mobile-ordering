import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from './AuthContext.js'
import {
  addOrUpdateCartItem,
  createEmptyCartDraft,
  getAreaFromTable,
  recalculateCartTotal,
  removeCartItemByRef
} from '../utils/cartUtils.js'

const CartContext = createContext(null)

/**
 * Provides shared order draft state and cart mutation actions across screens.
 *
 * @param {object} props - Component props.
 * @param {React.ReactNode} props.children - Descendant components.
 * @returns {React.JSX.Element} CartContext provider tree.
 */
export function CartProvider ({ children }) {
  const { user } = useAuth()
  const [cart, setCart] = useState(() => createEmptyCartDraft())
  const previousUserIdRef = useRef(user?.id || null)

  const addItem = useCallback((menuItem, options = {}) => {
    setCart((prev) => {
      addOrUpdateCartItem(prev, menuItem, options)
      return { ...prev, items: [...prev.items] }
    })
  }, [])

  const updateItemQuantity = useCallback((index, delta) => {
    setCart((prev) => {
      if (!Number.isInteger(index) || index < 0 || index >= prev.items.length) {
        return prev
      }

      const nextQty = Number(prev.items[index].quantity || 0) + Number(delta || 0)
      if (nextQty <= 0) {
        removeCartItemByRef(prev, index)
      } else {
        prev.items[index] = {
          ...prev.items[index],
          quantity: nextQty
        }
        recalculateCartTotal(prev)
      }

      return { ...prev, items: [...prev.items] }
    })
  }, [])

  const updateItemNotes = useCallback((index, dietaryNotes, specialRequest) => {
    setCart((prev) => {
      if (!Number.isInteger(index) || index < 0 || index >= prev.items.length) {
        return prev
      }

      const currentItem = prev.items[index]
      prev.items[index] = {
        ...currentItem,
        dietaryNotes: dietaryNotes !== undefined ? String(dietaryNotes).trim() : currentItem.dietaryNotes,
        specialRequest: specialRequest !== undefined ? String(specialRequest).trim() : currentItem.specialRequest
      }

      return { ...prev, items: [...prev.items] }
    })
  }, [])

  const removeItem = useCallback((index) => {
    setCart((prev) => {
      removeCartItemByRef(prev, index)
      return { ...prev, items: [...prev.items] }
    })
  }, [])

  const setTableNumber = useCallback((tableNumber) => {
    setCart((prev) => {
      const normalized = String(tableNumber || '').trim().toUpperCase()
      return {
        ...prev,
        tableNumber: normalized,
        area: getAreaFromTable(normalized)
      }
    })
  }, [])

  const setOrderNotes = useCallback((notes) => {
    setCart((prev) => ({
      ...prev,
      notes: String(notes ?? '')
    }))
  }, [])

  const clearCart = useCallback(() => {
    setCart(createEmptyCartDraft())
  }, [])

  useEffect(() => {
    const currentUserId = user?.id || null
    if (!currentUserId || (previousUserIdRef.current && previousUserIdRef.current !== currentUserId)) {
      clearCart()
    }
    previousUserIdRef.current = currentUserId
  }, [user?.id, clearCart])

  const itemCount = useMemo(() => {
    return cart.items.reduce((sum, item) => sum + Number(item?.quantity || 0), 0)
  }, [cart.items])

  const value = useMemo(() => ({
    cart,
    itemCount,
    addItem,
    updateItemQuantity,
    updateItemNotes,
    removeItem,
    setTableNumber,
    setOrderNotes,
    clearCart
  }), [
    cart,
    itemCount,
    addItem,
    updateItemQuantity,
    updateItemNotes,
    removeItem,
    setTableNumber,
    setOrderNotes,
    clearCart
  ])

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  )
}

/**
 * Accesses the active Bean Scene order draft and cart manipulation helpers.
 *
 * @returns {{
 *   cart: { tableNumber: string, area: string, items: Array<Object>, notes: string, totalPrice: number },
 *   itemCount: number,
 *   addItem: (menuItem: Object, options?: Object) => void,
 *   updateItemQuantity: (index: number, delta: number) => void,
 *   updateItemNotes: (index: number, dietaryNotes?: string, specialRequest?: string) => void,
 *   removeItem: (index: number) => void,
 *   setTableNumber: (tableNumber: string) => void,
 *   setOrderNotes: (notes: string) => void,
 *   clearCart: () => void
 * }} Shared cart context value.
 */
export function useCart () {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}
