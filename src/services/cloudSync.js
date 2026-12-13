import { useExamStore } from '../store/examStore'
import { useSessionStore } from '../store/sessionStore'
import { useSettingsStore } from '../store/settingsStore'
import { useTaskStore } from '../store/taskStore'
import { normalizeExamDate } from '../utils/reports'
import { normalizeSessions } from '../utils/sessions'
import { normalizeSettings, pickSettings } from '../utils/settings'
import { normalizeSubjects, normalizeTaskState } from '../utils/tasks'
import {
  getStorageNamespace,
  loadExam,
  loadSessions,
  loadSettings,
  loadTaskState,
  saveExam,
  saveSessions,
  saveSettings,
  saveTaskState,
  setStorageNamespace,
} from './storage'
import { supabase } from './supabase'

function taskFromRow(row) {
  return {
    id: row.id,
    name: row.name,
    subjectId: row.subject_id,
    estimate: row.estimate,
    completedPomodoros: row.completed_pomodoros,
    done: row.done,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function taskToRow(uid, task) {
  return {
    user_id: uid,
    id: task.id,
    name: task.name,
    subject_id: task.subjectId ?? null,
    estimate: task.estimate,
    completed_pomodoros: task.completedPomodoros,
    done: Boolean(task.done),
    created_at: task.createdAt,
    updated_at: task.updatedAt ?? task.createdAt,
  }
}

function sessionFromRow(row) {
  return {
    id: row.id,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    minutes: row.minutes,
    subjectId: row.subject_id,
    taskId: row.task_id,
    mode: row.mode,
  }
}

function sessionToRow(uid, session) {
  return {
    user_id: uid,
    id: session.id,
    started_at: session.startedAt,
    ended_at: session.endedAt,
    minutes: session.minutes,
    subject_id: session.subjectId ?? null,
    task_id: session.taskId ?? null,
    mode: session.mode,
  }
}

async function fetchCloudState(uid) {
  const [profile, subjects, tasks, sessions] = await Promise.all([
    supabase.from('profiles').select('*').eq('user_id', uid).maybeSingle(),
    supabase.from('subjects').select('*').eq('user_id', uid),
    supabase.from('tasks').select('*').eq('user_id', uid),
    supabase.from('sessions').select('*').eq('user_id', uid),
  ])

  for (const result of [profile, subjects, tasks, sessions]) {
    if (result.error) throw result.error
  }

  return {
    profile: profile.data ?? null,
    subjects: subjects.data ?? [],
    tasks: tasks.data ?? [],
    sessions: sessions.data ?? [],
  }
}

function readLocalState() {
  return {
    settings: loadSettings(),
    tasks: loadTaskState(),
    sessions: loadSessions(),
    exam: loadExam(),
  }
}

function readGuestState() {
  const previous = getStorageNamespace()
  setStorageNamespace(null)
  const state = readLocalState()
  setStorageNamespace(previous)
  return state
}

function writeLocalState(uid, state) {
  setStorageNamespace(uid)
  saveSettings(normalizeSettings(state.settings))
  saveTaskState(normalizeTaskState(state.tasks))
  saveSessions(normalizeSessions(state.sessions))
  saveExam({ date: normalizeExamDate(state.exam?.date) })
}

function reloadStores() {
  useSettingsStore.getState().reload()
  useTaskStore.getState().reload()
  useSessionStore.getState().reload()
  useExamStore.getState().reload()
}

function unionById(local, cloud) {
  const map = new Map(local.map((item) => [item.id, item]))
  for (const item of cloud) {
    if (!map.has(item.id)) map.set(item.id, item)
  }
  return [...map.values()]
}

function mergeTasks(local, cloud) {
  const map = new Map(local.map((task) => [task.id, task]))
  for (const task of cloud) {
    const existing = map.get(task.id)
    if (!existing || Date.parse(task.updatedAt) > Date.parse(existing.updatedAt)) {
      map.set(task.id, task)
    }
  }
  return [...map.values()]
}

export function mergeStates(local, cloud) {
  const cloudSubjects = cloud.subjects.map((row) => ({
    id: row.id,
    name: row.name,
    color: row.color,
  }))
  const localSubjects = local.tasks.subjects.filter((subject) => !subject.nameKey)
  const subjects = normalizeSubjects([...localSubjects, ...cloudSubjects])

  return {
    settings: normalizeSettings(cloud.profile?.settings),
    exam: { date: normalizeExamDate(cloud.profile?.exam_date) },
    tasks: normalizeTaskState({
      subjects,
      tasks: mergeTasks(local.tasks.tasks, cloud.tasks.map(taskFromRow)),
      activeTaskId: local.tasks.activeTaskId,
    }),
    sessions: unionById(local.sessions, cloud.sessions.map(sessionFromRow)),
  }
}

async function deleteMissing(table, uid, ids) {
  const query = supabase.from(table).delete().eq('user_id', uid)
  const { error } = ids.length ? await query.not('id', 'in', `(${ids.join(',')})`) : await query
  if (error) throw error
}

export async function pushState(uid) {
  if (!supabase) return
  const settings = useSettingsStore.getState()
  const taskState = useTaskStore.getState()
  const sessions = useSessionStore.getState().sessions
  const examDate = useExamStore.getState().date
  const now = new Date().toISOString()

  const profile = await supabase.from('profiles').upsert(
    {
      user_id: uid,
      settings: pickSettings(settings),
      exam_date: normalizeExamDate(examDate),
      updated_at: now,
    },
    { onConflict: 'user_id' },
  )
  if (profile.error) throw profile.error

  const subjects = taskState.subjects.filter((subject) => !subject.nameKey)
  if (subjects.length) {
    const { error } = await supabase.from('subjects').upsert(
      subjects.map((subject) => ({
        user_id: uid,
        id: subject.id,
        name: subject.name,
        color: subject.color ?? null,
        updated_at: now,
      })),
      { onConflict: 'user_id,id' },
    )
    if (error) throw error
  }
  await deleteMissing(
    'subjects',
    uid,
    subjects.map((subject) => subject.id),
  )

  if (taskState.tasks.length) {
    const { error } = await supabase.from('tasks').upsert(
      taskState.tasks.map((task) => taskToRow(uid, task)),
      { onConflict: 'user_id,id' },
    )
    if (error) throw error
  }
  await deleteMissing(
    'tasks',
    uid,
    taskState.tasks.map((task) => task.id),
  )

  if (sessions.length) {
    const { error } = await supabase.from('sessions').upsert(
      sessions.map((session) => sessionToRow(uid, session)),
      { onConflict: 'user_id,id' },
    )
    if (error) throw error
  }
}

export async function syncAccount(uid) {
  if (!supabase) return
  setStorageNamespace(uid)
  const cloud = await fetchCloudState(uid)

  if (!cloud.profile) {
    writeLocalState(uid, readGuestState())
  } else {
    writeLocalState(uid, mergeStates(readLocalState(), cloud))
  }

  reloadStores()
  await pushState(uid)
}

export function leaveAccount() {
  setStorageNamespace(null)
  reloadStores()
}
