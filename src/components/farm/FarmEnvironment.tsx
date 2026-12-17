import { motion } from 'framer-motion'
import { ArrowUpRight, Egg, Milk, Plus, Sparkles } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

function Tree({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`} className="world-tree"><ellipse cx="0" cy="30" rx="25" ry="8" fill="#659752" opacity=".18" /><path d="M-5 24h10v22H-5z" fill="#9a6948" /><circle cx="0" cy="4" r="22" fill="#5b9c50" /><circle cx="-12" cy="13" r="14" fill="#72ae5c" /><circle cx="12" cy="13" r="13" fill="#4f8d48" /><circle cx="-8" cy="-4" r="7" fill="#8ac16a" /></g>
}

function CropPlot({ x, y, label, stage }: { x: number; y: number; label: string; stage: 'empty' | 'growing' | 'ready' }) {
  const fill = stage === 'ready' ? '#9a714c' : '#916344'
  return <g className={`crop-plot plot-${stage}`} role="img" aria-label={`${label} ${stage} crop plot`} transform={`translate(${x} ${y})`}>
    <path d="M0 22 62 0l62 22-62 24z" fill="#e8ba74" opacity=".72" transform="translate(0 5)" />
    <path d="M0 20 62 0l62 20-62 24z" fill={fill} stroke="#704b34" strokeWidth="2" />
    <path d="M13 21 62 5M33 29 82 13M54 37 103 21" stroke="#704b34" strokeWidth="3" opacity=".64" />
    <path d="M14 19 62 4l47 15-47 18z" fill="url(#soilShade)" opacity=".5" />
    {stage === 'growing' && <g className="plot-sprout"><path d="M62 21v-13" stroke="#396e42" strokeWidth="2.5" /><path d="M62 13c-12-10-17 1 0 3M62 11c11-10 17 0 0 3" fill="#75b963" stroke="#4e944d" strokeWidth="1" /></g>}
    {stage === 'ready' && <g className="plot-ready"><path d="M58 25V9m8 16V9" stroke="#548945" strokeWidth="2" /><path d="M58 17c-8-7-11 0 0 2m8-3c8-7 11 0 0 2" fill="#88c36b" /><circle cx="58" cy="8" r="3" fill="#f5c04e" /><circle cx="66" cy="8" r="3" fill="#f5c04e" /></g>}
    <rect x="37" y="46" width="51" height="16" rx="8" fill="#fff8ec" stroke="#e9d8bd" />
    <text x="62" y="57" textAnchor="middle" className="plot-label">{label}</text>
    {stage === 'ready' && <circle cx="110" cy="4" r="9" fill="#fc8019" className="ready-dot"><animate attributeName="r" values="8;10;8" dur="1.7s" repeatCount="indefinite" /></circle>}
  </g>
}

function Chicken({ x, y }: { x: number; y: number }) {
  return <g transform={`translate(${x} ${y})`} className="animal-chicken"><ellipse cy="19" rx="19" ry="6" fill="#496b40" opacity=".2" /><ellipse cy="4" rx="16" ry="13" fill="#fff3d4" /><ellipse cx="-3" cy="7" rx="8" ry="7" fill="#f4d89f" /><circle cx="10" cy="-7" r="9" fill="#fff3d4" /><path d="M6-15q4-8 7 0 4-7 6 1" fill="#ea7051" /><path d="m18-7 8 3-8 3" fill="#f0a240" /><circle cx="12" cy="-9" r="1.5" fill="#473b31" /><path d="m-5 15-2 7m9-7 2 7" stroke="#cc8e43" strokeWidth="2.4" /></g>
}

function Cow({ x, y }: { x: number; y: number }) {
  return <g transform={`translate(${x} ${y})`} className="animal-cow"><ellipse cy="28" rx="35" ry="8" fill="#496b40" opacity=".2" /><rect x="-28" y="-7" width="56" height="31" rx="13" fill="#fff8e9" /><path d="M-21-5q13 2 9 15h-13q-4-7 4-15m27-1q12-3 15 8l-10 6q-8-6-5-14" fill="#71634e" /><rect x="17" y="-17" width="21" height="26" rx="9" fill="#fff8e9" /><ellipse cx="36" cy="-4" rx="9" ry="7" fill="#f1d0bc" /><path d="m19-15-6-8 12 4m9-3 8-7-1 12" fill="#fff8e9" stroke="#d5c6a9" strokeWidth="2" /><circle cx="34" cy="-10" r="1.5" fill="#493b2b" /><path d="m-17 18-1 12m14-12-1 12m19-12 1 12m9-12 1 12" stroke="#746551" strokeWidth="4" strokeLinecap="round" /><path d="M-28 1q-13 3-11-8" fill="none" stroke="#746551" strokeWidth="3" strokeLinecap="round" /></g>
}

export default function FarmEnvironment() {
  const navigate = useNavigate()
  return <div className="farm-world-wrap">
    <div className="world-topline"><div><span className="sun-stamp"><Sparkles size={16} /></span><span><strong>A lovely day on the farm</strong><small>Sunny skies · just right for growing</small></span></div><span className="world-weather">☀ <b>24°</b></span></div>
    <div className="world-scroll"><svg className="farm-world" viewBox="0 0 920 470" role="img" aria-label="Illustrated farm with four crop plots, an animal yard, bait workshop and fishing pond">
      <defs>
        <linearGradient id="meadow" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#b7d98f" /><stop offset="1" stopColor="#93c577" /></linearGradient>
        <linearGradient id="pond" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#78c9d4" /><stop offset="1" stopColor="#4a9eb2" /></linearGradient>
        <linearGradient id="soilShade" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#d39b62" /><stop offset="1" stopColor="#835b3e" /></linearGradient>
        <pattern id="grassSpecks" width="34" height="29" patternUnits="userSpaceOnUse"><circle cx="7" cy="9" r="1.4" fill="#fff8d9" opacity=".44" /><path d="M24 24q2-6 4-7" stroke="#659e54" strokeWidth="1.4" opacity=".42" /></pattern>
        <pattern id="waterLines" width="58" height="27" patternUnits="userSpaceOnUse"><path d="M4 13q10-6 20 0t20 0" fill="none" stroke="#d8f6e8" strokeWidth="2" opacity=".5"><animateTransform attributeName="transform" type="translate" values="0 0;12 0;0 0" dur="5s" repeatCount="indefinite" /></path></pattern>
      </defs>
      <path d="M35 105Q130 35 290 76T580 58Q748 42 890 105L910 372Q766 439 590 402T258 427Q102 423 18 347Z" fill="url(#meadow)" />
      <path d="M35 105Q130 35 290 76T580 58Q748 42 890 105L910 372Q766 439 590 402T258 427Q102 423 18 347Z" fill="url(#grassSpecks)" />
      <path d="M270 218C315 255 355 281 417 305S550 339 627 294 743 224 812 238" fill="none" stroke="#d8bd8c" strokeWidth="34" strokeLinecap="round" opacity=".96" />
      <path d="M270 218C315 255 355 281 417 305S550 339 627 294 743 224 812 238" fill="none" stroke="#f1dfb8" strokeWidth="21" strokeLinecap="round" />
      <g className="world-label"><rect x="89" y="82" width="120" height="23" rx="11" /><text x="149" y="98" textAnchor="middle">CROP FIELDS</text></g>
      <g className="world-label"><rect x="655" y="77" width="132" height="23" rx="11" /><text x="721" y="93" textAnchor="middle">ANIMAL YARD</text></g>
      <g className="world-label"><rect x="72" y="319" width="145" height="23" rx="11" /><text x="144" y="335" textAnchor="middle">WORM WORKSHOP</text></g>
      <g className="world-label"><rect x="701" y="331" width="123" height="23" rx="11" /><text x="762" y="347" textAnchor="middle">QUIET POND</text></g>
      <Tree x={54} y={143} scale={1.04} /><Tree x={88} y={261} scale={.78} /><Tree x={847} y={142} scale={1.03} /><Tree x={554} y={93} scale={.72} /><Tree x={326} y={366} scale={.8} /><Tree x={681} y={373} scale={.72} />
      <g className="crop-plots"><CropPlot x={112} y={126} label="Wheat" stage="ready" /><CropPlot x={255} y={123} label="Soybeans" stage="growing" /><CropPlot x={112} y={210} label="Empty" stage="empty" /><CropPlot x={255} y={207} label="Empty" stage="empty" /></g>
      <g className="animal-enclosure"><path d="M622 126h185v112H622z" fill="#d5e0a3" opacity=".38" /><path d="M626 204v-71m45 71v-71m45 71v-71m45 71v-71m45 71v-71M620 145h192m-192 42h192" stroke="#f6e8c1" strokeWidth="5" /><path d="M620 204v-14h28v14" fill="#ba8657" stroke="#8e6043" strokeWidth="2" /><Chicken x={674} y={167} /><Cow x={746} y={173} /><g className="collect-bubble"><circle cx="647" cy="117" r="14" fill="#fff8ec" /><Egg x={640} y={110} size={15} /></g><g className="collect-bubble"><circle cx="790" cy="116" r="14" fill="#fff8ec" /><Milk x={782} y={108} size={16} /></g></g>
      <g className="processor-art"><ellipse cx="172" cy="382" rx="72" ry="13" fill="#527943" opacity=".2" /><path d="M120 328h100l-7 57h-86z" fill="#e7a25b" stroke="#ad7045" strokeWidth="3" /><path d="M126 329l13-27h62l13 27" fill="#f2bf75" stroke="#ad7045" strokeWidth="3" /><rect x="143" y="344" width="53" height="24" rx="7" fill="#e7d49e" stroke="#ad7045" strokeWidth="2" /><circle cx="169" cy="356" r="7" fill="#80ad68" /><path d="M128 384h12m60 0h12" stroke="#76563d" strokeWidth="6" strokeLinecap="round" /><path d="M155 301q14-17 28 0" fill="none" stroke="#f8e6bd" strokeWidth="3" strokeDasharray="4 5"><animate attributeName="opacity" values=".2;1;.2" dur="2.3s" repeatCount="indefinite" /></path></g>
      <path d="M690 263q80-38 160 0l20 33q-77 43-159 9z" fill="#5298a7" opacity=".48" />
      <path d="M702 258q78-37 153 0l16 30q-75 38-151 8z" fill="url(#pond)" stroke="#e3d6a1" strokeWidth="7" />
      <path d="M702 258q78-37 153 0l16 30q-75 38-151 8z" fill="url(#waterLines)" />
      <g className="dock-art"><path d="m736 243 20-8 58 16-21 8z" fill="#c68c55" stroke="#986440" strokeWidth="2" /><path d="m741 244 1 11m14-6 1 11m14-6 1 11m14-6 1 11" stroke="#e6b778" strokeWidth="3" /><path d="m798 246 7-35m-7 35-13 5m13-5 14 4" stroke="#885d41" strokeWidth="2.5" /><circle cx="806" cy="210" r="3" fill="#fff1c8" className="float-dot" /></g>
      <g className="plot-key"><circle cx="421" cy="113" r="5" fill="#d99a41" /><text x="433" y="117">Ready</text><circle cx="490" cy="113" r="5" fill="#7daf64" /><text x="502" y="117">Growing</text></g>
    </svg></div>
    <div className="world-bottomline"><div className="farm-status"><span className="status-dot" /><span>Farm is looking lovely</span><small>4 plots · 2 little helpers · 1 pond</small></div><div className="world-actions"><button type="button" className="mini-action" onClick={() => navigate('/animals')}><Egg size={16} /><span>Eggs</span><b>1</b></button><button type="button" className="mini-action" onClick={() => navigate('/animals')}><Milk size={16} /><span>Milk</span><b>1</b></button><motion.button type="button" className="expand-plot" whileTap={{ scale: .97 }} onClick={() => navigate('/market')}><Plus size={16} /> Add a plot <ArrowUpRight size={14} /></motion.button></div></div>
  </div>
}