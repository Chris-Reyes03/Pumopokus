import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { isCloudEnabled } from '../../services/supabase'
import { useAuthStore } from '../../store/authStore'
import { UserIcon } from '../icons'
import AccountModal from './AccountModal'

const buttonClass =
  'flex h-9 items-center gap-1.5 rounded-full bg-black/15 px-2.5 text-on-page transition-colors duration-150 hover:bg-black/25 dark:bg-white/10 dark:hover:bg-white/15'

export default function AccountButton() {
  const { t } = useTranslation()
  const user = useAuthStore((state) => state.user)
  const [open, setOpen] = useState(false)
  const [failedAvatar, setFailedAvatar] = useState(null)

  if (!isCloudEnabled) return null

  const label = user ? t('account.signedInAs', { email: user.email }) : t('account.signIn')
  const avatarUrl = user?.user_metadata?.avatar_url || user?.user_metadata?.picture || null
  const showAvatar = Boolean(avatarUrl) && failedAvatar !== avatarUrl

  if (user) {
    return (
      <Link to="/account" aria-label={label} title={label} className={buttonClass}>
        {showAvatar ? (
          <img
            src={avatarUrl}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setFailedAvatar(avatarUrl)}
            className="size-4 rounded-full object-cover"
          />
        ) : (
          <UserIcon className="size-4" />
        )}
        <span className="hidden text-xs font-semibold sm:inline">{t('account.label')}</span>
      </Link>
    )
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={label}
        title={label}
        aria-haspopup="dialog"
        className={buttonClass}
      >
        <UserIcon className="size-4" />
        <span className="hidden text-xs font-semibold sm:inline">{t('account.signIn')}</span>
      </button>
      {open ? <AccountModal onClose={() => setOpen(false)} /> : null}
    </>
  )
}
