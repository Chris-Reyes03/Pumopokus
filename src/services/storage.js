import { normalizeExam } from '../utils/reports'
import { normalizeSessions } from '../utils/sessions'
import { normalizeSettings } from '../utils/settings'
import { normalizeTaskState, pickTaskState } from '../utils/tasks'

export const STORAGE_SCHEMA_VERSION = 1
export const STORAGE_KEYS = {
  settings: 'pumopokus.settings',
  tasks: 'pumopokus.tasks',
  sessions: 'pumopokus.sessions',
  exam: 'pumopokus.exam',
  timer: 'pumopokus.timer',
}

const STORAGE_ROOT = 'pumopokus'
let activeNamespace = null

export function setStorageNamespace(uid) {
  activeNamespace = uid ? String(uid) : null
}

export function getStorageNamespace() {
  return activeNamespace
}

function scopedKey(key) {
  if (!activeNamespace) return key
  const suffix = key.startsWith(`${STORAGE_ROOT}.`) ? key.slice(STORAGE_ROOT.length + 1) : key
  return `${STORAGE_ROOT}.${activeNamespace}.${suffix}`
}

function getStorage() {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

function readEnvelope(key) {
  const storage = getStorage()
  if (!storage) return null

  try {
    const raw = storage.getItem(key)
    if (!raw) return null
    const envelope = JSON.parse(raw)
    if (!envelope || typeof envelope !== 'object') return null
    if (envelope.schemaVersion !== STORAGE_SCHEMA_VERSION) return null
    return envelope.data ?? null
  } catch {
    return null
  }
}

function writeEnvelope(key, data) {
  const storage = getStorage()
  if (!storage) return false

  try {
    storage.setItem(
      key,
      JSON.stringify({
        schemaVersion: STORAGE_SCHEMA_VERSION,
        data,
        updatedAt: new Date().toISOString(),
      }),
    )
    return true
  } catch {
    return false
  }
}

export function readVersioned(key) {
  return readEnvelope(scopedKey(key))
}

export function writeVersioned(key, data) {
  return writeEnvelope(scopedKey(key), data)
}

export function loadSettings() {
  return normalizeSettings(readVersioned(STORAGE_KEYS.settings))
}

export function saveSettings(settings) {
  return writeVersioned(STORAGE_KEYS.settings, settings)
}

export function loadTaskState() {
  return normalizeTaskState(readVersioned(STORAGE_KEYS.tasks))
}

export function saveTaskState(state) {
  return writeVersioned(STORAGE_KEYS.tasks, pickTaskState(state))
}

export function loadSessions() {
  return normalizeSessions(readVersioned(STORAGE_KEYS.sessions))
}

export function saveSessions(sessions) {
  return writeVersioned(STORAGE_KEYS.sessions, { sessions })
}

export function loadExam() {
  return normalizeExam(readVersioned(STORAGE_KEYS.exam))
}

export function saveExam(exam) {
  return writeVersioned(STORAGE_KEYS.exam, normalizeExam(exam))
}

export function loadTimerState() {
  return readEnvelope(STORAGE_KEYS.timer)
}

export function saveTimerState(state) {
  return writeEnvelope(STORAGE_KEYS.timer, state)
}
