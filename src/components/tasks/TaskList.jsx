import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useTaskStore } from '../../store/taskStore'
import { MoreVerticalIcon, PlusIcon } from '../icons'
import TaskForm from './TaskForm'
import TaskItem from './TaskItem'

export default function TaskList() {
  const { t } = useTranslation()
  const tasks = useTaskStore((state) => state.tasks)
  const clearCompleted = useTaskStore((state) => state.clearCompleted)
  const menuId = useId()
  const menuRef = useRef(null)
  const [adding, setAdding] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const hasCompleted = tasks.some((task) => task.done)

  useEffect(() => {
    if (!menuOpen) return undefined

    const handlePointerDown = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false)
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [menuOpen])

  const handleClearCompleted = () => {
    setMenuOpen(false)
    if (!hasCompleted) return
    if (window.confirm(t('tasks.clearCompletedConfirm'))) clearCompleted()
  }

  return (
    <section id="tasks" className="mt-2.5 w-full scroll-mt-6 text-on-page">
      <div className="flex items-center justify-between gap-3 px-1">
        <h2 className="text-base font-bold tracking-tight">{t('tasks.title')}</h2>
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={t('tasks.menuLabel')}
            title={t('tasks.menuLabel')}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-controls={menuOpen ? menuId : undefined}
            className="grid size-7 place-items-center rounded-lg bg-black/10 text-on-page transition-colors hover:bg-black/20 dark:bg-white/10 dark:hover:bg-white/15"
          >
            <MoreVerticalIcon />
          </button>
          {menuOpen ? (
            <div
              id={menuId}
              role="menu"
              className="absolute right-0 top-full z-20 mt-1.5 min-w-44 overflow-hidden rounded-control border border-paper-line bg-paper-raised p-1 text-on-paper shadow-card"
            >
              <button
                type="button"
                role="menuitem"
                disabled={!hasCompleted}
                onClick={handleClearCompleted}
                className="flex w-full items-center rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors hover:bg-on-paper/10 disabled:pointer-events-none disabled:opacity-45"
              >
                {t('tasks.clearCompleted')}
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-1.5 border-t border-on-page/25" />

      {tasks.length ? (
        <ul className="mt-3 space-y-1.5">
          {tasks.map((task) => (
            <TaskItem key={task.id} task={task} />
          ))}
        </ul>
      ) : null}

      {adding ? (
        <TaskForm onDone={() => setAdding(false)} onClose={() => setAdding(false)} />
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-control border border-dashed border-on-page/40 px-3 text-xs font-semibold text-on-page transition-colors hover:bg-black/10 dark:hover:bg-white/10"
        >
          <span
            aria-hidden="true"
            className="grid size-4 place-items-center rounded-full bg-on-page/25"
          >
            <PlusIcon className="size-3" />
          </span>
          {t('tasks.addTask')}
        </button>
      )}
    </section>
  )
}
