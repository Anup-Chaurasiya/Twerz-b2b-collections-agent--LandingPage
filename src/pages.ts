const siteImage = {
  image: '/social/payment-recovery.png',
  alt: 'Twerz sample invoice and the buyer’s Friday payment promise.',
}

export const pages = {
  home: {
    path: '/',
    title: 'B2B Payment Follow-up for Indian Manufacturers | Twerz',
    description: 'Track overdue invoices and buyer payment promises with Twerz. Try a ₹2,40,000 sample invoice and see what to check before you follow up.',
    ...siteImage,
  },
  product: {
    path: '/product/', label: 'Product',
    title: 'Receivables management for manufacturers | Twerz',
    description: 'Work through a missed promise, a missing challan and a claimed payment. See how the Twerz sample differs from the proposed guided pilot.',
    ...siteImage,
  },
  pricing: {
    path: '/pricing/', label: 'Pricing',
    title: 'Twerz pricing | Guided pilot and proposed monthly fee',
    description: 'Selected manufacturers can try a guided pilot for ₹0 for 30 days from onboarding. Compare the proposed ₹1,499 monthly fee and decide whether to continue.',
    ...siteImage,
  },
  about: {
    path: '/about/', label: 'About',
    title: 'About Twerz and its founder Anup',
    description: 'Why Anup is building Twerz for Indian manufacturers selling on credit, what you can try now and how to discuss a payment delay privately.',
    ...siteImage,
  },
  resources: {
    path: '/resources/', label: 'Resources',
    title: 'Invoice follow-up templates and Excel tracker | Twerz',
    description: 'Choose a payment reminder in English or Hinglish, download an Excel tracker or practise checking a partial payment with a fictional invoice.',
    ...siteImage,
  },
  reminders: {
    path: '/payment-reminder-messages/',
    title: 'Overdue Payment Reminder Messages for B2B Buyers | Twerz',
    heading: 'Payment reminder messages for overdue invoices',
    description: 'Use four polite payment follow-up messages for a missed promise, a transfer you can’t trace, a missing challan or an unpaid balance. Includes Hinglish examples.',
    image: '/social/reminders.png',
    alt: 'Twerz guide to payment reminders for overdue B2B invoices.',
  },
  tracker: {
    path: '/outstanding-invoice-tracker/',
    title: 'How to Track Outstanding Invoices in Excel | Twerz',
    heading: 'How to track outstanding invoices in Excel',
    description: 'Build a B2B payment tracker with a due date, buyer promise, confirmed receipts and open balance. Follow a worked manufacturing invoice with Excel formulas.',
    image: '/social/tracker.png',
    alt: 'Twerz guide to tracking invoice balances and buyer promises in Excel.',
  },
  privacy: {
    path: '/privacy/',
    label: 'Privacy',
    title: 'Privacy and early-access requests | Twerz',
    description: 'See what Twerz saves when you request early access, who receives your details and how to ask for removal.',
    ...siteImage,
  },
  terms: {
    path: '/terms/',
    label: 'Terms',
    title: 'Website and pilot terms | Twerz',
    description: 'Read how the Twerz sample invoice works, who can join the guided pilot and what happens when the pilot ends.',
    ...siteImage,
  },
  contact: {
    path: '/contact/',
    label: 'Contact',
    title: 'Contact Twerz | Support and data requests',
    description: 'Contact Twerz about early access, ask a pilot question, stop follow-up or request removal of your details.',
    ...siteImage,
  },
} as const

export type PageKey = keyof typeof pages
export type GuideKey = 'reminders' | 'tracker'
export type InformationKey = Exclude<PageKey, 'home' | GuideKey>
