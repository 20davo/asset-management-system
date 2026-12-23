import { useState } from 'react'

function Barcode() {
  return (
    <g fill="#203b4b">
      {[0, 3, 5, 10, 12, 16, 20, 23, 25, 30, 34, 36, 40, 45, 50, 53, 56, 61, 65, 69, 72, 76].map(
        (x, i) => (
          <rect key={x} x={x} width={[2, 1, 3, 1][i % 4]} height="15" />
        ),
      )}
    </g>
  )
}

function ScanBeam() {
  return (
    <g className="scan-beam">
      <rect x="-3" y="-5" width="96" height="10" rx="5" fill="#2fdcc3" opacity=".31" />
      <path d="M-3 0h96" stroke="#49ceba" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  )
}

function ScanResult() {
  return (
    <g className="scan-result">
      <circle r="21" fill="#fff" />
      <circle r="18" fill="#087e73" />
      <path
        d="M-9 0l6.5 6.5L9-6.5"
        fill="none"
        stroke="#fff"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  )
}

function ScannedRow({ x, y, width }: { x: number; y: number; width: number }) {
  return (
    <rect
      className="scan-row"
      x={x}
      y={y}
      width={width}
      height="22"
      rx="3"
      fill="#16b6a9"
      fillOpacity=".13"
      stroke="#087e73"
      strokeWidth="1.2"
    />
  )
}

function InventoryScreen({ scanning }: { scanning: boolean }) {
  return (
    <g transform="translate(85 84) skewY(-14) skewX(7)">
      <rect width="214" height="132" rx="3" fill="#f3f7fa" />
      <path d="M0 19H214" stroke="#cad8df" />
      <rect width="10" height="10" x="6" y="5" rx="2" fill="#1e3749" />
      <path d="M9 8h4v3H9zM11 11v2" stroke="white" fill="none" />
      <path d="M22 10h28m21 0h18m8 0h15" stroke="#415d73" strokeWidth="3" />
      <path d="M71 18h18" stroke="#09877e" strokeWidth="2" />
      <circle cx="201" cy="10" r="5" fill="#79cdc1" />
      <path d="M13 34h54" stroke="#234053" strokeWidth="6" />
      <rect x="169" y="28" width="32" height="11" rx="3" fill="#137970" />
      <rect x="12" y="48" width="190" height="73" rx="4" stroke="#d4dfe8" fill="white" />
      {[60, 84, 108].map((y, i) => (
        <g transform={`translate(22 ${y})`} key={y}>
          <g stroke="#1b344a" strokeWidth="1.6" fill="#a2c2d7" strokeLinejoin="round">
            {i === 0 && <path d="M0-5h14v9H0zM7 4v2M3 7h8" />}
            {i === 1 && <rect x="4" y="-7" width="7" height="14" rx="1.5" />}
            {i === 2 && <path d="M1-5h12v9H1zM-1 6h16" />}
          </g>
          <path d={i === 1 ? 'M24 -2h29' : 'M24 -2h40'} stroke="#455d71" strokeWidth="3.5" />
          <path d="M24 4h20m39-4h23m20 0h19" stroke="#b3c5d3" strokeWidth="3" />
          <circle cx="120" r="2.7" fill={i === 1 ? '#dba552' : '#0a9882'} />
          <path d="M163 0h5" stroke="#9eb2bf" strokeWidth="2" strokeDasharray="1 1" />
          {i < 2 && <path d="M-10 12h190" stroke="#dfe7ed" />}
        </g>
      ))}
      {scanning && <ScannedRow x={13} y={49} width={188} />}
    </g>
  )
}

function Laptop({ scanning }: { scanning: boolean }) {
  return (
    <>
      <path fill="#142d40" opacity=".11" d="M65 241l255-64 123 61-255 67z" />
      <g transform="translate(74 78) skewY(-14) skewX(7)">
        <rect
          x="-4"
          width="233"
          height="149"
          rx="8"
          fill="#617b91"
          stroke="#203749"
          strokeWidth="2"
        />
        <rect width="230" height="149" rx="8" fill="#172c3e" />
        <circle cx="115" cy="4" r="1.4" fill="#7a93a6" />
      </g>
      <InventoryScreen scanning={scanning} />
      <path
        d="M92 222v7l105 64q5 3 12 1l216-54q6-2 6-7v-4"
        fill="#7a93a8"
        stroke="#203749"
        strokeWidth="2"
      />
      <g transform="matrix(1 -.249 .86 .502 92 222)" stroke="#213e53" strokeLinejoin="round">
        <rect width="230" height="129" rx="6" fill="url(#metal)" strokeWidth="2" />
        <path d="M18 1h194" strokeWidth="6" />
        <rect x="13" y="13" width="204" height="70" rx="4" fill="#728da2" />
        <g stroke="none" fill="#1b3245">
          {[0, 1, 2, 3].map((row) => (
            <rect key={row} x="16" y={16 + 13.5 * row} width="198" height="11" fill="url(#keys)" />
          ))}
          <path d="M16 70h58v10H16zM77 70h79v10H77zM159 70h55v10h-55z" />
        </g>
        <rect x="77" y="87" width="76" height="36" rx="4" fill="#d2e0eb" stroke="#839bad" />
        <path d="M95 128h40" strokeWidth="3" />
      </g>
      <path d="M108 237l19 11m6 4 9 5" stroke="#162b40" strokeWidth="2.5" strokeLinecap="round" />
      <g transform="translate(348 99) rotate(10)">
        <path d="M4 23C-30-4-26-26 7-26S53 5 41 22" fill="none" stroke="#5c8691" strokeWidth="2" />
        <path
          d="M0 11L13 0h85q5 0 5 5v44q0 5-5 5H13L0 41Z"
          fill="#137a73"
          stroke="#234657"
          strokeWidth="2"
        />
        <circle cx="11" cy="27" r="4" fill="#e1f4ef" />
        <path d="M11 27Q-7 11-11 0" fill="none" stroke="#5c8691" strokeWidth="2" />
        <rect x="22" y="9" width="73" height="36" rx="2" fill="#fbfdfd" />
        <g transform="translate(28 15) scale(.79)">
          <Barcode />
        </g>
        <text
          x="58"
          y="39"
          textAnchor="middle"
          fill="#223f52"
          fontFamily="monospace"
          fontSize="10"
          letterSpacing="1"
        >
          AMS 0011
        </text>
        {scanning && (
          <g transform="translate(28 15) scale(.79)">
            <ScanBeam />
          </g>
        )}
      </g>
      {scanning && (
        <g transform="translate(440 101)">
          <ScanResult />
        </g>
      )}
    </>
  )
}

