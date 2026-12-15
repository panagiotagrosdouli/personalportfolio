import Link from "next/link";

/** Conceptual illustration: not a map, recorded trajectory or sensor evidence. */
export function MissionAtlas(){
 return <figure className="pg-mission-atlas">
  <svg viewBox="0 0 640 314" role="img" aria-labelledby="mission-atlas-title" xmlns="http://www.w3.org/2000/svg">
   <title id="mission-atlas-title">Conceptual illustration of aerial sensing, ground mapping and humanoid action</title>
   <defs>
    <linearGradient id="atlas-bg" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#0d1e23"/><stop offset="1" stopColor="#173c36"/></linearGradient>
    <linearGradient id="atlas-sweep" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#9bdfcb" stopOpacity=".4"/><stop offset="1" stopColor="#9bdfcb" stopOpacity="0"/></linearGradient>
    <pattern id="atlas-grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#99b7ae" strokeOpacity=".13"/></pattern>
   </defs>
   <rect width="640" height="314" fill="url(#atlas-bg)"/><rect width="640" height="314" fill="url(#atlas-grid)"/>
   <g fill="none" stroke="#769d93" strokeWidth="1.2">
    <path d="M27 237 314 103 613 218 326 307Z M80 212 379 285 M137 186 435 264 M195 158 490 245 M252 131 546 232" opacity=".55"/>
    <path d="M85 259 374 126 M145 275 435 149 M205 291 494 172 M265 303 554 195" opacity=".35"/>
    <path d="M166 203 166 159 257 117 313 139 313 186 221 229Z" fill="#204039"/>
    <path d="M166 159 221 181 313 139 M221 181V229 M177 172 208 184 M177 183 208 195 M235 185 299 156 M235 197 299 168" />
    <path d="M334 224 334 173 402 141 476 169 476 217 407 249Z" fill="#204039"/>
    <path d="M334 173 407 201 476 169 M407 201V249 M346 188 393 206 M346 200 393 218 M420 203 464 183 M420 216 464 196"/>
   </g>
   <path d="M120 81 68 208 201 240 164 93Z" fill="url(#atlas-sweep)" opacity=".55"/>
   <g transform="translate(141 79)" fill="#b9e5d7" stroke="#b9e5d7" strokeWidth="2">
    <path d="M-23 -10 23 10 M-23 10 23 -10" fill="none" strokeWidth="4"/>
    <rect x="-13" y="-8" width="26" height="16" rx="4" fill="#173832"/>
    <ellipse cx="-25" cy="-13" rx="20" ry="5" fill="none"/><ellipse cx="25" cy="-13" rx="20" ry="5" fill="none"/>
    <ellipse cx="-25" cy="13" rx="20" ry="5" fill="none"/><ellipse cx="25" cy="13" rx="20" ry="5" fill="none"/>
   </g>
   <path d="M141 100 C146 139 94 204 178 252 S355 255 355 254 S466 269 533 202" fill="none" stroke="#b7f4df" strokeWidth="2" strokeDasharray="5 6" className="pg-atlas-route"/>
   <g transform="translate(352 252)" stroke="#d7eee3" fill="#254941" strokeWidth="2">
    <ellipse cy="9" rx="28" ry="12"/><rect x="-24" y="-8" width="48" height="18" rx="5"/><rect x="-15" y="-18" width="30" height="12" rx="3"/><ellipse cy="-18" rx="9" ry="4" fill="#9adac6"/>
    <ellipse rx="47" ry="20" fill="none" stroke="#9adac6" strokeDasharray="3 5" opacity=".6"/>
   </g>
   <g transform="translate(535 169)" stroke="#ddf0e5" fill="#a1c9bd" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <circle cy="-24" r="11"/><path d="M-11 -7H11L15 25H-15Z"/><path d="M-12 -4 -28 12 -23 30 M12 -4 28 12 23 30 M-8 26 -12 47 -18 56 M8 26 13 47 20 56" fill="none" strokeWidth="6"/>
   </g>
   <g fill="#c6e8db" fontFamily="system-ui,sans-serif" fontSize="11" letterSpacing="2">
    <text x="22" y="27">01 / AERIAL PERCEPTION</text><text x="235" y="298">02 / LOCAL MAPPING</text><text x="470" y="115">03 / ACTION</text>
   </g>
   <g fill="#f3d9a1"><circle cx="141" cy="100" r="3"/><circle cx="352" cy="252" r="3"/><circle cx="535" cy="224" r="3"/></g>
  </svg>
  <figcaption><span>MISSION CONCEPT / NOT SENSOR DATA</span><Link prefetch={false} href="/research#directions-heading">Explore the science ↗</Link></figcaption>
 </figure>;
}
