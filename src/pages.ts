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
    title: 'B2B collections guides, templates and Excel tracker | Twerz',
    description: 'Compare collections tools, prepare a Tally export, plan reminders or download a free Excel tracker for your manufacturing business.',
    ...siteImage,
  },
  collections: {
    path: '/b2b-payment-collection-software-india/',
    title: 'B2B Payment Collection Software in India | Buyer’s Guide',
    heading: 'How to choose B2B payment collection software in India',
    description: 'Compare Excel, accounting reports and collections software. Use five practical tests and a cost example for an Indian manufacturing business.',
    ...siteImage,
  },
  automation: {
    path: '/automated-payment-reminders-manufacturers/',
    title: 'Automated Payment Reminders for Manufacturers | Twerz',
    heading: 'Automated payment reminders for manufacturers',
    description: 'Plan a reminder schedule around invoice due dates, buyer promises and delivery disputes. See when to pause a message and who should take over.',
    ...siteImage,
  },
  tally: {
    path: '/tally-payment-follow-up-software/',
    title: 'Tally Payment Follow-Up Software and Excel Workflow | Twerz',
    heading: 'Do you need payment follow-up software for Tally?',
    description: 'Turn a TallyPrime Bills Receivable export into a daily follow-up list. Reconcile part payments and test software for duplicate or stale balances.',
    ...siteImage,
  },
  reminders: {
    path: '/payment-reminder-messages/',
    title: 'Overdue Payment Reminder Messages for B2B Buyers | Twerz',
    heading: 'Overdue payment reminder messages for B2B buyers',
    description: 'Edit and copy six polite WhatsApp and email reminders in English and Hinglish for late invoices, missed promises, partial payments and more.',
    image: '/social/reminders.png',
    alt: 'Twerz guide to payment reminders for overdue B2B invoices.',
  },
  tracker: {
    path: '/outstanding-invoice-tracker/',
    title: 'Outstanding Invoice Tracker in Excel | Free Download | Twerz',
    heading: 'Free outstanding invoice tracker in Excel',
    description: 'Download a free Excel invoice tracker with separate invoices and receipts. Work through part payments, overdue days and buyer promises with example formulas.',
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
export type GuideKey = { [K in PageKey]: typeof pages[K] extends { heading: string } ? K : never }[PageKey]
export type InformationKey = Exclude<PageKey, 'home' | GuideKey>
