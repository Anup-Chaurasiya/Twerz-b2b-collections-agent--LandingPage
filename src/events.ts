import type { Scenario } from './recovery'

type BrowserEvent =
  | { name: 'demo_started' | 'receipt_confirmed_demo' | 'early_access_clicked' }
  | { name: 'scenario_selected'; scenario: Scenario }

type Sink<T> = (event: T) => void | Promise<void>

declare global {
  interface Window {
    vasooliGuardEvent?: Sink<BrowserEvent>
  }
}

// No queue, persistence or default destination. Delivery never gates a user action.
export async function deliver<T>(sink: Sink<T> | undefined, event: T) {
  try {
    await sink?.(event)
  } catch {
    // Do not log adapter errors, which may include request details.
  }
}

export function track(event: BrowserEvent) {
  if (window.vasooliGuardEvent) void deliver(window.vasooliGuardEvent, event)
}
