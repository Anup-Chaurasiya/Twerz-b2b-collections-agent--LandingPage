import { balances, formatINR, initial, recover, type RecoveryEvent, type Scenario } from './recovery'
import { enablePilot } from './pilot-form'
import { track } from './events'

function enableDemo(root: HTMLElement) {
  const find = (selector: string) => root.querySelector<HTMLElement>(selector)!
  const panel = find('.recovery')
  const intro = find('.intro')
  const trace = find('details')
  const reset = find('#reset')
  const sample = find('.sample')
  const replies = root.querySelectorAll<HTMLInputElement>('input[name="reply"]')
  const status = find('[role="status"]')
  let state = initial
  let opener = find('.secondary')

  function update(event: RecoveryEvent) {
    const previous = state
    state = recover(state, event)
    const { scenario, step } = state
    if (event.type === 'select' && scenario !== previous.scenario) {
      track({ name: 'scenario_selected', scenario })
    }
    if (previous.step !== 'confirmed' && step === 'confirmed') track({ name: 'receipt_confirmed_demo' })
    const { received, outstanding } = balances(state)
    replies.forEach(input => { input.checked = input.value === scenario })
    root.querySelectorAll('[data-reply]').forEach(node => {
      node.toggleAttribute('hidden', node.getAttribute('data-reply') !== scenario)
    })
    root.querySelectorAll('[data-step]').forEach(node => {
      node.toggleAttribute('hidden', node.getAttribute('data-step') !== step)
    })
    root.querySelectorAll('[data-outstanding]').forEach(node => {
      node.textContent = formatINR(outstanding)
    })
    find('#received').textContent = formatINR(received)
    find('#bank-status').textContent = step === 'confirmed' ? 'Received' : step === 'missing' ? 'Not found' : 'Pending'
    find('.stamp').textContent = step === 'confirmed' ? 'Partly paid' : '38 days overdue'

    // Keep every value synchronous. Replacing the cue cancels any unfinished CSS sequence.
    sample.dataset.cue = step === 'confirmed' ? 'receipt'
      : event.type === 'select' && scenario === 'promise' ? 'promise' : ''

    if (panel.hidden) {
      status.textContent = ''
      return
    }
    const outcome = step === 'check' ? find('.check-replies > :not([hidden])') : find(`[data-step="${step}"]`)
    const heading = outcome.querySelector('h2')!
    const showResult = step !== 'check' && step !== 'locate'
    if (event.type === 'reset') find('input:checked').focus()
    if (showResult) {
      heading.tabIndex = -1
      heading.focus()
    }
    // Focus announces the result heading. Announce the reply only on a scenario change.
    status.textContent = [
      event.type === 'reset' ? 'Sample reset.' : '',
      showResult ? '' : find('.note:not([hidden]) p:last-child').textContent + ' ' + heading.textContent + '.',
      outcome.querySelector('p')!.textContent,
      'Confirmed receipts ' + formatINR(received) + '. Outstanding ' + formatINR(outstanding) + '.',
    ].join(' ')
  }

  function showDemo(mode: 'trace' | 'direct' | 'back') {
    const open = mode !== 'back'
    if (open && panel.hidden) track({ name: 'demo_started' })
    intro.hidden = trace.hidden = open
    panel.hidden = reset.hidden = !open
    root.classList.toggle('is-active', open)
    update({ type: 'reset' })
    if (mode === 'trace') sample.dataset.cue = 'promise'
    if (!open) opener.focus()
  }

  // Keep the native disclosure as a fallback when JavaScript is unavailable.
  for (const trigger of [opener, find('summary')]) {
    trigger.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      opener = trigger
      showDemo('trace')
    })
  }
  replies.forEach(input => input.addEventListener('change', () => {
    update({ type: 'select', scenario: input.value as Scenario })
  }))
  find('#confirm').onclick = () => update({ type: 'confirm' })
  find('#no-receipt').onclick = () => update({ type: 'noReceipt' })
  find('#review').onclick = () => update({ type: 'review' })
  reset.onclick = () => update({ type: 'reset' })
  find('#back').onclick = () => showDemo('back')
  // The pilot link uses normal anchor navigation. Keep any work already done on the sample.
  document.querySelector<HTMLAnchorElement>('#pilot a[href="#demo"]')?.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    if (panel.hidden) showDemo('trace')
  })
  if (location.hash === '#demo') showDemo('direct')
}

// A non-modal popover must not cover the next control in the tab order.
const booking = document.getElementById('booking')
booking?.addEventListener('focusout', event => {
  if (event.relatedTarget instanceof Node && !booking.contains(event.relatedTarget)) booking.hidePopover()
})

const demo = document.getElementById('demo')
if (demo) enableDemo(demo)
const pilot = document.querySelector<HTMLFormElement>('#pilot-form')
if (pilot) enablePilot(pilot)
for (const link of document.querySelectorAll('a[href="#pilot"], a[href="/#pilot"]')) {
  link.addEventListener('click', () => track({ name: 'early_access_clicked' }))
}
