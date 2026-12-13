import { describe, expect, it } from 'vitest'
import { mergeStates } from './cloudSync'

function task(id, name, updatedAt) {
  return {
    id,
    name,
    subjectId: null,
    estimate: 1,
    completedPomodoros: 0,
    done: false,
    createdAt: updatedAt,
    updatedAt,
  }
}

function session(id) {
  return {
    id,
    startedAt: '2026-01-01T00:00:00.000Z',
    endedAt: '2026-01-01T00:25:00.000Z',
    minutes: 25,
    subjectId: null,
    taskId: null,
    mode: 'pomodoro',
  }
}

function cloudTask(id, name, updatedAt) {
  return {
    id,
    name,
    subject_id: null,
    estimate: 1,
    completed_pomodoros: 0,
    done: false,
    created_at: updatedAt,
    updated_at: updatedAt,
  }
}

function cloudSession(id) {
  return {
    id,
    started_at: '2026-01-02T00:00:00.000Z',
    ended_at: '2026-01-02T00:25:00.000Z',
    minutes: 25,
    subject_id: null,
    task_id: null,
    mode: 'pomodoro',
  }
}

function localState() {
  return {
    settings: { theme: 'light' },
    exam: { date: '2026-01-01' },
    tasks: {
      subjects: [],
      tasks: [
        task('shared', 'Local older', '2026-01-01T00:00:00.000Z'),
        task('local', 'Local only', '2026-01-02T00:00:00.000Z'),
      ],
      activeTaskId: 'local',
    },
    sessions: [session('local')],
  }
}

function cloudState() {
  return {
    profile: { settings: { theme: 'dark' }, exam_date: '2026-02-02' },
    subjects: [{ id: 'subj_chem', name: 'Chem', color: '#7a4fb3' }],
    tasks: [
      cloudTask('shared', 'Cloud newer', '2026-03-01T00:00:00.000Z'),
      cloudTask('remote', 'Cloud only', '2026-03-01T00:00:00.000Z'),
    ],
    sessions: [cloudSession('remote')],
  }
}

describe('cloud merge', () => {
  it('lets the newest task win and unions the rest', () => {
    const merged = mergeStates(localState(), cloudState())
    const tasks = Object.fromEntries(merged.tasks.tasks.map((item) => [item.id, item]))

    expect(tasks.shared.name).toBe('Cloud newer')
    expect(tasks.local.name).toBe('Local only')
    expect(tasks.remote.name).toBe('Cloud only')
    expect(merged.tasks.activeTaskId).toBe('local')
    expect(merged.sessions.map((item) => item.id).sort()).toEqual(['local', 'remote'])
  })

  it('prefers cloud settings and exam date, and adds custom subjects', () => {
    const merged = mergeStates(localState(), cloudState())

    expect(merged.settings.theme).toBe('dark')
    expect(merged.exam.date).toBe('2026-02-02')
    expect(merged.tasks.subjects.some((subject) => subject.id === 'subj_chem')).toBe(true)
  })

  it('keeps a newer local task over the cloud copy', () => {
    const local = localState()
    local.tasks.tasks[0] = task('shared', 'Local newer', '2026-04-01T00:00:00.000Z')

    const merged = mergeStates(local, cloudState())
    const shared = merged.tasks.tasks.find((item) => item.id === 'shared')

    expect(shared.name).toBe('Local newer')
  })
})
