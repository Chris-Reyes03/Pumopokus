import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MODES } from '../constants/modes'

const TIMER_KEY = 'pumopokus.timer'

function writeTimer(data) {
  localStorage.setItem(TIMER_KEY, JSON.stringify({ schemaVersion: 1, data }))
}

describe('timer restore on startup', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.resetModules()
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-23T08:00:00.000Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
    localStorage.clear()
  })

  it('restores a running round using its saved end timestamp', async () => {
    const now = Date.now()
    writeTimer({
      mode: MODES.pomodoro,
      status: 'running',
      endAt: now + 30_000,
      startedAt: now - 30_000,
      durationMs: 60_000,
      remainingMs: 60_000,
      pomodorosInCycle: 2,
    })

    const { useTimerStore } = await import('./timerStore')
    expect(useTimerStore.getState()).toMatchObject({
      mode: MODES.pomodoro,
      status: 'running',
      endAt: now + 30_000,
      durationMs: 60_000,
      remainingMs: 30_000,
      pomodorosInCycle: 2,
    })
  })

  it('keeps an expired round running at zero so it can complete', async () => {
    const now = Date.now()
    writeTimer({
      mode: MODES.pomodoro,
      status: 'running',
      endAt: now - 5_000,
      startedAt: now - 65_000,
      durationMs: 60_000,
      remainingMs: 60_000,
      pomodorosInCycle: 0,
    })

    const { useTimerStore } = await import('./timerStore')
    expect(useTimerStore.getState()).toMatchObject({ status: 'running', remainingMs: 0 })
  })

  it('falls back to a fresh timer when stored state is corrupt', async () => {
    localStorage.setItem(TIMER_KEY, '{broken')

    const { useTimerStore } = await import('./timerStore')
    expect(useTimerStore.getState()).toMatchObject({
      mode: MODES.pomodoro,
      status: 'idle',
      durationMs: 25 * 60_000,
      remainingMs: 25 * 60_000,
    })
  })
})
