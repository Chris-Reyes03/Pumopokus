import { create } from 'zustand'
import { supabase } from '../services/supabase'

let unsubscribe = null

export const useAuthStore = create((set) => ({
  ready: false,
  status: 'loading',
  user: null,
  error: null,
  syncStatus: 'idle',
  setSyncStatus: (syncStatus) => set({ syncStatus }),

  init: async () => {
    if (!supabase) {
      set({ ready: true, status: 'signedOut', user: null })
      return
    }

    if (!unsubscribe) {
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        set({
          ready: true,
          status: session ? 'signedIn' : 'signedOut',
          user: session?.user ?? null,
        })
      })
      unsubscribe = () => data.subscription.unsubscribe()
    }

    const { data } = await supabase.auth.getSession()
    set({
      ready: true,
      status: data.session ? 'signedIn' : 'signedOut',
      user: data.session?.user ?? null,
    })
  },

  signInWithGoogle: async () => {
    if (!supabase) return
    set({ error: null })
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) set({ error: error.message })
  },

  signOut: async () => {
    if (!supabase) return
    await supabase.auth.signOut()
    set({ status: 'signedOut', user: null })
  },
}))
