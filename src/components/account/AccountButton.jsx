import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { isCloudEnabled } from '../../services/supabase'
import { useAuthStore } from '../../store/authStore'
import { UserIcon } from '../icons'
import AccountModal from './AccountModal'

export default function AccountButton() {
  const { t } = useTranslation()
  const user = useAuthStore((state) => state.user)
  const [open, setOpen] = useState(false)

  if (!isCloudEnabled) return null

  const label = user ? t('account.signedInAs', { email: user.email }) : t('account.signIn')

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={label}
        title={label}
        aria-haspopup="dialog"
        className="flex h-9 items-center gap-1.5 rounded-full bg-black/15 px-2.5 text-on-page transition-colors duration-150 hover:bg-black/25 dark:bg-white/10 dark:hover:bg-white/15"
      >
        <UserIcon className="size-4" />
        <span className="hidden text-xs font-semibold sm:inline">
          {user ? t('account.label') : t('account.signIn')}
        </span>
      </button>
      {open ? <AccountModal onClose={() => setOpen(false)} /> : null}
    </>
  )
}
