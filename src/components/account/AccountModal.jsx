import { useEffect, useId, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { CloseIcon } from '../icons'
import AuthForm from './AuthForm'

export default function AccountModal({ onClose }) {
  const { t } = useTranslation()
  const dialogRef = useRef(null)
  const titleId = useId()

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

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={handleCancel}
      onPointerDown={handleBackdropPointerDown}
      className="m-auto w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-card bg-paper text-on-paper shadow-card"
    >
      <div className="paper-scope relative max-h-[88svh] overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">
        <button
          type="button"
          onClick={onClose}
          aria-label={t('account.close')}
          title={t('account.close')}
          className="absolute right-5 top-5 z-10 grid size-9 shrink-0 place-items-center rounded-full bg-on-paper/10 text-on-paper transition-colors duration-150 hover:bg-on-paper/15"
        >
          <CloseIcon />
        </button>
        <AuthForm titleId={titleId} onAuthenticated={onClose} />
      </div>
    </dialog>
  )
}
