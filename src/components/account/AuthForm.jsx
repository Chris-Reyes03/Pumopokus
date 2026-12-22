import { useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '../../store/authStore'
import { GoogleIcon } from '../icons'
import Button from '../ui/Button'

const FORM_MODES = ['signIn', 'signUp', 'forgot']

export default function AuthForm({ onAuthenticated, titleId }) {
  const { t } = useTranslation()
  const generatedTitleId = useId()
  const fieldId = useId()
  const headingId = titleId ?? generatedTitleId
  const emailId = `${fieldId}-email`
  const passwordId = `${fieldId}-password`

  const error = useAuthStore((state) => state.error)
  const clearError = useAuthStore((state) => state.clearError)
  const signInWithGoogle = useAuthStore((state) => state.signInWithGoogle)
  const signInWithPassword = useAuthStore((state) => state.signInWithPassword)
  const signUpWithPassword = useAuthStore((state) => state.signUpWithPassword)
  const requestPasswordReset = useAuthStore((state) => state.requestPasswordReset)

  const [mode, setMode] = useState('signIn')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [noticeEmail, setNoticeEmail] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    clearError()
  }, [clearError])

  const switchMode = (nextMode) => {
    clearError()
    setPassword('')
    setMode(nextMode)
  }

  const handleSignIn = async () => {
    setPending(true)
    const ok = await signInWithPassword(email.trim(), password)
    setPending(false)
    if (!ok) return
    setPassword('')
    onAuthenticated?.()
  }

  const handleSignUp = async () => {
    setPending(true)
    const { ok, needsConfirmation } = await signUpWithPassword(email.trim(), password)
    setPending(false)
    if (!ok) return
    setPassword('')
    if (needsConfirmation) {
      setNoticeEmail(email.trim())
      setMode('checkEmail')
      return
    }
    onAuthenticated?.()
  }

  const handleForgot = async () => {
    setPending(true)
    const ok = await requestPasswordReset(email.trim())
    setPending(false)
    if (!ok) return
    setNoticeEmail(email.trim())
    setMode('resetSent')
  }

  const handleGoogle = async () => {
    if (pending) return
    setPending(true)
    await signInWithGoogle()
    setPending(false)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (pending) return
    if (mode === 'signIn') handleSignIn()
    else if (mode === 'signUp') handleSignUp()
    else if (mode === 'forgot') handleForgot()
  }

  let titleKey = 'account.forms.signIn.title'
  let subtitleKey = 'account.forms.signIn.subtitle'
  if (mode === 'signUp') {
    titleKey = 'account.forms.signUp.title'
    subtitleKey = 'account.forms.signUp.subtitle'
  } else if (mode === 'forgot') {
    titleKey = 'account.forms.forgot.title'
    subtitleKey = 'account.forms.forgot.subtitle'
  } else if (mode === 'checkEmail') {
    titleKey = 'account.forms.checkEmail.title'
    subtitleKey = 'account.forms.checkEmail.body'
  } else if (mode === 'resetSent') {
    titleKey = 'account.forms.resetSent.title'
    subtitleKey = 'account.forms.resetSent.body'
  }

  const actionLabel = t(
    mode === 'signUp'
      ? 'account.forms.signUp.action'
      : mode === 'forgot'
        ? 'account.forms.forgot.action'
        : 'account.forms.signIn.action',
  )
  const pendingLabel = t(
    mode === 'signUp'
      ? 'account.forms.signUp.pending'
      : mode === 'forgot'
        ? 'account.forms.forgot.pending'
        : 'account.forms.signIn.pending',
  )
  const isFormMode = FORM_MODES.includes(mode)

  return (
    <div className="w-full">
      <h2 id={headingId} className="pr-10 text-2xl font-bold tracking-tight sm:text-3xl">
        {t(titleKey)}
      </h2>
      <p className="mt-2 text-sm leading-6 text-on-paper-muted">
        {t(subtitleKey, { email: noticeEmail })}
      </p>

      {error && isFormMode ? (
        <p
          role="alert"
          className="mt-4 rounded-control bg-tomato-soft px-3 py-2 text-xs text-on-paper-muted"
        >
          {t(`account.errors.${error}`)}
        </p>
      ) : null}

      {isFormMode ? (
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor={emailId} className="text-xs font-semibold">
              {t('account.fields.email')}
            </label>
            <input
              id={emailId}
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder={t('account.fields.emailPlaceholder')}
              className="mt-1.5 h-11 w-full rounded-control border border-paper-line bg-paper-raised px-3 text-sm text-on-paper placeholder:text-on-paper-muted"
            />
          </div>

          {mode !== 'forgot' ? (
            <div>
              {mode === 'signIn' ? (
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor={passwordId} className="text-xs font-semibold">
                    {t('account.fields.password')}
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="rounded-md text-xs font-semibold text-tomato transition-opacity hover:opacity-80"
                  >
                    {t('account.forms.forgot.link')}
                  </button>
                </div>
              ) : (
                <label htmlFor={passwordId} className="text-xs font-semibold">
                  {t('account.fields.password')}
                </label>
              )}
              <input
                id={passwordId}
                type="password"
                required
                minLength={mode === 'signUp' ? 6 : undefined}
                autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={
                  mode === 'signUp' ? t('account.fields.passwordPlaceholder') : undefined
                }
                className="mt-1.5 h-11 w-full rounded-control border border-paper-line bg-paper-raised px-3 text-sm text-on-paper placeholder:text-on-paper-muted"
              />
            </div>
          ) : null}

          <Button type="submit" variant="accent" size="lg" className="w-full" disabled={pending}>
            {pending ? pendingLabel : actionLabel}
          </Button>
        </form>
      ) : null}

      {mode === 'forgot' ? (
        <p className="mt-4 text-center">
          <button
            type="button"
            onClick={() => switchMode('signIn')}
            className="rounded-md text-sm font-semibold text-tomato transition-opacity hover:opacity-80"
          >
            {t('account.backToSignIn')}
          </button>
        </p>
      ) : null}

      {mode === 'checkEmail' || mode === 'resetSent' ? (
        <Button
          variant="paperOutline"
          size="lg"
          className="mt-5 w-full"
          onClick={() => switchMode('signIn')}
        >
          {t('account.backToSignIn')}
        </Button>
      ) : null}

      {mode === 'signIn' || mode === 'signUp' ? (
        <>
          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-paper-line" />
            <span className="text-xs font-medium uppercase tracking-wider text-on-paper-muted">
              {t('account.divider')}
            </span>
            <span className="h-px flex-1 bg-paper-line" />
          </div>
          <Button
            variant="paperOutline"
            size="lg"
            className="w-full"
            onClick={handleGoogle}
            disabled={pending}
          >
            <GoogleIcon className="size-5" />
            {t('account.continueWithGoogle')}
          </Button>
          <p className="mt-5 text-center text-sm text-on-paper-muted">
            {mode === 'signIn' ? t('account.switch.newHere') : t('account.switch.haveAccount')}{' '}
            <button
              type="button"
              onClick={() => switchMode(mode === 'signIn' ? 'signUp' : 'signIn')}
              className="rounded-md font-semibold text-tomato transition-opacity hover:opacity-80"
            >
              {mode === 'signIn' ? t('account.switch.createAccount') : t('account.switch.signIn')}
            </button>
          </p>
        </>
      ) : null}
    </div>
  )
}
