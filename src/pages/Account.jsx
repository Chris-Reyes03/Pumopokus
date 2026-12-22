import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate } from 'react-router'
import AuthForm from '../components/account/AuthForm'
import Button from '../components/ui/Button'
import { isCloudEnabled } from '../services/supabase'
import { useAuthStore } from '../store/authStore'

export default function Account() {
  const { t } = useTranslation()
  const ready = useAuthStore((state) => state.ready)
  const user = useAuthStore((state) => state.user)
  const syncStatus = useAuthStore((state) => state.syncStatus)
  const signOut = useAuthStore((state) => state.signOut)
  const [signingOut, setSigningOut] = useState(false)
  const [failedAvatar, setFailedAvatar] = useState(null)

  if (!isCloudEnabled) return <Navigate to="/" replace />

  const meta = user?.user_metadata ?? {}
  const email = user?.email ?? ''
  const name =
    meta.full_name || meta.name || email.split('@')[0] || t('account.profile.defaultName')
  const avatarUrl = meta.avatar_url || meta.picture || null
  const showAvatar = Boolean(avatarUrl) && failedAvatar !== avatarUrl
  const initial = name.trim().charAt(0).toUpperCase() || '?'
  const provider =
    user?.app_metadata?.provider === 'google'
      ? t('account.profile.providerGoogle')
      : t('account.profile.providerEmail')

  const handleSignOut = async () => {
    if (signingOut) return
    setSigningOut(true)
    await signOut()
    setSigningOut(false)
  }

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="paper-scope rounded-card bg-paper p-5 text-on-paper shadow-card sm:p-7">
        {!ready ? (
          <p role="status" className="py-6 text-center text-sm text-on-paper-muted">
            {t('account.loading')}
          </p>
        ) : !user ? (
          <AuthForm />
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  {t('account.profile.title')}
                </h1>
                <p className="mt-2 text-sm leading-6 text-on-paper-muted">
                  {t('account.profile.subtitle')}
                </p>
              </div>
              <Link
                to="/"
                className="shrink-0 rounded-control border border-on-paper/25 px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-on-paper/5"
              >
                {t('account.backToTimer')}
              </Link>
            </div>

            <div className="mt-6 flex items-center gap-4 rounded-2xl border border-paper-line bg-paper-raised p-4">
              {showAvatar ? (
                <img
                  src={avatarUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={() => setFailedAvatar(avatarUrl)}
                  className="size-16 shrink-0 rounded-full object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="grid size-16 shrink-0 place-items-center rounded-full bg-tomato text-2xl font-bold text-paper"
                >
                  {initial}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-lg font-bold">{name}</p>
                <p className="truncate text-sm text-on-paper-muted">{email}</p>
              </div>
            </div>

            <dl className="mt-5 divide-y divide-paper-line border-y border-paper-line text-sm">
              <div className="flex items-start justify-between gap-4 py-3">
                <dt className="text-on-paper-muted">{t('account.profile.name')}</dt>
                <dd className="min-w-0 break-words text-right font-medium">{name}</dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-3">
                <dt className="text-on-paper-muted">{t('account.profile.email')}</dt>
                <dd className="min-w-0 break-words text-right font-medium">{email}</dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-3">
                <dt className="text-on-paper-muted">{t('account.profile.provider')}</dt>
                <dd className="min-w-0 text-right font-medium">{provider}</dd>
              </div>
            </dl>

            <section className="mt-5 rounded-2xl border border-paper-line bg-paper p-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold">{t('account.sync.title')}</h2>
                {syncStatus === 'syncing' ? (
                  <span className="text-xs text-on-paper-muted">{t('account.sync.syncing')}</span>
                ) : null}
              </div>
              <p className="mt-1 text-sm leading-6 text-on-paper-muted">{t('account.sync.note')}</p>
              {syncStatus === 'error' ? (
                <p
                  role="alert"
                  className="mt-3 rounded-control bg-tomato-soft px-3 py-2 text-xs text-on-paper-muted"
                >
                  {t('account.sync.error')}
                </p>
              ) : null}
            </section>

            <div className="mt-6 flex justify-end">
              <Button
                variant="paperOutline"
                size="md"
                onClick={handleSignOut}
                disabled={signingOut}
              >
                {signingOut ? t('account.signOutPending') : t('account.signOut')}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
