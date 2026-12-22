"use client";
import { useConfiguration } from "./Configuration";
import { hex, paints, tourer } from "../studio/finishes";

// Original vector study. No production vehicle or manufacturer is represented.
export function Coupe() {
  const {choice}=useConfiguration();
  const paint=choice.vehicle===tourer.id?choice.paint:0;
  const tint=hex(paint);
  return <svg className="coupe" viewBox="0 0 1100 340" role="img" aria-label={paints[paint].name+" grand tourer in profile"}>
    <defs>
      <linearGradient id="metal" x2="0" y2="1">
        <stop stopColor="#fff6e7"/><stop offset=".07" stopColor="#96948e"/>
        <stop offset=".32" stopColor="#504f4a"/><stop offset=".41" stopColor="#e2dcd0"/>
        <stop offset=".49" stopColor="#faf3e4"/><stop offset=".54" stopColor="#87847c"/>
        <stop offset=".74" stopColor="#282824"/><stop offset=".93" stopColor="#090909"/>
        <stop offset="1" stopColor="#867f74"/>
      </linearGradient>
      <linearGradient id="paint" x2="0" y2="1">
        <stop stopColor="#fff6e7"/><stop offset=".08" stopColor={tint}/>
        <stop offset=".34" stopColor={tint}/><stop offset=".46" stopColor="#fff6e7"/>
        <stop offset=".55" stopColor={tint}/><stop offset=".9" stopColor="#101010"/>
        <stop offset="1" stopColor={tint}/>
      </linearGradient>
      <linearGradient id="glass" x2=".2" y2="1">
        <stop stopColor="#625f59"/><stop offset=".7" stopColor="#111111"/><stop offset="1"/>
      </linearGradient>
      <radialGradient id="shadow"><stop offset=".55"/><stop offset="1" stopOpacity="0"/></radialGradient>
      <radialGradient id="rim"><stop stopColor="#080808"/><stop offset=".88" stopColor="#232323"/><stop offset="1"/></radialGradient>
      <g id="wheel">
        <circle r="85" fill="url(#rim)" stroke="#080808" strokeWidth="5"/>
        <circle r="66" fill="#0b0b0b" stroke="url(#metal)" strokeWidth="4"/>
        <circle r="49" fill="#262523" stroke="#393733"/>
        {Array.from({length:15},(_,i)=><path key={i} transform={`rotate(${24*i})`} d="M-4 0 -12 -61 -6 -64 5 -8Z" fill="#111" stroke="#948d81" strokeWidth="1.3"/>)}
        <circle r="15" fill="#111" stroke="#777"/><circle r="6" fill="#b2aca1"/>
      </g>
    </defs>
    <ellipse cx="550" cy="296" rx="548" ry="42" fill="url(#shadow)"/>
    <path fill="url(#paint)" stroke="#c0b6a4" d="M42 251 56 235 49 202 Q53 182 120 164 Q209 137 345 126 L478 65 Q523 45 641 50 Q711 52 808 94 Q860 116 943 119 L1039 117 1018 137 1037 163 1031 206 1045 231 985 257 941 260 C967 69 721 73 751 266 L346 271 C375 69 126 79 154 265 L50 259Z"/>
    <path fill="url(#glass)" stroke="#b3aea5" strokeWidth="2" d="M363 128 Q444 84 501 67 Q545 53 640 59 Q712 64 794 114 L609 126Z"/>
    <path d="M385 126 509 62 490 65 354 127 M647 57 682 122 696 122 657 57" fill="#141414"/>
    <path d="M52 204 Q207 78 384 162 C525 183 690 157 786 130 Q868 110 1016 144 Q866 124 785 144 C593 196 462 180 378 169 Q219 97 52 204" fill="url(#paint)" opacity=".75"/>
    <path d="M352 249 Q538 246 707 180 L666 232 735 248Z" fill="url(#glass)"/>
    <path d="M412 131 Q379 173 406 246 L654 239 Q703 202 686 122" fill="none" stroke="#161616"/>
    <path d="M619 148h36" stroke="#222" strokeWidth="5"/>
    <path d="M421 134 410 112 Q446 95 461 118 L452 127Z" fill="url(#paint)"/>
    <path d="M59 194 145 164 118 186Z M51 220 115 212 89 245 57 247Z" fill="#090909"/>
    <path d="M63 193 135 170" stroke="#fff7de" strokeWidth="4"/>
    <path d="M944 148 1028 144" stroke="#350b06" strokeWidth="10"/>
    <path d="M952 147 1027 144" stroke="#ff5535" strokeWidth="3"/>
    <use href="#wheel" x="250" y="211"/><use href="#wheel" x="846" y="211"/>
  </svg>;
}

