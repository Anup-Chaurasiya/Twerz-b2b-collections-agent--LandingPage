// One fictional invoice and one possible bank receipt. All amounts are in paise.
export const principal = 24_000_000
export const promised = 10_000_000

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2,
})
export const formatINR = (paise: number) => inr.format(paise / 100)

export type Scenario = 'promise' | 'claim' | 'challan'
export type Recovery =
  | { scenario: 'promise' | 'claim'; step: 'check' | 'confirmed' | 'missing' }
  | { scenario: 'challan'; step: 'locate' | 'proof' }

export type RecoveryEvent =
  | { type: 'select'; scenario: Scenario }
  | { type: 'confirm' | 'noReceipt' | 'review' | 'reset' }

export const initial: Recovery = { scenario: 'promise', step: 'check' }

export function recover(state: Recovery, event: RecoveryEvent): Recovery {
  switch (event.type) {
    case 'reset':
      return initial
    case 'select':
      return event.scenario === 'challan'
        ? { scenario: 'challan', step: 'locate' }
        : { scenario: event.scenario, step: 'check' }
    case 'review':
      return state.step === 'locate' ? { ...state, step: 'proof' } : state
    case 'confirm':
      return state.step === 'check' && promised <= balances(state).outstanding
        ? { ...state, step: 'confirmed' } : state
    case 'noReceipt':
      return state.step === 'check' ? { ...state, step: 'missing' } : state
  }
}

export function balances(state: Recovery) {
  const received = state.step === 'confirmed' ? promised : 0
  return { received, outstanding: principal - received }
}
