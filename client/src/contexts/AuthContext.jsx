import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const AuthContext = createContext(null);

// Supabase v2 stores the full session (including user) in localStorage under
// the storageKey we passed to createClient. Reading it synchronously here
// means we never block the initial render with a spinner when the user is
// already signed in — getSession() still runs in the background to verify
// and refresh the token if needed.
const getStoredUser = () => {
  try {
    const raw = localStorage.getItem('psm-auth-token');
    if (!raw) return null;
    return JSON.parse(raw)?.user ?? null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const storedUser = getStoredUser();
  const [user, setUser] = useState(storedUser);
  const [profile, setProfile] = useState(null);
  // Only show the full-screen spinner on a fresh visit with no stored session.
  // On reload, loading starts false so the app renders immediately.
  const [loading, setLoading] = useState(storedUser === null);
  const qc = useQueryClient();

  // Stable ref so the effect closure always has the current qc
  // without needing qc in the dependency array.
  const qcRef = useRef(qc);
  qcRef.current = qc;

  const fetchProfile = async (userId) => {
    if (!supabase) return null;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) throw error;
      setProfile(data);
      return data;
    } catch (err) {
      console.error('[Auth] Error fetching profile:', err.message);
      setProfile(null);
      return null;
    }
  };

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    const initializeAuth = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) throw error;

        if (session?.user) {
          setUser(session.user);
          fetchProfile(session.user.id); // fire-and-forget — doesn't block the app
        } else {
          setUser(null);
          setProfile(null);
        }
      } catch (err) {
        console.error('[Auth] Initialization error:', err);
        setUser(null);
        setProfile(null);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();

    // INITIAL_SESSION fires synchronously when the listener is registered.
    // We skip it here because initializeAuth() already handles the initial
    // state via getSession(). Handling it twice causes a race condition where
    // a hanging fetchProfile in this handler blocks setLoading(false) on line
    // 71, defeating the safety of the finally block above.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'INITIAL_SESSION') return;

        if (event === 'SIGNED_OUT') {
          qcRef.current.clear();
          setUser(null);
          setProfile(null);
        } else if (session?.user) {
          setUser(session.user);
          fetchProfile(session.user.id); // fire-and-forget — do NOT await here
        }
      }
    );

    return () => subscription?.unsubscribe();
  }, []); // Auth setup runs exactly once on mount — no changing deps needed.

  const signIn = async (email, password) => {
    if (!supabase) throw new Error('Supabase not configured');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    qcRef.current.clear();
  };

  const isAdmin = profile?.role === 'admin';
  const isManager = profile?.role === 'manager' || isAdmin;

  const can = (permission) => {
    if (isAdmin) return true;
    return profile?.permissions?.[permission] === true;
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, signIn, signOut, isAdmin, isManager, can }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
