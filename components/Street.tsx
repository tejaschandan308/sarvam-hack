// The roadside scene: a Bengaluru auto in yellow and green, with Manjunath at the handlebar.

export function Street({ status, talking }: { status: "playing" | "deal" | "left"; talking: boolean }) {
  return (
    <svg className={`street ${status}`} viewBox="0 0 400 270" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="400" height="270" fill="#bfdcd6" />
      {/* Buildings and a rain tree */}
      <path d="M0 90h70v130H0zM252 60h86v160h-86z" fill="#e2a58d" />
      <path d="M70 118h72v102H70zM338 104h62v116h-62z" fill="#f0c7a4" />
      <g fill="#8f5a4d" opacity=".55">
        <path d="M12 106h18v24H12zM40 106h18v24H40zM12 146h18v24H12zM40 146h18v24H40z" />
        <path d="M264 78h16v24h-16zM288 78h16v24h-16zM312 78h16v24h-16zM264 118h16v24h-16zM312 118h16v24h-16z" />
        <path d="M82 134h20v22H82zM112 134h20v22h-20zM350 122h16v22h-16zM374 122h16v22h-16z" />
      </g>
      <path d="M190 220c4-40 0-66-4-92l12-2c2 30 6 60 4 94z" fill="#6b4a3a" />
      <path d="M118 96c-8-30 22-50 44-40 12-26 56-26 66 0 26-6 46 18 34 40-10 20-40 20-54 10-16 16-40 14-50 0-12 8-34 8-40-10z" fill="#3f7f55" />
      <path d="M140 84c6-16 26-20 38-12M196 66c12-8 30-4 36 8" stroke="#5a9b6d" strokeWidth="5" strokeLinecap="round" fill="none" />
      {/* Footpath and road */}
      <path d="M0 212h400v14H0z" fill="#cfc8b4" />
      <path d="M0 226h400v44H0z" fill="#262b2a" />

      <g className="auto">
        <ellipse cx="206" cy="247" rx="122" ry="7" fill="#151918" />
        <g className="auto-body">
          {/* Cabin interior */}
          <path d="M112 122h152l22 58v36H108z" fill="#1c2421" />
          <path d="M122 172h70v44h-70z" fill="#7a3128" />
          <path d="M122 132q0-6 6-6h12v50h-18z" fill="#8f3b30" />
          {/* Driver */}
          <g>
            <path d="M212 216c-4-30 0-50 20-52 18 0 26 12 26 30v22z" fill="#c5a467" />
            <path d="M244 176l30 14-4 9-32-10z" fill="#b8955a" />
            <circle cx="275" cy="195" r="6" fill="#8d5736" />
            <path d="M227 158h12v12h-12z" fill="#7d4b2e" />
            <path d="M217 139c0-13 8-19 17-19s17 7 17 20-7 24-17 24-17-11-17-25z" fill="#9a6240" />
            <path d="M215 141c-3-18 8-26 20-26 11 0 19 7 17 19-8 0-14-3-18-7-4 6-10 8-14 9z" fill="#1a1513" />
            <circle cx="231" cy="141" r="1.9" fill="#1a1513" />
            <circle cx="244" cy="141" r="1.9" fill="#1a1513" />
            <path d="M227 136q4-3 7 0M241 136q4-3 7 0" stroke="#1a1513" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <path d="M228 152q5-5 10-1 5-4 9 1-5 3-9 1-5 2-10-1z" fill="#1a1513" />
            <ellipse className={talking ? "mouth talking" : "mouth"} cx="238" cy="156.5" rx="4" ry="1.5" fill="#5a2018" />
          </g>
          {/* Handlebar */}
          <path d="M272 194l16 24" stroke="#59635f" strokeWidth="4" strokeLinecap="round" />
          {/* Canopy */}
          <path d="M104 126c4-24 16-34 40-36h84c22 0 34 10 44 34l-6 6H108z" fill="#f7c417" />
          <path d="M104 126h162l-2 6H106z" fill="#d39d08" />
          <path d="M190 128h7v84h-7z" fill="#f7c417" />
          <path d="M268 126l28 58" stroke="#f7c417" strokeWidth="6" strokeLinecap="round" />
          <path d="M108 126l-6 66" stroke="#f7c417" strokeWidth="8" strokeLinecap="round" />
          {/* Green body */}
          <path d="M96 188h100v20h70l22-26c18 2 28 14 30 34v14H92c-2-16 0-30 4-42z" fill="#12734a" />
          <path d="M94 206h102v5H93z" fill="#f7c417" />
          <circle cx="310" cy="204" r="7" fill="#fff3bf" stroke="#0c5234" strokeWidth="3" />
          <path d="M88 222h12v8H88z" fill="#c43a28" />
        </g>
        {[132, 290].map((cx) => (
          <g key={cx} className="wheel">
            <circle cx={cx} cy="231" r="17" fill="#101413" />
            <circle cx={cx} cy="231" r="8" fill="#a9b3ae" />
            <path d={`M${cx - 7} 231h14M${cx} 224v14`} stroke="#59635f" strokeWidth="2" />
          </g>
        ))}
      </g>
    </svg>
  );
}
