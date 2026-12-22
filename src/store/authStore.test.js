import { beforeEach, describe, expect, it, vi } from 'vitest'

const { mockAuth } = vi.hoisted(() => ({
  mockAuth: {
    onAuthStateChange: vi.fn(),
    getSession: vi.fn(),
    signInWithOAuth: vi.fn(),
    signInWithPassword: vi.fn(),
    signUp: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    updateUser: vi.fn(),
    signOut: vi.fn(),
  },
}))

vi.mock('../services/supabase', () => ({
  supabase: { auth: mockAuth },
}))

import { getAuthErrorKey, useAuthStore } from './authStore'

beforeEach(() => {
  vi.clearAllMocks()
  useAuthStore.setState({
    ready: false,
    status: 'signedOut',
    user: null,
    error: null,
    syncStatus: 'idle',
  })
})

describe('getAuthErrorKey', () => {
  it('maps Supabase error codes and messages', () => {
    expect(getAuthErrorKey({ code: 'invalid_credentials' }, 'fallback')).toBe('invalidCredentials')
    expect(getAuthErrorKey({ code: 'EMAIL_NOT_CONFIRMED' }, 'fallback')).toBe('emailNotConfirmed')
    expect(getAuthErrorKey({ message: 'User already registered' }, 'fallback')).toBe('emailInUse')
    expect(getAuthErrorKey({ message: 'Password should be at least 6 characters' })).toBe(
      'weakPassword',
    )
    expect(getAuthErrorKey({ message: 'Email rate limit exceeded' }, 'fallback')).toBe(
      'rateLimited',
    )
    expect(getAuthErrorKey({ message: 'Email link is invalid or has expired' }, 'fallback')).toBe(
      'linkExpired',
    )
    expect(getAuthErrorKey({ message: 'Something unexpected' }, 'signInFailed')).toBe(
      'signInFailed',
    )
  })
})

describe('auth store actions', () => {
  it('signs in with email and password', async () => {
    mockAuth.signInWithPassword.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null })

    const ok = await useAuthStore.getState().signInWithPassword('you@example.com', 'secret12')

    expect(ok).toBe(true)
    expect(mockAuth.signInWithPassword).toHaveBeenCalledWith({
      email: 'you@example.com',
      password: 'secret12',
    })
    expect(useAuthStore.getState().error).toBeNull()
  })

  it('stores a friendly error key when email sign-in fails', async () => {
    mockAuth.signInWithPassword.mockResolvedValue({
      error: { code: 'invalid_credentials', message: 'Invalid login credentials' },
    })

    const ok = await useAuthStore.getState().signInWithPassword('you@example.com', 'wrong')

    expect(ok).toBe(false)
    expect(useAuthStore.getState().error).toBe('invalidCredentials')
  })

  it('reports whether sign-up needs email confirmation', async () => {
    mockAuth.signUp.mockResolvedValue({ data: { user: { id: 'u1' }, session: null }, error: null })

    const result = await useAuthStore.getState().signUpWithPassword('you@example.com', 'secret12')

    expect(result).toEqual({ ok: true, needsConfirmation: true })
    expect(mockAuth.signUp).toHaveBeenCalledWith({
      email: 'you@example.com',
      password: 'secret12',
      options: { emailRedirectTo: window.location.origin },
    })
  })

  it('finishes sign-up immediately when Supabase returns a session', async () => {
    mockAuth.signUp.mockResolvedValue({
      data: { user: { id: 'u1' }, session: { access_token: 'token' } },
      error: null,
    })

    const result = await useAuthStore.getState().signUpWithPassword('you@example.com', 'secret12')

    expect(result).toEqual({ ok: true, needsConfirmation: false })
  })

  it('maps an existing-account sign-up error', async () => {
    mockAuth.signUp.mockResolvedValue({
      error: { code: 'user_already_exists', message: 'User already registered' },
    })

    const result = await useAuthStore.getState().signUpWithPassword('you@example.com', 'secret12')

    expect(result).toEqual({ ok: false, needsConfirmation: false })
    expect(useAuthStore.getState().error).toBe('emailInUse')
  })

  it('sends password-reset emails to the reset page', async () => {
    mockAuth.resetPasswordForEmail.mockResolvedValue({ error: null })

    const ok = await useAuthStore.getState().requestPasswordReset('you@example.com')

    expect(ok).toBe(true)
    expect(mockAuth.resetPasswordForEmail).toHaveBeenCalledWith('you@example.com', {
      redirectTo: `${window.location.origin}/reset-password`,
    })
  })

  it('maps same-password errors when updating a password', async () => {
    mockAuth.updateUser.mockResolvedValue({
      error: { code: 'same_password', message: 'New password should be different' },
    })

    const ok = await useAuthStore.getState().updatePassword('secret12')

    expect(ok).toBe(false)
    expect(useAuthStore.getState().error).toBe('samePassword')
  })

  it('clears the user and error state on sign-out', async () => {
    mockAuth.signOut.mockResolvedValue({ error: null })
    useAuthStore.setState({
      status: 'signedIn',
      user: { id: 'u1' },
      error: 'signInFailed',
      syncStatus: 'error',
    })

    await useAuthStore.getState().signOut()

    expect(useAuthStore.getState()).toMatchObject({
      status: 'signedOut',
      user: null,
      error: null,
      syncStatus: 'idle',
    })
  })
})
