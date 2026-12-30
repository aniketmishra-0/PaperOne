export type LiveEventType =
  | 'announcement'
  | 'batches'
  | 'tests'
  | 'taxonomy'
  | 'policy'
  | 'layout'
  | 'doubts'

export type LiveEvent = {
  type: LiveEventType
  version: number
  ts: number
  text?: string
}

type Subscriber = (event: LiveEvent) => void

let version = 1
const subscribers = new Set<Subscriber>()

export function getLiveVersion() {
  return version
}

export function subscribeLiveEvents(cb: Subscriber) {
  subscribers.add(cb)
  return () => {
    subscribers.delete(cb)
  }
}

export function emitLiveEvent(type: LiveEventType, extra?: { text?: string }) {
  version++
  const event: LiveEvent = {
    type,
    version,
    ts: Date.now(),
    ...(extra?.text !== undefined ? { text: extra.text } : {}),
  }
  for (const cb of subscribers) {
    try {
      cb(event)
    } catch {
      subscribers.delete(cb)
    }
  }
  return event
}
