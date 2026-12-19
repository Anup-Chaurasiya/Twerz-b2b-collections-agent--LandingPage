export function Brand({ href }: { href: '/' | '#top' }) {
  return (
    <a className="wordmark" href={href}>
      <img src="/twerz.svg" alt="Twerz — AI-Powered Receivables" width="406" height="112" />
    </a>
  )
}
