import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';

const AdminLoader = () => (
  <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#111111' }}>
    <div className="text-center">
      <div className="w-12 h-12 mx-auto mb-4 rounded-full border-4 border-[#CA2A31] border-t-transparent animate-spin" />
      <p className="text-white text-sm">Verifying admin access...</p>
    </div>
  </div>
);

export default function ProtectedAdminRoute({ children }) {
  const { user, loading: authLoading } = useAuthStore();
  const [isAdmin, setIsAdmin] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const checkAdminAccess = async () => {
      if (!user) {
        setChecking(false);
        setIsAdmin(false);
        return;
      }

      try {
        // Check role from users table (or profiles table as fallback)
        let adminFound = false;

        // Try users table first
        const { data: userData } = await supabase
          .from('users')
          .select('role')
          .eq('id', user.id)
          .single();

        if (userData?.role === 'admin') {
          adminFound = true;
        }

        // Fallback: check profiles table
        if (!adminFound) {
          const { data: profileData } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single();

          if (profileData?.role === 'admin') {
            adminFound = true;
          }
        }

        // Last fallback: check Supabase JWT metadata (set via dashboard)
        if (!adminFound) {
          if (user.user_metadata?.role === 'admin' || user.app_metadata?.role === 'admin') {
            adminFound = true;
          }
        }

        if (adminFound) {
          setIsAdmin(true);
        } else {
          setIsAdmin(false);
          toast.error('Access denied. Admin privileges required.');
        }
      } catch (error) {
        console.error('Error checking admin access:', error);
        setIsAdmin(false);
        toast.error('Error verifying admin access');
      } finally {
        setChecking(false);
      }
    };

    checkAdminAccess();
  }, [user]);

  if (authLoading || checking) return <AdminLoader />;
  if (!user) {
    toast.error('Please login to access admin panel');
    return <Navigate to="/login" replace />;
  }
  if (!isAdmin) return <Navigate to="/" replace />;

  return children;
}
