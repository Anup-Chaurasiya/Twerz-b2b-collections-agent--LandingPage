export function Arrow() {
  return (
    <svg className="icon arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M3 12H20M13 5l7 7-7 7" />
    </svg>
  )
}

export function Play() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.65">
      <circle cx="12" cy="12" r="10" />
      <path d="m10 8 6 4-6 4Z" fill="currentColor" strokeLinejoin="round" />
    </svg>
  )
}

export function DocumentIcon() {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M5 2h9l5 5v15H5zM14 2v6h5M8 12h8m-8 4h6" />
    </svg>
  )
}

export function Paperclip() {
  return (
    <svg className="clip" aria-hidden="true" viewBox="0 0 42 100" fill="none" strokeWidth="3">
      <defs>
        <linearGradient id="metal">
          <stop stopColor="#684f2f" />
          <stop offset=".22" stopColor="#dbbb86" />
          <stop offset=".55" stopColor="#9d7540" />
          <stop offset="1" stopColor="#604422" />
        </linearGradient>
      </defs>
      <path stroke="url(#metal)" d="M4 20V18a16 16 0 0 1 32 0V79a13 13 0 0 1-26 0V26a9.5 9.5 0 0 1 19 0v47" />
    </svg>
  )
}
