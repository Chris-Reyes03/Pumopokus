import { create } from 'zustand'
import { supabase } from '../services/supabase'

let unsubscribe = null

const AUTH_ERROR_KEYS = {
  invalid_credentials: 'invalidCredentials',
  email_not_confirmed: 'emailNotConfirmed',
  user_already_exists: 'emailInUse',
  weak_password: 'weakPassword',
  over_email_send_rate_limit: 'rateLimited',
  over_request_rate_limit: 'rateLimited',
  same_password: 'samePassword',
  otp_expired: 'linkExpired',
  session_not_found: 'linkExpired',
}

export function getAuthErrorKey(error, fallback = 'generic') {
  const code = error?.code?.toLowerCase?.()
  if (code && AUTH_ERROR_KEYS[code]) return AUTH_ERROR_KEYS[code]

  const message = (error?.message ?? '').toLowerCase()
  if (message.includes('invalid login credentials')) return 'invalidCredentials'
  if (message.includes('email not confirmed')) return 'emailNotConfirmed'
  if (message.includes('already registered') || message.includes('already exists')) {
    return 'emailInUse'
  }
  if (message.includes('should be different')) return 'samePassword'
  if (message.includes('password should be at least') || message.includes('known to be weak')) {
    return 'weakPassword'
  }
  if (message.includes('rate limit') || message.includes('too many')) return 'rateLimited'
  if (
    message.includes('expired') ||
    message.includes('invalid token') ||
    (message.includes('session') && message.includes('missing'))
  ) {
    return 'linkExpired'
  }
  return fallback
}

export const useAuthStore = create((set) => ({
  ready: false,
  status: 'loading',
  user: null,
  error: null,
  syncStatus: 'idle',
  setSyncStatus: (syncStatus) => set({ syncStatus }),
  clearError: () => set({ error: null }),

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
    if (!supabase) return false
    set({ error: null })
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) {
      set({ error: getAuthErrorKey(error, 'googleFailed') })
      return false
    }
    return true
  },

  signInWithPassword: async (email, password) => {
    if (!supabase) return false
    set({ error: null })
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      set({ error: getAuthErrorKey(error, 'signInFailed') })
      return false
    }
    return true
  },

  signUpWithPassword: async (email, password) => {
    if (!supabase) return { ok: false, needsConfirmation: false }
    set({ error: null })
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin },
    })
    if (error) {
      set({ error: getAuthErrorKey(error, 'signUpFailed') })
      return { ok: false, needsConfirmation: false }
    }
    return { ok: true, needsConfirmation: !data.session }
  },

  requestPasswordReset: async (email) => {
    if (!supabase) return false
    set({ error: null })
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    if (error) {
      set({ error: getAuthErrorKey(error, 'resetFailed') })
      return false
    }
    return true
  },

  updatePassword: async (password) => {
    if (!supabase) return false
    set({ error: null })
    const { error } = await supabase.auth.updateUser({ password })
    if (error) {
      set({ error: getAuthErrorKey(error, 'updatePasswordFailed') })
      return false
    }
    return true
  },

  signOut: async () => {
    if (!supabase) return
    await supabase.auth.signOut()
    set({ status: 'signedOut', user: null, error: null, syncStatus: 'idle' })
  },
}))
