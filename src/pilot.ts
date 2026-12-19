// Shared by the static form, its browser controller and the POST endpoint.
export const endpoint = '/api/early-access'
export const limits = { firstName: 60, businessName: 120, contact: 254 }
export const blockers = [
  'Missed payment promises',
  'Matching transfers to invoices',
  'Missing delivery documents',
  'Disputes over the amount',
  'Getting a reply from the buyer',
  'Something else',
]

export type RequestFields = Record<keyof typeof limits | 'blocker', string>
export type Errors = Partial<RequestFields>

function clean(value: unknown, limit: number) {
  if (typeof value !== 'string' || value.length > limit || /[\p{Cc}\p{Cs}\u2028\u2029\u202a-\u202e\u2066-\u2069]/u.test(value)) return ''
  const text = value.normalize('NFKC').trim().replace(/\s+/gu, ' ')
  return text.length <= limit ? text : ''
}

export function contactKey(value: unknown) {
  const text = clean(value, limits.contact)
  if (text.includes('@')) {
    const [local, domain, extra] = text.toLowerCase().split('@')
    if (extra !== undefined || !domain || !local || local.length > 64 ||
        !/^[a-z0-9.!#$%&'*+\/=?^_`{|}~-]+$/.test(local) || /^\.|\.$|\.\./.test(local)) return ''
    const labels = domain.split('.')
    if (labels.length < 2 || !/^[a-z]{2,63}$/.test(labels.at(-1)!) ||
        labels.some(label => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) return ''
    return local + '@' + domain
  }
  if (text.length > 30 || !/^\+?[\d ()-]+$/.test(text)) return ''
  const number = text.replace(/[ ()-]/g, '')
  const indian = /^(?:\+?91|0)?([6-9]\d{9})$/.exec(number)
  if (indian) return '+91' + indian[1]
  return /^\+(?!91)[1-9]\d{7,14}$/.test(number) ? number : ''
}

export function validate(input: Record<string, unknown>) {
  const firstName = clean(input.firstName, limits.firstName)
  const businessName = clean(input.businessName, limits.businessName)
  const contact = contactKey(input.contact)
  const blocker = input.blocker === undefined ? '' : input.blocker
  const errors: Errors = {}
  if (!/\p{L}/u.test(firstName) || !/^[\p{L}\p{M} .’'\-\u200c\u200d]+$/u.test(firstName)) {
    errors.firstName = 'Enter your first name using up to 60 characters.'
  }
  if (!/[\p{L}\p{N}]/u.test(businessName) || /[<>@]|https?:\/\//i.test(businessName)) {
    errors.businessName = 'Enter your business name using up to 120 characters.'
  }
  if (!contact) errors.contact = 'Enter an email address or a 10-digit Indian mobile number. Include + and the country code for other numbers.'
  if (typeof blocker !== 'string' || (blocker !== '' && !blockers.includes(blocker))) {
    errors.blocker = 'Choose an option from the list or leave it blank.'
  }
  const fields: RequestFields = { firstName, businessName, contact, blocker: typeof blocker === 'string' ? blocker : '' }
  return { fields, errors }
}
