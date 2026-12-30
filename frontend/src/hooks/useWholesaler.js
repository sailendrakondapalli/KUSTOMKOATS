import { useState, useEffect } from 'react'
import { useAuthStore } from '../store/authStore'
import { supabase } from '../lib/supabase'

/**
 * Hook to check if current user is an approved wholesaler/dealer
 * @returns {Object} - { isWholesaler: boolean, userType: 'regular'|'dealer'|'wholesaler'|'distributor', loading: boolean }
 */
export function useWholesaler() {
  const { user } = useAuthStore()
  const [isWholesaler, setIsWholesaler] = useState(false)
  const [userType, setUserType] = useState('regular')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function checkWholesalerStatus() {
      if (!user?.email) {
        setIsWholesaler(false)
        setUserType('regular')
        setLoading(false)
        return
      }

      setLoading(true)
      
      try {
        const { data, error } = await supabase
          .from('wholesale_applications')
          .select('status, application_type')
          .eq('email', user.email)
          .eq('status', 'approved')
          .limit(1)

        if (error) {
          console.error('Error checking wholesale status:', error)
          setIsWholesaler(false)
          setUserType('regular')
          setLoading(false)
          return
        }

        if (data && data.length > 0) {
          const applicationType = String(data[0].application_type || 'dealer').trim().toLowerCase()
          setIsWholesaler(true)
          setUserType(applicationType) // 'dealer', 'wholesaler', or 'distributor'
        } else {
          setIsWholesaler(false)
          setUserType('regular')
        }
      } catch (err) {
        console.error('Error in checkWholesalerStatus:', err)
        setIsWholesaler(false)
        setUserType('regular')
      }

      setLoading(false)
    }

    checkWholesalerStatus()
  }, [user])

  return { isWholesaler, userType, loading }
}
