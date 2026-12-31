import { useState, useEffect } from 'react'
import { useAuthStore } from '../store/authStore'
import { wholesaleAPI } from '../services/apiClient'

const WHOLESALE_TYPES = new Set(['dealer', 'wholesaler', 'distributor'])
const ACCESS_CACHE_TTL_MS = 30_000
const accessCache = new Map()

function getCachedAccess(user) {
  const email = String(user.email).trim().toLowerCase()
  const cacheKey = `${user.id}:${email}`
  const cached = accessCache.get(cacheKey)

  if (cached?.promise) return cached.promise
  if (cached && cached.expiresAt > Date.now()) return Promise.resolve(cached.membership)

  const promise = wholesaleAPI.getMyAccess()
    .then((response) => {
      const membership = response?.data || null
      accessCache.set(cacheKey, { membership, expiresAt: Date.now() + ACCESS_CACHE_TTL_MS })
      return membership
    })
    .catch((error) => {
      accessCache.delete(cacheKey)
      throw error
    })

  accessCache.set(cacheKey, { promise })
  return promise
}

/**
 * Check the signed-in user's approved dealer/wholesaler access through the
 * authenticated backend. Regular users cannot SELECT wholesale_applications
 * directly because the table is protected by RLS.
 */
export function useWholesaler() {
  const { user } = useAuthStore()
  const [isWholesaler, setIsWholesaler] = useState(false)
  const [userType, setUserType] = useState('regular')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    const setRegularAccess = () => {
      if (cancelled) return
      setIsWholesaler(false)
      setUserType('regular')
    }

    if (!user?.id || !user?.email) {
      setRegularAccess()
      setLoading(false)
      return () => {
        cancelled = true
      }
    }

    setLoading(true)
    getCachedAccess(user)
      .then((membership) => {
        if (cancelled) return
        const type = String(membership?.user_type || '').trim().toLowerCase()
        const approved = membership?.approved === true && WHOLESALE_TYPES.has(type)
        setIsWholesaler(approved)
        setUserType(approved ? type : 'regular')
      })
      .catch((error) => {
        console.error('Error checking dealer/wholesaler access:', error)
        setRegularAccess()
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [user?.id, user?.email])

  return { isWholesaler, userType, loading }
}
