import {
  DEFAULT_DURATIONS,
  LONG_BREAK_INTERVAL,
  MAX_LONG_BREAK_INTERVAL,
  MODE_LIST,
  MODES,
} from '../constants/modes'

const TIMER_STATUSES = ['idle', 'running', 'paused']

export function minutesToMs(minutes) {
  return Math.round(minutes * 60 * 1000)
}

export function formatTime(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function getRemainingFraction(remainingMs, durationMs) {
  if (!Number.isFinite(durationMs) || durationMs <= 0) return 0
  return Math.min(1, Math.max(0, remainingMs / durationMs))
}

export function getNextMode(mode, pomodorosInCycle, interval = LONG_BREAK_INTERVAL) {
  if (mode === MODES.pomodoro) {
    const completed = pomodorosInCycle + 1
    return {
      mode: completed >= interval ? MODES.longBreak : MODES.shortBreak,
      pomodorosInCycle: Math.min(completed, interval),
    }
  }
  if (mode === MODES.longBreak) {
    return { mode: MODES.pomodoro, pomodorosInCycle: 0 }
  }
  return { mode: MODES.pomodoro, pomodorosInCycle }
}

export function getSkipTransition(mode, pomodorosInCycle, interval = LONG_BREAK_INTERVAL) {
  if (mode === MODES.pomodoro) {
    const next = pomodorosInCycle >= interval ? MODES.longBreak : MODES.shortBreak
    return { mode: next, pomodorosInCycle }
  }
  if (mode === MODES.longBreak) {
    return { mode: MODES.pomodoro, pomodorosInCycle: 0 }
  }
  return { mode: MODES.pomodoro, pomodorosInCycle }
}

export function resolveTheme(theme, prefersDark) {
  if (theme === 'system') return prefersDark ? 'dark' : 'light'
  return theme
}

export function getDurationMs(durations, mode) {
  const minutes = durations?.[mode]
  return minutesToMs(Number.isFinite(minutes) ? minutes : DEFAULT_DURATIONS[mode])
}

export function normalizeTimerState(raw, durations, now = Date.now()) {
  if (!raw || typeof raw !== 'object') return null

  const mode = MODE_LIST.includes(raw.mode) ? raw.mode : MODES.pomodoro
  const fallbackDuration = getDurationMs(durations, mode)
  const durationMs =
    Number.isFinite(raw.durationMs) && raw.durationMs > 0 ? raw.durationMs : fallbackDuration
  const pomodorosInCycle = Number.isInteger(raw.pomodorosInCycle)
    ? Math.min(MAX_LONG_BREAK_INTERVAL, Math.max(0, raw.pomodorosInCycle))
    : 0
  const status = TIMER_STATUSES.includes(raw.status) ? raw.status : 'idle'

  const idle = {
    mode,
    status: 'idle',
    endAt: null,
    startedAt: null,
    durationMs: fallbackDuration,
    remainingMs: fallbackDuration,
    pomodorosInCycle,
  }

  if (status === 'idle') return idle

  if (status === 'running') {
    if (!Number.isFinite(raw.endAt)) return idle
    return {
      mode,
      status: 'running',
      endAt: raw.endAt,
      startedAt: Number.isFinite(raw.startedAt) ? raw.startedAt : null,
      durationMs,
      remainingMs: Math.min(durationMs, Math.max(0, raw.endAt - now)),
      pomodorosInCycle,
    }
  }

  if (!Number.isFinite(raw.remainingMs) || raw.remainingMs <= 0) return idle
  return {
    mode,
    status: 'paused',
    endAt: null,
    startedAt: Number.isFinite(raw.startedAt) ? raw.startedAt : null,
    durationMs,
    remainingMs: Math.min(durationMs, raw.remainingMs),
    pomodorosInCycle,
  }
}

export function pickTimerState(state) {
  return {
    mode: state.mode,
    status: state.status,
    endAt: state.endAt,
    startedAt: state.startedAt,
    durationMs: state.durationMs,
    remainingMs: state.remainingMs,
    pomodorosInCycle: state.pomodorosInCycle,
  }
}
