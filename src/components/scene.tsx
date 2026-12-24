/** A circle as scissors cut it: short straight snips, not a perfect curve. */
function snip(cx: number, cy: number, r: number, sides = 15): string {
  return Array.from({ length: sides }, (_, i) => {
    const angle = (i / sides) * Math.PI * 2;
    const radius = r * (1 + 0.035 * Math.sin(i * 2.4));
    return `${(cx + radius * Math.cos(angle)).toFixed(1)},${(cy + radius * Math.sin(angle)).toFixed(1)}`;
  }).join(" ");
}

/** Decorative header. Each group is one sheet of paper and casts its own shadow. */
export function Scene() {
  return (
    <svg className="scene" viewBox="0 0 1440 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <g className="sheet-piece">
        <polygon points={snip(985, 168, 104, 19)} fill="var(--sun-ring)" />
      </g>
      <g className="sheet-piece">
        <polygon points={snip(985, 168, 72)} fill="var(--sun)" />
      </g>

      <g className="sheet-piece hanging slow">
        <path d="M1235 -900V84" className="string" />
        <polygon points="1160,118 1172,96 1198,92 1212,72 1246,70 1262,88 1290,88 1308,110 1300,126 1168,128" fill="var(--cloud)" />
      </g>
      <g transform="translate(150 14) scale(.85)">
      <g className="sheet-piece hanging">
        <path d="M690 -900V66" className="string" />
        <polygon points="622,74 666,66 670,102 627,109" fill="var(--blue)" />
        <polygon points="714,57 758,50 762,86 718,93" fill="var(--blue)" />
        <path d="M644 71l4 35M736 54l4 35M624 91l44-7M716 75l44-7" className="fold" />
        <polygon points="668,62 712,55 718,98 674,105" fill="var(--marigold)" />
        <polygon points={snip(693, 80, 11, 9)} fill="var(--ink-paper)" />
      </g>
      </g>

      <g className="sheet-piece">
        <polygon points="0,196 92,150 168,172 262,112 356,164 452,140 560,190 668,158 772,204 884,176 1010,214 1120,158 1218,186 1322,122 1440,172 1440,300 0,300" fill="var(--hill-back)" />
      </g>

      <g className="sheet-piece">
        <polygon points="1130,128 1186,124 1189,300 1128,300" fill="var(--plum)" />
        <polygon points="1196,168 1262,164 1264,300 1194,300" fill="var(--red)" />
        <path d="M1142 146h32v9h-32zM1142 166h32v9h-32zM1142 186h32v9h-32zM1208 184h16v16h-16zM1234 184h16v16h-16zM1208 210h16v16h-16zM1234 210h16v16h-16z" fill="var(--window)" />
      </g>
      <g className="sheet-piece mast" transform="translate(480 0)">
        <path d="M368 262L396 92h8l28 170h-12l-9-52h-22l-9 52zM391 196h18l-4-26h-10zM397 156h6l-3-20z" fill="var(--steel)" fillRule="evenodd" />
        <polygon points={snip(400, 86, 11, 9)} fill="var(--red)" />
      </g>
      <g className="sheet-piece mast" transform="translate(480 0)">
        <path d="M424 60l9-7q22 33 0 66l-9-7q17-26 0-52zM446 44l9-7q33 49 0 98l-9-7q28-42 0-84zM376 60l-9-7q-22 33 0 66l9-7q-17-26 0-52zM354 44l-9-7q-33 49 0 98l9-7q-28-42 0-84z" fill="var(--marigold)" />
      </g>

      <g className="sheet-piece">
        <polygon points="0,238 120,204 246,232 372,196 508,240 640,214 790,246 930,220 1068,250 1204,212 1330,240 1440,206 1440,300 0,300" fill="var(--hill-mid)" />
      </g>

      <g className="sheet-piece">
        <path d="M722 196h8v-24h-8z" fill="var(--ink-paper)" />
        <polygon points={snip(726, 166, 10, 9)} fill="var(--red)" />
        <polygon points="668,198 784,193 789,290 664,290" fill="var(--robot)" />
        <polygon points="652,226 668,224 667,254 651,252" fill="var(--marigold)" />
        <polygon points="786,223 801,225 802,252 787,253" fill="var(--marigold)" />
      </g>
      <g className="sheet-piece">
        <polygon points={snip(702, 230, 15, 11)} fill="var(--cloud)" />
        <polygon points={snip(751, 228, 15, 11)} fill="var(--cloud)" />
        <polygon points={snip(705, 233, 6, 7)} fill="var(--pupil)" />
        <polygon points={snip(754, 231, 6, 7)} fill="var(--pupil)" />
      </g>

      <g className="sheet-piece">
        <path d="M1034 288l14-54h10l14 54z" fill="var(--ink-paper)" />
        <path d="M1008 176l84 50q-22 30-58 9t-26-59z" fill="var(--cloud)" />
        <path d="M1048 204l26-32 6 5-26 32z" fill="var(--red)" />
        <polygon points={snip(1078, 172, 8, 8)} fill="var(--red)" />
      </g>

      <g className="sheet-piece">
        <polygon points="0,274 88,258 210,276 338,252 470,274 612,258 742,272 866,256 1002,276 1136,258 1290,274 1440,254 1440,310 0,310" fill="var(--ground)" />
      </g>
    </svg>
  );
}

export function Lettering({ text }: { text: string }) {
  return (
    <>
      <span className="visually-hidden">{text}</span>
      <span aria-hidden="true" className="letters">
        {text.split(" ").map((word) => <span key={word}>{[...word].map((letter, i) => <b key={i}>{letter}</b>)}</span>)}
      </span>
    </>
  );
}
