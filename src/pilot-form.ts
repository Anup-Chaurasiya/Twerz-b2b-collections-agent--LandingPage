import { validate, type Errors, type RequestFields } from './pilot'
import { track } from './events'

export function enablePilot(form: HTMLFormElement) {
  const fields = form.querySelector('fieldset')!
  const submit = form.querySelector('button')!
  const label = submit.querySelector('span')!
  const status = document.getElementById('request-status')!
  const alert = document.getElementById('request-error')!
  const controls = form.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select')
  const initialLabel = label.textContent

  function showErrors(errors: Errors) {
    for (const control of controls) {
      const message = errors[control.name as keyof RequestFields]
      document.getElementById(control.id + '-error')!.textContent = message ?? ''
      if (message) control.setAttribute('aria-invalid', 'true')
      else control.removeAttribute('aria-invalid')
    }
    const first = form.querySelector<HTMLElement>('[aria-invalid=true]')
    if (first) {
      alert.textContent = 'Check the highlighted fields and try again.'
      first.focus()
    }
    return Boolean(first)
  }

  function retry(message: string) {
    const fallback = document.createElement('a')
    fallback.href = '/contact/'
    fallback.textContent = 'Contact support'
    alert.replaceChildren(message + ' ', fallback)
    label.textContent = 'Try again'
  }

  form.addEventListener('input', event => {
    const field = event.target as HTMLInputElement | HTMLSelectElement
    field.removeAttribute('aria-invalid')
    document.getElementById(field.id + '-error')!.textContent = ''
    alert.textContent = ''
    label.textContent = initialLabel
  })

  form.addEventListener('submit', async event => {
    event.preventDefault()
    if (fields.disabled || form.hidden) return
    alert.textContent = ''
    const { fields: data, errors } = validate(Object.fromEntries(new FormData(form)))
    if (showErrors(errors)) return
    const offline = 'You’re offline. Reconnect and try again. Your entries are still here.'
    if (!navigator.onLine) return retry(offline)

    fields.disabled = true
    form.setAttribute('aria-busy', 'true')
    label.textContent = 'Saving…'
    status.textContent = 'Saving your request…'
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 12_000)
    try {
      const response = await fetch(form.action, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data), signal: controller.signal, redirect: 'error',
        credentials: 'omit', cache: 'no-store', mode: 'same-origin', referrerPolicy: 'no-referrer',
      })
      if (response.status === 429) return retry('Too many attempts. Wait a minute, then try again.')
      const result = await response.json()
      if (response.status === 422 && result?.errors) {
        fields.disabled = false
        if (showErrors(result.errors)) return
      }
      if (response.status !== 200 || result?.ok !== true) throw new Error()
      track({ name: 'generate_lead' })
      form.reset()
      form.hidden = true
      document.getElementById('request-title')!.textContent = 'Request received'
      status.textContent = 'Your request is on file. Anup may contact you to discuss the pilot.'
      status.focus()
    } catch {
      retry(navigator.onLine ? 'We couldn’t confirm your request. Your entries are still here. Please try again.' : offline)
    } finally {
      window.clearTimeout(timer)
      form.removeAttribute('aria-busy')
      if (!form.hidden) {
        status.textContent = ''
        fields.disabled = false
        if (label.textContent === 'Saving…') label.textContent = initialLabel
        if (document.activeElement === document.body) submit.focus()
      }
    }
  })
  fields.disabled = false
}