function Badge({ scanning }: { scanning: boolean }) {
  return (
    <>
      <g transform="translate(101 53) rotate(-8 106 120)">
        <rect x="-4" y="7" width="206" height="243" rx="14" fill="#162e40" opacity=".15" />
        <rect
          y="3"
          width="206"
          height="242"
          rx="14"
          fill="#7a90a6"
          stroke="#163347"
          strokeWidth="2"
        />
        <rect width="206" height="240" rx="14" fill="#1c3346" />
        <rect x="9" y="11" width="188" height="218" rx="6" fill="#f5f9fb" />
        <circle cx="103" cy="6" r="1.7" fill="#889fb1" />
        <rect x="84" y="233" width="38" height="2" rx="1" fill="#a0b7c8" />
        <path d="M29 36h76" stroke="#2f475b" strokeWidth="7" />
        {[61, 104, 147].map((y) => (
          <g transform={`translate(29 ${y})`} key={y}>
            <path d="M0 0h33" stroke="#7d97ac" strokeWidth="4" />
            <rect y="8" width="146" height="23" rx="4" fill="#fff" stroke="#c2d3e1" />
            <path d="M9 19h53" stroke="#bdced9" strokeWidth="4" />
          </g>
        ))}
        <rect x="29" y="190" width="146" height="19" rx="4" fill="#14796f" />
        {scanning && <ScannedRow x={29} y={69} width={146} />}
      </g>
      <g transform="translate(296 75) rotate(12)">
        <path
          d="M-10-49C41-49 61-23 74 9M91-64C71-43 61-28 68 10"
          fill="none"
          stroke="#105954"
          strokeWidth="15"
        />
        <path
          d="M-10-51C41-51 61-25 74 7M91-66C71-45 61-30 68 8"
          fill="none"
          stroke="#218f84"
          strokeWidth="11"
        />
        <rect x="-9" y="10" width="146" height="195" rx="12" fill="#19384a" opacity=".12" />
        <rect width="146" height="195" rx="12" fill="#fff" stroke="#1e4054" strokeWidth="2" />
        <path d="M1 34V12Q1 1 12 1h122q11 0 11 11v22" fill="#0b7771" />
        <rect x="52" y="12" width="42" height="8" rx="4" fill="#174a52" />
        <rect
          x="62"
          y="-10"
          width="22"
          height="26"
          rx="4"
          fill="url(#metal)"
          stroke="#24485b"
          strokeWidth="2"
        />
        <circle cx="73" cy="2" r="3" fill="#4a6879" />
        <circle cx="73" cy="78" r="32" fill="#ddf3ef" />
        <circle cx="73" cy="70" r="12" fill="#248e86" />
        <path d="M50 99a24 18 0 0 1 46 0q-23 21-46 0" fill="#248e86" />
        <path d="M34 126h78" stroke="#244259" strokeWidth="7" />
        <path d="M48 139h50" stroke="#b0c1d2" strokeWidth="4" />
        <g transform="translate(34 161)">
          <Barcode />
          {scanning && <ScanBeam />}
        </g>
      </g>
      {scanning && (
        <g transform="translate(388 229)">
          <ScanResult />
        </g>
      )}
    </>
  )
}

export function AuthIllustration({ register = false }: { register?: boolean }) {
  const [scanning, setScanning] = useState(false)

  return (
    <svg
      viewBox="0 0 500 320"
      className="auth-art"
      aria-hidden="true"
      onPointerEnter={() => setScanning(true)}
      onAnimationEnd={() => setScanning(false)}
    >
      <defs>
        <linearGradient id="metal" x2="1" y2="1">
          <stop stopColor="#adc3d5" />
          <stop offset=".5" stopColor="#ebf2f7" />
          <stop offset="1" stopColor="#a1b6c8" />
        </linearGradient>
        <pattern id="keys" x="16" width="14.25" height="11" patternUnits="userSpaceOnUse">
          <rect width="12.25" height="11" fill="#1b3245" />
        </pattern>
        <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="8" cy="8" r="1" fill="currentColor" />
        </pattern>
      </defs>
      <rect x="24" y="40" width="452" height="240" fill="url(#dots)" opacity=".32" />
      {register ? <Badge scanning={scanning} /> : <Laptop scanning={scanning} />}
    </svg>
  )
}
