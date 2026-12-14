import React from 'react';
import {AbsoluteFill} from 'remotion';
import {EASE, EASE_OUT, mix, progress} from '../shared/flagship/type';
import {useTimeline} from '../shared/flagship/system';
import {Figure, SETTLED, Tile, abs, bold, centred, content, fit, rise, serif, settle, text} from './parts';

// The four approved compositions on a 450-frame (15 s) timeline. Each settles
// exactly on its approved layout.

// A collage piece slides into its own place from one side.
const slide = (t, at, x = 0, y = 0) => {
  const p = progress(t, at, at + 30, EASE_OUT);
  return {transform: `translate(${x * (1 - p)}px, ${y * (1 - p)}px)`, opacity: p};
};

function Hook({c, t = SETTLED}) {
  const C = c.colors;
  return (
    <AbsoluteFill style={{background: C.deep, color: C.ivory}}>
      <div style={abs({left: 64, top: 196, ...bold(fit(c.brand, 24, 24), 8), ...rise(t, 6, 14)})}>{c.brand}</div>
      <div style={abs({left: 56, top: 270, ...bold(fit(c.hook[0], 196, 9), -6), ...rise(t, -8, 50)})}>{c.hook[0]}</div>
      <div style={abs({left: 66, top: 478, ...serif(fit(c.hook[1], 104, 22)), color: C.goldLight, ...rise(t, 16)})}>{c.hook[1]}</div>
      <Tile src={c.hero} box={{left: 0, top: 660 + 50 * (1 - progress(t, -10, 30, EASE_OUT)), width: 736, height: 1260}} view={c.framing.opening} zoom={settle(t, 1.09)} />
      <AbsoluteFill style={slide(t, 10, 340)}>
        <Tile src={c.hero} box={{left: 756, top: 660, width: 324, height: 500}} view={c.framing.inset} zoom={settle(t)} />
      </AbsoluteFill>
      <AbsoluteFill style={slide(t, 20, 340)}>
        <Tile src={c.hero} box={{left: 756, top: 1180, width: 324, height: 740}} view={c.framing.finishInset} zoom={settle(t)} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

function Personal({c, t = SETTLED}) {
  const C = c.colors;
  const pieces = [
    [{left: 0, top: 0, width: 420, height: 560}, c.framing.print, -430, 0, 2],
    [{left: 0, top: 580, width: 420, height: 520}, c.framing.detail, -430, 0, 10],
    [{left: 660, top: 0, width: 420, height: 420}, c.framing.finish, 430, 0, 6],
    [{left: 660, top: 440, width: 420, height: 660}, c.framing.extra, 430, 0, 14],
  ];
  return (
    <AbsoluteFill style={{background: C.goldLight, color: C.ink}}>
      {pieces.map(([box, view, x, y, at]) => (
        <AbsoluteFill key={`${box.left}-${box.top}`} style={slide(t, at, x, y)}>
          <Tile src={c.hero} box={box} view={view} zoom={settle(t, 1.06)} />
        </AbsoluteFill>
      ))}
      <div style={abs({left: 0, top: 0, width: 1080, height: 1100, overflow: 'hidden'})}>
        <Figure src={c.cutout} x={90} y={120 + 90 * (1 - progress(t, 0, 50, EASE_OUT))} scale={0.88} />
      </div>
      <div style={abs({...centred(1080, 1150), ...bold(fit(c.styleTitle, 96, 14), 6), ...rise(t, 22)})}>{c.styleTitle}</div>
      <div style={abs({left: 90, right: 90, top: 1282, textAlign: 'center', ...text(33), ...rise(t, 32, 22)})}>
        {c.styleLines.map((line) => (
          <div key={line}>{line}</div>
        ))}
      </div>
      <div style={abs({...centred(1080, 1414), ...rise(t, 42, 18)})}>
        <span style={{...serif(52), borderBottom: `2px solid ${C.ink}`}}>{c.cta}</span>
      </div>
    </AbsoluteFill>
  );
}

function Express({c, t = SETTLED}) {
  const C = c.colors;
  const scale = 0.98;
  const x = -84;
  const y = 1920 - 1537 * scale;
  return (
    <AbsoluteFill style={{background: C.accent, color: C.ivory}}>
      <div style={abs({left: 64, top: 196, ...bold(fit(c.brand, 24, 24), 8), ...rise(t, 4, 14)})}>{c.brand}</div>
      <div style={abs({left: 62, top: 262, ...serif(fit(c.express, 176, 16)), ...rise(t, 8, 44)})}>{c.express}</div>
      <Figure src={c.cutout} x={x} y={y + 100 * (1 - progress(t, -10, 44, EASE_OUT))} scale={scale} />
      {c.points.slice(0, c.callouts.length).map(([px, py], i) => {
        const from = {x: x + px * scale, y: y + py * scale};
        const labelY = 800 + i * 190;
        const at = 34 + i * 9;
        const draw = progress(t, at, at + 18);
        return (
          <React.Fragment key={c.callouts[i]}>
            <svg width={1080} height={1920} style={abs({left: 0, top: 0})}>
              <polyline points={`${from.x},${from.y} 740,${labelY + 18} 790,${labelY + 18}`} fill="none" stroke={C.ivory} strokeWidth={2} pathLength={1} strokeDasharray={draw >= 1 ? 'none' : `${draw} 1`} opacity={draw > 0 ? 1 : 0} />
              <circle cx={from.x} cy={from.y} r={7 * progress(t, at - 4, at + 6)} fill={C.ivory} />
            </svg>
            <div style={abs({left: 806, top: labelY - 14, width: 240, ...text(30), fontWeight: 700, lineHeight: 1.3, ...rise(t, at + 10, 16, 16)})}>{c.callouts[i]}</div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
}

function ShopTheLook({c, t = SETTLED}) {
  const C = c.colors;
  const line = `${c.name}, ${c.colourName}`;
  return (
    <AbsoluteFill style={{background: C.ivory, color: C.ink}}>
      <div style={abs({...centred(1080, 178), ...bold(fit(c.brand, 24, 24), 9), color: C.accent, ...rise(t, 6, 14)})}>{c.brand}</div>
      <div style={abs({...centred(1080, 232), ...bold(74, 9), ...rise(t, 10)})}>Shop the look</div>
      <div style={abs({...centred(1080, 330), ...serif(fit(line, 58, 40)), ...rise(t, 16)})}>{line}</div>
      <div style={abs({...centred(1080, 420), ...text(52), lineHeight: 1.2, ...rise(t, 24, 24)})}>
        <span style={{fontWeight: 700}}>{c.price}</span>
        <span style={{display: 'inline-block', width: 2, height: 46, background: C.ink, margin: '0 34px', verticalAlign: '-6px'}} />
        <span style={{position: 'relative', ...bold(fit(c.cta, 32, 16), 4), paddingBottom: 6, borderBottom: '3px solid transparent'}}>
          {c.cta}
          <span style={abs({left: 0, bottom: -3, height: 3, display: 'block', width: `${100 * progress(t, 40, 68, EASE_OUT)}%`, background: C.ink})} />
        </span>
      </div>
      <div style={abs({...centred(1080, 506), ...text(fit(c.terms, 25, 72)), ...rise(t, 32, 12)})}>{c.terms}</div>
      <div style={abs({...centred(1080, 548), ...text(fit(c.disclaimer, 25, 72)), fontWeight: 700, color: C.deep, ...rise(t, 38, 12)})}>{c.disclaimer}</div>
      <Tile src={c.hero} box={{left: 0, top: 622 + 60 * (1 - progress(t, 0, 36, EASE_OUT)), width: 1080, height: 1298}} view={{x: 0, y: 45, scale: 1080 / 1023}} zoom={settle(t, 1.05, 90)} />
      <div style={abs({left: 1052, top: 700, transform: 'rotate(90deg)', transformOrigin: 'left top', ...bold(20, 9), color: C.ivory, opacity: progress(t, 30, 54)})}>{c.edit}</div>
    </AbsoluteFill>
  );
}

const PAGES = [
  {Page: Hook, at: 0},
  {Page: Personal, at: 108},
  {Page: Express, at: 220},
  {Page: ShopTheLook, at: 332},
];
const TURN = 26;

// The signature transition: the next page arrives as three staggered columns.
function Columns({p, children}) {
  if (p >= 1) return children;
  const d = [0, 1, 2]
    .map((i) => {
      const own = Math.min(1, Math.max(0, p * 1.5 - i * 0.25));
      const top = mix(1920, 0, EASE(own));
      return `M ${i * 360} ${top} h 361 V 1920 h -361 Z`;
    })
    .join(' ');
  return <AbsoluteFill style={{clipPath: `path('${d}')`}}>{children}</AbsoluteFill>;
}

export default function LifestyleEdit(props) {
  const c = content(props);
  const t = useTimeline();
  return (
    <AbsoluteFill style={{background: c.colors.deep}}>
      {PAGES.map(({Page, at}, i) => {
        const next = PAGES[i + 1];
        if (t < at || (next && t >= next.at + TURN)) return null;
        const page = <Page c={c} t={t - at} />;
        return at === 0 ? (
          <React.Fragment key={at}>{page}</React.Fragment>
        ) : (
          <Columns key={at} p={progress(t, at, at + TURN, (v) => v)}>
            {page}
          </Columns>
        );
      })}
    </AbsoluteFill>
  );
}
