import { useEffect, useRef } from 'react'
import { leaveAccount, pushState, syncAccount } from '../services/cloudSync'
import { isCloudEnabled } from '../services/supabase'
import { useAuthStore } from '../store/authStore'
import { useExamStore } from '../store/examStore'
import { useSessionStore } from '../store/sessionStore'
import { useSettingsStore } from '../store/settingsStore'
import { useTaskStore } from '../store/taskStore'

const PUSH_DELAY = 1200

export function useCloudSync() {
  const ready = useAuthStore((state) => state.ready)
  const uid = useAuthStore((state) => state.user?.id ?? null)
  const syncing = useRef(false)

  useEffect(() => {
    if (!isCloudEnabled || !ready) return undefined
    if (!uid) {
      leaveAccount()
      return undefined
    }

    const { setSyncStatus } = useAuthStore.getState()
    let cancelled = false
    let pushTimer = null
    let unsubscribers = []

    const run = (task) => {
      if (syncing.current) return
      if (pushTimer) clearTimeout(pushTimer)
      syncing.current = true
      setSyncStatus('syncing')
      task()
        .then(() => {
          if (!cancelled) setSyncStatus('idle')
        })
        .catch(() => {
          if (!cancelled) setSyncStatus('error')
        })
        .finally(() => {
          if (!cancelled) syncing.current = false
        })
    }

    const syncNow = () => run(() => syncAccount(uid))
    const schedulePush = () => {
      if (syncing.current) return
      if (pushTimer) clearTimeout(pushTimer)
      pushTimer = setTimeout(() => run(() => pushState(uid)), PUSH_DELAY)
    }

    syncNow()
    unsubscribers = [useSettingsStore, useTaskStore, useSessionStore, useExamStore].map((store) =>
      store.subscribe(schedulePush),
    )

    window.addEventListener('focus', schedulePush)
    window.addEventListener('online', schedulePush)

    return () => {
      cancelled = true
      syncing.current = false
      if (pushTimer) clearTimeout(pushTimer)
      unsubscribers.forEach((unsubscribe) => unsubscribe())
      window.removeEventListener('focus', schedulePush)
      window.removeEventListener('online', schedulePush)
    }
  }, [ready, uid])
}
