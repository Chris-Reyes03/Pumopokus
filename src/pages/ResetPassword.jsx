import { useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router'
import Button from '../components/ui/Button'
import { isCloudEnabled } from '../services/supabase'
import { useAuthStore } from '../store/authStore'

export default function ResetPassword() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const passwordId = useId()
  const ready = useAuthStore((state) => state.ready)
  const user = useAuthStore((state) => state.user)
  const error = useAuthStore((state) => state.error)
  const clearError = useAuthStore((state) => state.clearError)
  const updatePassword = useAuthStore((state) => state.updatePassword)
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [updated, setUpdated] = useState(false)

  useEffect(() => {
    clearError()
  }, [clearError])

  if (!isCloudEnabled) return <Navigate to="/" replace />

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (pending) return
    setPending(true)
    const ok = await updatePassword(password)
    setPending(false)
    if (!ok) return
    setPassword('')
    setUpdated(true)
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-8 sm:px-6 sm:py-12">
      <div className="paper-scope rounded-card bg-paper p-5 text-on-paper shadow-card sm:p-7">
        {!ready ? (
          <p role="status" className="py-6 text-center text-sm text-on-paper-muted">
            {t('account.loading')}
          </p>
        ) : updated ? (
          <>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {t('account.resetPassword.successTitle')}
            </h1>
            <p className="mt-2 text-sm leading-6 text-on-paper-muted">
              {t('account.resetPassword.successBody')}
            </p>
            <Button
              variant="accent"
              size="lg"
              className="mt-5 w-full"
              onClick={() => navigate('/account')}
            >
              {t('account.resetPassword.goToAccount')}
            </Button>
          </>
        ) : !user ? (
          <>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {t('account.resetPassword.invalidTitle')}
            </h1>
            <p className="mt-2 text-sm leading-6 text-on-paper-muted">
              {t('account.resetPassword.invalidBody')}
            </p>
            <Button
              variant="paperOutline"
              size="lg"
              className="mt-5 w-full"
              onClick={() => navigate('/account')}
            >
              {t('account.resetPassword.requestNew')}
            </Button>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {t('account.resetPassword.title')}
            </h1>
            <p className="mt-2 text-sm leading-6 text-on-paper-muted">
              {t('account.resetPassword.subtitle')}
            </p>
            {error ? (
              <p
                role="alert"
                className="mt-4 rounded-control bg-tomato-soft px-3 py-2 text-xs text-on-paper-muted"
              >
                {t(`account.errors.${error}`)}
              </p>
            ) : null}
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor={passwordId} className="text-xs font-semibold">
                  {t('account.resetPassword.password')}
                </label>
                <input
                  id={passwordId}
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={t('account.resetPassword.passwordPlaceholder')}
                  className="mt-1.5 h-11 w-full rounded-control border border-paper-line bg-paper-raised px-3 text-sm text-on-paper placeholder:text-on-paper-muted"
                />
              </div>
              <Button
                type="submit"
                variant="accent"
                size="lg"
                className="w-full"
                disabled={pending}
              >
                {pending ? t('account.resetPassword.pending') : t('account.resetPassword.action')}
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
