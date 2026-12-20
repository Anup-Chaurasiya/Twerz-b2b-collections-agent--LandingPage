import './measure'

// Keep the examples readable without scripts. Drafts stay in the current tab.
for (const example of document.querySelectorAll<HTMLElement>('article blockquote, article [lang="hi-Latn"]')) {
  const draft = document.createElement('details')
  const toggle = document.createElement('summary')
  const language = example.lang ? 'Hinglish' : 'English'
  toggle.textContent = 'Edit and copy in ' + language
  const input = document.createElement('textarea')
  input.lang = example.lang || 'en-IN'
  input.setAttribute('aria-label', language + ' reminder')
  input.rows = 5
  input.defaultValue = example.innerText.trim().replace(/TW-1024/g, '[invoice]').replace(/DC-118/g, '[challan]')
    .replace(/₹2,40,000/g, '[balance]').replace(/8 May/g, '[due date]').replace(/machined flanges/g, '[goods]')
    .replace(/₹1,40,000/g, '[balance]').replace(/₹1,00,000|₹1 lakh/g, '[amount]').replace(/Friday/g, '[day]')
  const copy = document.createElement('button')
  copy.type = 'button'
  copy.className = 'button primary'
  copy.textContent = 'Copy draft'
  const status = document.createElement('span')
  status.setAttribute('role', 'status')
  input.oninput = () => { status.textContent = '' }
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(input.value)
      status.textContent = ' Draft copied.'
    } catch {
      input.focus()
      input.select()
      status.textContent = ' Text selected. Use your device’s Copy command.'
    }
  }
  draft.append(toggle, input, copy, status)
  example.after(draft)
}
