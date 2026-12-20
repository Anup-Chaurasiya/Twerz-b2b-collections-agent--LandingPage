import type { Scenario } from './recovery'

export const countedEvents = ['page_view', 'demo_started', 'pricing_view', 'booking_click'] as const
export const countEndpoint = '/api/events'

type BrowserEvent =
  | { name: typeof countedEvents[number] }
  | { name: 'receipt_confirmed_demo' | 'early_access_clicked' | 'generate_lead' | 'file_download' }
  | { name: 'scenario_selected'; scenario: Scenario }

type Sink<T> = (event: T) => void | Promise<void>

declare global {
  interface Window {
    analyticsEvent?: (name: BrowserEvent['name']) => void
    twerzEvent?: Sink<BrowserEvent>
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
  if (window.analyticsEvent) void deliver(window.analyticsEvent, event.name)
  if (window.twerzEvent) void deliver(window.twerzEvent, event)
}
