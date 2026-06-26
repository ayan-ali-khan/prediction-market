import { createClient } from '@supabase/supabase-js'
import { useEffect, useState } from 'react';

// Create a single client instance outside of React to avoid re-creation on renders
const supabaseClient = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

export function useSupabase() {
  return supabaseClient;
}

export function useUser() {
  const [claims, setClaims] = useState(null)
  const supabase = useSupabase();

  useEffect(() => {
    const loadClaims = async () => {
    const { data, error } = await supabase.auth.getClaims();

    if (error) {
      console.error(error);
      return;
    }

    setClaims(data?.claims ?? null);
  };

  loadClaims();

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange(() => {
    loadClaims();
  });
    return () => subscription.unsubscribe()
  }, [])

  return claims;
}