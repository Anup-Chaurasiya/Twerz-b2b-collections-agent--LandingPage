// The accompanying steps carry the whole story for readers who skip the illustrations.
export function Challan() {
  return (
    <svg className="sketch" viewBox="0 0 240 160" aria-hidden="true">
      <defs>
        <pattern id="milling" width="3" height="4" patternUnits="userSpaceOnUse">
          <path d="M0 0V4" strokeWidth="1" />
        </pattern>
      </defs>
      <g transform="translate(101 14) rotate(7 55 64)">
        <path d="M-5 6h110v128H-5z" fill="#e1d9bf" />
        <path d="M0 0h110v128H0z" fill="#fffef9" />
        <text x="10" y="22" fontSize="12">CHALLAN</text>
        <path d="M10 29h90M10 58h90v23H10zM10 69h90M74 58v23M60 112h40" strokeWidth="1" />
        <text x="10" y="49" fontSize="17" className="code">DC-118</text>
        <path d="M18 64h39m-39 11h23m42-11h9m-9 11h9" opacity=".45" />
        <path d="M55 108Q87 77 79 94T68 106q18-14 13-4t8-2q-4 9 12-1m-29 11 23-4" className="pen" />
      </g>
      <g transform="translate(79 96) rotate(-11)">
        <path d="M-62 0v19a62 35 0 0 0 124 0V0" fill="#d1dfd6" />
        <path d="M-62 0v19a62 35 0 0 0 124 0V0" fill="url(#milling)" />
        <ellipse rx="62" ry="35" fill="#f5f3e9" />
        <ellipse rx="58" ry="32" strokeWidth=".8" />
        {[[48, 0], [-48, 0], [34, 19], [-34, 19], [34, -19], [-34, -19], [0, -26], [0, 26]].map(([x,y]) => (
          <ellipse key={x + ',' + y} cx={x} cy={y} rx="6" ry="3.5" fill="#27564a" />
        ))}
        <path d="M-32 0v-8h64v8a32 18 0 0 1-64 0Z" fill="#c2d1c9" />
        <ellipse cy="-8" rx="32" ry="18" fill="#fffef9" />
        <ellipse cy="-8" rx="28" ry="15" strokeWidth=".8" />
        <ellipse cy="-8" rx="21" ry="11" fill="url(#milling)" />
      </g>
    </svg>
  )
}

export function PromiseNote() {
  return (
    <svg className="sketch" viewBox="0 0 240 160" aria-hidden="true">
      <g transform="translate(24 30) rotate(-8 85 50)">
        <path d="M0 0h165v103H0Z" fill="#fff1b8" />
        <path d="M0 22h165M0 46h165M0 70h165M0 94h165" stroke="#cfb363" strokeWidth=".8" />
        <text x="14" y="43" className="writing">Friday tak</text>
        <text x="14" y="72" className="writing">₹1 lakh</text>
        <path className="pen" d="M16 80q30-5 76-2M121 22l3-20a7 7 0 0 1 14 2l-4 29a5 5 0 0 1-10-1l3-24" />
      </g>
      <g transform="translate(148 68) rotate(8 38 40)">
        <rect width="77" height="81" rx="4" fill="#fffef9" />
        <path d="M0 23V4q0-4 4-4h69q4 0 4 4v19Z" fill="#006653" />
        <text x="38" y="17" textAnchor="middle" fontSize="12" fill="#fff">JUNE</text>
        <path d="M14-6v12M63-6v12" strokeWidth="4" />
        <text x="38" y="59" textAnchor="middle" className="day">12</text>
        <text x="38" y="73" textAnchor="middle" fontSize="11">Friday</text>
      </g>
    </svg>
  )
}

export function Receipt() {
  return (
    <svg className="sketch" viewBox="0 0 240 160" aria-hidden="true">
      <g transform="translate(52 12) rotate(-5 66 69)">
        <path d="M0 0h134v133l-11-6-11 6-11-6-11 6-11-6-12 6-12-6-11 6-11-6-11 6-11-6-11 6Z" fill="#fffef9" />
        <text x="14" y="23" fontSize="12">BANK RECEIPT</text>
        <path d="M13 32h108M13 81h108" strokeDasharray="3 4" />
        <text x="14" y="50" fontSize="12" className="code">VG-1024</text>
        <path d="M9 65h108" stroke="#fff1b8" strokeWidth="12" />
        <text x="14" y="72" fontSize="22">₹1,00,000</text>
        <path d="M14 94h48M14 101h68M14 108h40" strokeWidth="1" />
      </g>
      <g transform="translate(183 112) rotate(-10)">
        <circle r="31" fill="#e0efe2" />
        <circle r="26" strokeWidth="1" strokeDasharray="2 3" />
        <path d="m-14 0 9 10L15-9" strokeWidth="5" className="pen" />
      </g>
    </svg>
  )
}

export function Trail() {
  return (
    <svg className="trail" viewBox="0 0 180 60" aria-hidden="true">
      <path d="M4 45C48 7 117 11 173 38m-17 3 18-3-10-14" />
    </svg>
  )
}
