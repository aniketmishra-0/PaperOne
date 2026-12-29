// A scalable monochrome stationery illustration. All artwork is local.
export function Illustration() {
  return (
    <svg className="stationery" viewBox="0 0 600 440" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="ink" x1="0" y1="0" x2="1" y2=".8">
          <stop stopColor="#494a51" />
          <stop offset=".4" stopColor="#27282d" />
          <stop offset="1" stopColor="#111217" />
        </linearGradient>
        <linearGradient id="white" x1=".1" y1="0" x2=".92" y2=".96">
          <stop stopColor="#fff" />
          <stop offset="1" stopColor="#ecedf0" />
        </linearGradient>
        <linearGradient id="metal">
          <stop stopColor="#50525a" />
          <stop offset=".25" stopColor="white" />
          <stop offset=".7" stopColor="#b2b4bc" />
          <stop offset="1" stopColor="#3f4147" />
        </linearGradient>
        <linearGradient id="wood">
          <stop stopColor="#83858d" />
          <stop offset=".35" stopColor="#fff" />
          <stop offset="1" stopColor="#acaeba" />
        </linearGradient>
        <filter id="sheet-shadow" x="-80%" y="-60%" width="260%" height="260%">
          <feDropShadow dx="-6" dy="18" stdDeviation="15" floodColor="#101016" floodOpacity=".24" />
          <feDropShadow dx="1" dy="2" stdDeviation="2" floodOpacity=".14" />
        </filter>
        <pattern id="rules" height="3" width="6" patternUnits="userSpaceOnUse">
          <path d="M0 1h6" stroke="#b7b9c1" />
        </pattern>
        <pattern id="dots" height="12" width="12" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="1" fill="white" opacity=".15" />
        </pattern>
      </defs>
      <g stroke="currentColor" opacity=".17">
        <ellipse
          transform="rotate(-21 305 221)"
          cx="305"
          cy="221"
          rx="281"
          ry="128"
          strokeDasharray="6 7"
        />
        <ellipse transform="rotate(16 310 213)" cx="310" cy="213" rx="253" ry="153" />
        <circle cx="310" cy="219" r="196" />
        <circle cx="310" cy="219" r="181" />
      </g>
      <g stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
        <path d="M80 95v19m-10-10h19M489 75v22m-11-11h22M518 329v16m-8-8h16" />
        <circle cx="40" cy="262" r="4" />
        <circle cx="443" cy="388" r="3" />
      </g>
      <g transform="translate(128 75) rotate(-14 118 144)" filter="url(#sheet-shadow)">
        <rect width="238" height="292" y="10" rx="18" fill="#17181d" />
        <rect width="232" height="280" x="4" y="18" rx="14" fill="#e8e9ec" />
        <rect width="232" height="280" x="4" y="18" rx="14" fill="url(#rules)" />
        <rect width="238" height="289" rx="17" fill="url(#ink)" stroke="#606167" />
        <rect width="235" x="1.5" y="1" height="286" rx="17" fill="url(#dots)" />
        <path d="M24 0v289" stroke="#121317" />
        <path d="M26 1v287" stroke="#fff" opacity=".16" />
        <rect x="46" y="40" width="47" height="47" rx="12" fill="white" />
        <path fill="#222328" d="M58 53h14a10 10 0 1 1 0 20h-3v-6l6-5-7 1v13H58z" />
        <text x="46" y="123" fontSize="30" fill="#fff" fontWeight="700" letterSpacing="-1.6">
          PaperOne
        </text>
        <path d="M47 145h144" stroke="white" opacity=".32" />
        <text x="47" y="172" fontSize="11" fontWeight="600" letterSpacing="2.1" fill="#e9ebee">
          EXAM PREP
        </text>
        <g stroke="#fff" opacity=".16">
          {Array.from({ length: 8 }, (_, i) => (
            <path key={i} d={'M28 ' + (228 + i * 8) + ' Q102 ' + (310 - i * 3) + ' 228 202'} />
          ))}
        </g>
      </g>
      <g transform="translate(288 68) rotate(13 97 138)" filter="url(#sheet-shadow)">
        <rect x="4" y="7" width="193" height="274" rx="14" fill="#babdc5" />
        <rect x="1" y="4" width="193" height="274" rx="14" fill="#e9eaf0" />
        <rect width="194" height="274" rx="14" fill="url(#white)" stroke="white" />
        {Array.from({ length: 10 }, (_, i) => (
          <g key={i} transform={'translate(' + (17 + i * 17.7) + ' 12)'}>
            <circle r="4" fill="#868890" />
            <rect
              x="-2.5"
              y="-19"
              rx="2.5"
              width="5"
              height="21"
              fill="url(#metal)"
              stroke="#73757c"
              strokeWidth=".5"
            />
          </g>
        ))}
        <text x="19" y="47" fontSize="13" fill="#24252a" fontWeight="750" letterSpacing="-.4">
          Mock Test
        </text>
        <text x="146" y="47" fill="#5b5c65" fontSize="10">
          01 / 04
        </text>
        <path d="M19 57h157" stroke="#d3d4da" />
        {[1, 2, 3, 4].map((n) => (
          <g key={n} transform={'translate(20 ' + (80 + (n - 1) * 46) + ')'}>
            <text fill="#34353c" fontSize="10" fontWeight="700">
              0{n}
            </text>
            <rect x="21" y="-7" width={n % 2 ? 123 : 96} height="6" rx="3" fill="#c7c9d0" />
            {[0, 1, 2, 3].map((i) => (
              <g key={i} transform={'translate(' + (30 + i * 37) + ' 17)'}>
                <circle
                  r="10"
                  stroke={n % 4 === i ? '#17181c' : '#b9bbc2'}
                  fill={n % 4 === i ? '#17181c' : 'none'}
                />
                {n % 4 === i ? (
                  <path d="m-4 0 3 3 5-6" stroke="white" strokeWidth="1.6" strokeLinecap="round" />
                ) : (
                  <text x="-3.4" y="3.2" fontSize="9" fill="#56565e">
                    {'ABCD'[i]}
                  </text>
                )}
              </g>
            ))}
          </g>
        ))}
        <path d="M20 251h155" stroke="#d4d5dc" />
        <path d="M20 251h84" stroke="#191a20" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g transform="translate(502 144) rotate(27)" filter="url(#sheet-shadow)">
        <rect x="0" y="0" width="17" height="206" rx="5" fill="url(#ink)" />
        <path d="M4 4v195" stroke="#6e7078" strokeWidth="2" />
        <path d="M14 3v197" stroke="black" strokeWidth="2" />
        <rect y="15" width="17" height="20" rx="1" fill="url(#metal)" />
        <path d="M0 201q3-6 5 0 4-7 7 0 3-6 5 0l-8.5 29z" fill="url(#wood)" />
        <path d="M5.8 221h5.4l-2.7 10z" fill="#1a1b1f" />
      </g>
      <g transform="translate(66 260) rotate(-9)" filter="url(#sheet-shadow)">
        <rect width="86" height="84" rx="22" fill="url(#white)" stroke="white" />
        <g transform="translate(43 42)" stroke="#23242b" strokeWidth="2.3">
          {[0, 60, 120].map((r) => (
            <ellipse rx="28" ry="11" key={r} transform={'rotate(' + r + ')'} />
          ))}
          <circle r="3" fill="#24242a" />
        </g>
      </g>
    </svg>
  )
}
