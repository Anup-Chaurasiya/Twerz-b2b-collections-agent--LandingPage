export const pages = {
  home: {
    path: '/',
    title: 'B2B Payment Recovery for Indian Manufacturers | VasooliGuard',
    description: 'Track overdue invoices and buyer payment promises with VasooliGuard. Try a ₹2,40,000 sample invoice and see what to check before you follow up.',
    image: '/social/payment-recovery.png',
    alt: 'VasooliGuard sample invoice and the buyer’s Friday payment promise.',
  },
  reminders: {
    path: '/payment-reminder-messages/',
    title: 'Overdue Payment Reminder Messages for B2B Buyers | VasooliGuard',
    heading: 'Payment reminder messages for overdue invoices',
    description: 'Use four polite payment follow-up messages for a missed promise, a transfer you can’t trace, a missing challan or an unpaid balance. Includes Hinglish examples.',
    image: '/social/reminders.png',
    alt: 'VasooliGuard guide to payment reminders for overdue B2B invoices.',
  },
  tracker: {
    path: '/outstanding-invoice-tracker/',
    title: 'How to Track Outstanding Invoices in Excel | VasooliGuard',
    heading: 'How to track outstanding invoices in Excel',
    description: 'Build a B2B payment tracker with a due date, buyer promise, confirmed receipts and open balance. Follow a worked manufacturing invoice with Excel formulas.',
    image: '/social/tracker.png',
    alt: 'VasooliGuard guide to tracking invoice balances and buyer promises in Excel.',
  },
} as const

export type PageKey = keyof typeof pages
export type GuideKey = Exclude<PageKey, 'home'>
