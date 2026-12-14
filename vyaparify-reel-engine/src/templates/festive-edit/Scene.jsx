import React from 'react';
import {AbsoluteFill, Img} from 'remotion';
import {EASE, EASE_OUT, mix, progress} from '../shared/flagship/type';
import {useTimeline} from '../shared/flagship/system';
import {ArchLines, ArchPhoto, Motif, Rule, SETTLED, abs, caps, centred, clipArch, content, fit, rise, script, serif, write} from './parts';

// The four approved compositions. Each takes a local frame `t` on a 450-frame
// (15 s) timeline and settles exactly on its approved layout.

const glide = (t, from = 1.07, until = 108) => mix(from, 1, progress(t, 0, until, (v) => v));
const draw = (t, at = 0) => progress(t, at, at + 46);
const pop = (t, at) => {
  const p = progress(t, at, at + 22, EASE_OUT);
  return {opacity: p, transform: `scale(${mix(0.4, 1, p)}) rotate(${mix(-45, 0, p)}deg)`};
};

function Head({c, t, top, scriptTop, size, lines, brandColour, capsColour, scriptColour, brandSize = 26, capsSize = 50, spacing = 16}) {
  return (
    <>
      <div style={abs({...centred(1080, 196), ...caps(fit(c.brand, brandSize, 22), 11), color: brandColour, ...rise(t, 4, 14)})}>{c.brand}</div>
      <div style={abs({...centred(1080, top), ...caps(fit(lines[0], capsSize, 14), spacing), color: capsColour, ...rise(t, -8, 26)})}>{lines[0]}</div>
      <div style={abs({...centred(1080, scriptTop), ...script(fit(lines[1], size, 9), scriptColour), ...write(t, 10)})}>{lines[1]}</div>
    </>
  );
}

function Opening({t = SETTLED}) {
  const c = content.current;
  const C = c.colors;
  const box = {left: 100, top: 720, width: 880, height: 1200};
  const lift = 90 * (1 - progress(t, -10, 40, EASE_OUT));
  return (
    <AbsoluteFill style={{background: C.deep, color: C.ivory}}>
      <Head c={c} t={t} top={286} scriptTop={408} size={250} lines={c.opening} brandColour={C.goldLight} capsColour={C.ivory} scriptColour={C.goldLight} />
      <AbsoluteFill style={{transform: `translateY(${lift}px)`}}>
        <ArchLines box={box} offsets={[20, 34]} colour={C.gold} draw={draw(t, 2)} />
        <ArchPhoto src={c.hero} box={box} view={c.framing.opening} zoom={glide(t, 1.1)} />
      </AbsoluteFill>
      <Motif x={70} y={720} colour={C.gold} style={pop(t, 30)} />
      <Motif x={1010} y={720} colour={C.gold} style={pop(t, 36)} />
    </AbsoluteFill>
  );
}

function Details({t = SETTLED}) {
  const c = content.current;
  const C = c.colors;
  const big = {left: 70, top: 668, width: 620, height: 760};
  const small = {left: 724, top: 868, width: 290, height: 400};
  return (
    <AbsoluteFill style={{background: C.ivory, color: C.ink}}>
      <Head c={c} t={t} brandSize={24} capsSize={46} spacing={13} top={274} scriptTop={396} size={196} lines={c.details} brandColour={C.accent} capsColour={C.accent} scriptColour={C.accent} />
      <ArchLines box={big} offsets={[14, 24]} colour={C.gold} draw={draw(t, 8)} />
      <ArchPhoto src={c.hero} box={big} view={c.framing.detail} zoom={glide(t)} />
      <AbsoluteFill style={rise(t, 24, 70, 32)}>
        <ArchLines box={small} offsets={[12]} colour={C.gold} draw={draw(t, 28)} />
        <ArchPhoto src={c.hero} box={small} view={c.framing.inset} zoom={glide(t, 1.05)} />
      </AbsoluteFill>
      <Motif x={869} y={776} size={54} colour={C.gold} style={pop(t, 40)} />
      <div style={abs({left: 724, top: 1296, width: 290, textAlign: 'center', ...serif(34), ...rise(t, 44, 18)})}>{c.notes[1]}</div>
      <div style={abs({left: 70, top: 1456, width: 620, textAlign: 'center', ...serif(34), ...rise(t, 36, 18)})}>{c.notes[0]}</div>
    </AbsoluteFill>
  );
}

