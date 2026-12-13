import { useEffect, useId, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '../../store/authStore'
import { CloseIcon } from '../icons'
import Button from '../ui/Button'

export default function AccountModal({ onClose }) {
  const { t } = useTranslation()
  const dialogRef = useRef(null)
  const titleId = useId()
  const descriptionId = useId()

  const status = useAuthStore((state) => state.status)
  const user = useAuthStore((state) => state.user)
  const error = useAuthStore((state) => state.error)
  const syncStatus = useAuthStore((state) => state.syncStatus)
  const signInWithGoogle = useAuthStore((state) => state.signInWithGoogle)
  const signOut = useAuthStore((state) => state.signOut)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return undefined

    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal()
    } else {
      dialog.setAttribute('open', '')
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  const handleCancel = (event) => {
    event.preventDefault()
    onClose()
  }

  const handleBackdropPointerDown = (event) => {
    if (event.target === event.currentTarget) onClose()
  }

  const handleSignOut = async () => {
    await signOut()
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onClose={onClose}
      onCancel={handleCancel}
      onPointerDown={handleBackdropPointerDown}
      className="m-auto w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-card bg-paper text-on-paper shadow-card"
    >
      <div className="paper-scope">
        <div className="flex items-start justify-between gap-4 border-b border-paper-line px-5 py-4">
          <div>
            <h2 id={titleId} className="font-display text-2xl font-bold tracking-tight">
              {t('account.title')}
            </h2>
            <p id={descriptionId} className="mt-1 text-sm text-on-paper-muted">
              {user ? t('account.signedInAs', { email: user.email }) : t('account.subtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('account.close')}
            title={t('account.close')}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-on-paper/10 text-on-paper transition-colors duration-150 hover:bg-on-paper/15"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="space-y-4 px-5 py-5">
          {user ? (
            <>
              <p className="text-sm text-on-paper-muted">{t('account.syncNote')}</p>
              {syncStatus === 'error' ? (
                <p className="rounded-control bg-tomato-soft px-3 py-2 text-xs text-on-paper-muted">
                  {t('account.syncError')}
                </p>
              ) : null}
              <Button variant="paperOutline" size="md" onClick={handleSignOut}>
                {t('account.signOut')}
              </Button>
            </>
          ) : (
            <>
              {error ? (
                <p className="rounded-control bg-tomato-soft px-3 py-2 text-xs text-on-paper-muted">
                  {t('account.signInError')}
                </p>
              ) : null}
              <Button
                variant="accent"
                size="md"
                onClick={signInWithGoogle}
                disabled={status === 'loading'}
              >
                {t('account.continueWithGoogle')}
              </Button>
            </>
          )}
        </div>
      </div>
    </dialog>
  )
}
