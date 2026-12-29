export function Students() {
  return (
    <div className="scene" aria-hidden="true">
      <div className="orbit" />
      <svg
        viewBox="0 0 620 440"
        className="sketch"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <g transform="translate(106 81) rotate(-14)" strokeWidth="2.2">
          {[0, 60, 120].map((n) => (
            <ellipse key={n} rx="35" ry="12" transform={'rotate(' + n + ')'} />
          ))}
          <circle r="4" fill="currentColor" />
          <circle cx="23" cy="-9" r="2.6" fill="currentColor" />
        </g>
        <g transform="translate(508 72) rotate(-11)" strokeWidth="2.2">
          <path d="M-21 -7L40 -20L12 24L5 6L-21 -7ZM5 6L40 -20L-1 16L-3 3M-1 16L7 10" />
          <path
            d="M-7 23C-40 40 -12 100 40 76S79 38 63 50C43 66 112 91 68 165"
            strokeDasharray="5 7"
            strokeWidth="1.7"
          />
        </g>
        <g strokeWidth="3">
          <path d="M275 33l10 13M296 22l-1 18M312 30l-6 14M157 106l12 8M163 91l14 12" />
        </g>
        <g strokeWidth="1.8">
          <path d="M44 179q0 12 11 13-11 0-11 14-1-14-12-14 12-1 12-13ZM591 200q-1 13 10 14-11 0-11 14 0-14-10-14 10-1 11-14Z" />
          <path d="M563 168v13m-6-6h12M75 227v12m-6-6h12" />
          <path d="M5 317q26-24 38 0t-10 9q-17-12 14-42" strokeDasharray="5 6" />
        </g>
      </svg>
      <img width="1402" height="1122" src="/students.webp" alt="" fetchPriority="high" />
    </div>
  )
}