function Statement({t = SETTLED}) {
  const c = content.current;
  const C = c.colors;
  const arch = {left: 70, top: 600, width: 670, height: 1320};
  const scale = 0.9;
  return (
    <AbsoluteFill style={{background: C.accent, color: C.ivory}}>
      <Head c={c} t={t} top={296} scriptTop={348} size={236} lines={c.statement} brandColour={C.goldLight} capsColour={C.ivory} scriptColour={C.goldLight} />
      <div style={abs({...arch, clipPath: clipArch(arch.width, arch.height), background: C.ivory})} />
      <ArchLines box={arch} offsets={[18, 30]} colour={C.gold} draw={draw(t, 6)} />
      <Img src={c.cutout} style={abs({left: -18, top: 1920 - 1537 * scale + 80 * (1 - progress(t, 0, 46, EASE_OUT)), width: 1023 * scale, height: 1537 * scale, maxWidth: 'none', objectFit: 'cover'})} />
      <Motif x={900} y={930} size={72} colour={C.gold} style={pop(t, 30)} />
      {c.features.slice(0, 4).map((line, i) => (
        <div key={line} style={abs({left: 776, top: 1040 + i * 92, width: 250, textAlign: 'center', ...rise(t, 34 + i * 7, 18)})}>
          <div style={caps(fit(line, 25, 13), 5)}>{line}</div>
          <div style={{width: 40 * progress(t, 44 + i * 7, 66 + i * 7), height: 1.5, background: C.gold, margin: '18px auto 0'}} />
        </div>
      ))}
    </AbsoluteFill>
  );
}

function Closing({t = SETTLED}) {
  const c = content.current;
  const C = c.colors;
  const arch = {left: 180, top: 258, width: 720, height: 746};
  return (
    <AbsoluteFill style={{background: C.ivory, color: C.ink}}>
      <div style={abs({...centred(1080, 190), ...caps(fit(c.brand, 27, 22), 11), color: C.accent, ...rise(t, 6, 14)})}>{c.brand}</div>
      <ArchLines box={arch} offsets={[16, 28]} colour={C.gold} draw={draw(t)} />
      <ArchPhoto src={c.hero} box={arch} view={c.framing.finish} zoom={glide(t, 1.06, 90)} />
      <Motif x={100} y={690} colour={C.gold} style={pop(t, 24)} />
      <Motif x={980} y={690} colour={C.gold} style={pop(t, 30)} />
      <div style={abs({...centred(1080, 1038), ...script(fit(c.colourName, 122, 14), C.accent), ...write(t, 12, 30)})}>{c.colourName}</div>
      <div style={abs({...centred(1080, 1196), ...caps(fit(c.name, 29, 30), 7), ...rise(t, 26, 18)})}>{c.name}</div>
      <Rule top={1256} colour={C.gold} grow={progress(t, 32, 60)} />
      <div style={abs({...centred(1080, 1272), ...serif(78), ...rise(t, 34, 20)})}>{c.price}</div>
      <div style={abs({...centred(1080, 1366), fontFamily: caps(24).fontFamily, fontSize: fit(c.terms, 24, 72), ...rise(t, 42, 12)})}>{c.terms}</div>
      <div style={abs({left: 300, top: 1406, width: 480, height: 84, background: C.accent, color: C.ivory, display: 'flex', alignItems: 'center', justifyContent: 'center', ...rise(t, 48, 24)})}>
        <div style={caps(fit(c.cta, 27, 17), 8)}>{c.cta}</div>
      </div>
    </AbsoluteFill>
  );
}

const PAGES = [
  {Page: Opening, at: 0},
  {Page: Details, at: 108},
  {Page: Statement, at: 220},
  {Page: Closing, at: 332},
];
const TURN = 26;

// The signature transition: the next page rises through a growing arch.
function ArchReveal({p, children}) {
  if (p >= 1) return children;
  const width = 1400;
  return (
    <AbsoluteFill style={{clipPath: `path('${archTranslate(width, 2900, (1080 - width) / 2, mix(1920, -900, p))}')`}}>
      {children}
    </AbsoluteFill>
  );
}

// archPath positioned on the canvas: offsets every coordinate pair.
function archTranslate(width, height, dx, dy) {
  const path = clipArch(width, height).slice("path('".length, -2);
  return path.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${Number(x) + dx} ${Number(y) + dy}`);
}

export default function FestiveEdit(props) {
  content.current = content(props);
  const t = useTimeline();
  return (
    <AbsoluteFill style={{background: content.current.colors.deep}}>
      {PAGES.map(({Page, at}, i) => {
        const next = PAGES[i + 1];
        if (t < at || (next && t >= next.at + TURN)) return null;
        const page = <Page t={t - at} />;
        return at === 0 ? (
          <React.Fragment key={at}>{page}</React.Fragment>
        ) : (
          <ArchReveal key={at} p={progress(t, at, at + TURN, EASE)}>
            {page}
          </ArchReveal>
        );
      })}
    </AbsoluteFill>
  );
}
