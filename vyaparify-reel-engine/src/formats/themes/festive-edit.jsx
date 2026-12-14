import React from 'react';
import {AbsoluteFill, Img} from 'remotion';
import {ArchLines, ArchPhoto, Motif, Rule, abs, caps, centred, clipArch, content, fit, sans, script, serif} from '../../templates/festive-edit/parts';
import {adapt} from '../adapt';

// The Festive Edit recomposed per platform: same arches, motif, colours and type.

// The whole look, head to hem, centred in a box of any shape.
const whole = (box) => {
  const scale = Math.max(box.height / 1250, box.width / 1023);
  return {x: (1023 - box.width / scale) / 2, y: 25, scale};
};
const archWidth = (height, max) => Math.min(max, height * 0.9);
const Button = ({c, size = 25}) => (
  <div style={{display: 'inline-block', background: c.colors.accent, color: c.colors.ivory, padding: '20px 50px', ...caps(fit(c.cta, size, 17), 7)}}>{c.cta}</div>
);

function Hero(p) {
  const {w, h} = p;
  const c = content(p);
  const C = c.colors;
  const u = h / 1350;
  const box = {left: 110, top: 462 * u, width: w - 220, height: h - 462 * u};
  return (
    <AbsoluteFill style={{background: C.deep, color: C.ivory}}>
      <div style={abs({...centred(w, 56), ...caps(fit(c.brand, 23, 22), 10), color: C.goldLight})}>{c.brand}</div>
      <div style={abs({...centred(w, 116), ...caps(fit(c.opening[0], 42, 14), 14)})}>{c.opening[0]}</div>
      <div style={abs({...centred(w, 190), ...script(fit(c.opening[1], 200, 9), C.goldLight)})}>{c.opening[1]}</div>
      <ArchLines box={box} offsets={[18, 30]} colour={C.gold} />
      <ArchPhoto src={c.hero} box={box} view={whole(box)} />
      <Motif x={64} y={box.top} colour={C.gold} size={52} />
      <Motif x={w - 64} y={box.top} colour={C.gold} size={52} />
    </AbsoluteFill>
  );
}

function Offer(p) {
  const {w, h, top = 0, bottom = 0} = p;
  // A square offer needs the side-by-side layout.
  if (h <= w) return <Split {...p} offer />;
  const c = content(p);
  const C = c.colors;
  const u = w / 1080;
  const archTop = top + 130;
  const textHeight = 440 * u;
  const height = h - bottom - textHeight - archTop;
  const width = archWidth(height, w - 260);
  const box = {left: (w - width) / 2, top: archTop, width, height};
  const y = archTop + height;
  return (
    <AbsoluteFill style={{background: C.ivory, color: C.ink}}>
      <div style={abs({...centred(w, top + 50), ...caps(fit(c.brand, 23, 22), 10), color: C.accent})}>{c.brand}</div>
      <ArchLines box={box} offsets={[14, 24]} colour={C.gold} />
      <ArchPhoto src={c.hero} box={box} view={whole(box)} />
      <Motif x={box.left - 64} y={archTop + height * 0.6} colour={C.gold} size={48} />
      <Motif x={box.left + width + 64} y={archTop + height * 0.6} colour={C.gold} size={48} />
      <div style={abs({...centred(w, y + 20 * u), ...script(fit(c.colourName, 104 * u, 14), C.accent)})}>{c.colourName}</div>
      <div style={abs({...centred(w, y + 156 * u), ...caps(fit(c.name, 25 * u, 30), 6)})}>{c.name}</div>
      <Rule mid={w / 2} top={y + 212 * u} colour={C.gold} />
      <div style={abs({...centred(w, y + 228 * u), ...serif(64 * u)})}>{c.price}</div>
      <div style={abs({...centred(w, y + 308 * u), ...sans(fit(c.terms, 21 * u, 72))})}>{c.terms}</div>
      <div style={abs(centred(w, y + 352 * u))}>
        <Button c={c} size={23 * u} />
      </div>
    </AbsoluteFill>
  );
}

function Split(p) {
  const {w, h, offer} = p;
  const c = content(p);
  const C = c.colors;
  const col = w * (offer ? 0.52 : 0.46);
  const box = {left: 52, top: 60, width: col - 84, height: h - 60};
  const x = col + 16;
  const right = {left: x, width: w - x - 34, textAlign: 'center'};
  return (
    <AbsoluteFill style={{background: offer ? C.ivory : C.deep, color: offer ? C.ink : C.ivory}}>
      <ArchLines box={box} offsets={[14, 24]} colour={C.gold} />
      <ArchPhoto src={c.hero} box={box} view={whole(box)} />
      <div style={abs({...right, top: 58, ...caps(16, 6), color: offer ? C.accent : C.goldLight, whiteSpace: 'normal'})}>{c.brand}</div>
      {offer ? (
        <>
          <div style={abs({...right, top: h * 0.15, ...script(fit(c.colourName, 96, 10), C.accent), whiteSpace: 'nowrap'})}>{c.colourName}</div>
          <div style={abs({...right, top: h * 0.3, ...caps(22, 5), whiteSpace: 'normal', lineHeight: 1.6})}>{c.name}</div>
          <Rule mid={x + right.width / 2} top={h * 0.45} width={80} colour={C.gold} />
          <div style={abs({...right, top: h * 0.49, ...serif(62)})}>{c.price}</div>
          <div style={abs({...right, top: h * 0.6, ...sans(21)})}>
            {c.terms.split(' · ').map((line) => (
              <div key={line} style={{marginBottom: 6}}>{line}</div>
            ))}
          </div>
          <div style={abs({...right, bottom: 56})}>
            <Button c={c} size={22} />
          </div>
        </>
      ) : (
        <>
          <div style={abs({...right, top: h * 0.24, ...caps(fit(c.opening[0], 34, 14), 10)})}>{c.opening[0]}</div>
          <div style={abs({...right, top: h * 0.33, ...script(fit(c.opening[1], 150, 9), C.goldLight)})}>{c.opening[1]}</div>
          <Rule mid={x + right.width / 2} top={h * 0.68} colour={C.gold} />
          <div style={abs({...right, top: h * 0.73, ...caps(19, 5), whiteSpace: 'normal'})}>{c.name}</div>
        </>
      )}
    </AbsoluteFill>
  );
}

function Detail(p) {
  const {w, h, n} = p;
  const c = content(p);
  const C = c.colors;
  if (n === 1) {
    const big = {left: 60, top: 420, width: 640, height: 790};
    const inset = {left: 734, top: 640, width: 290, height: 400};
    return (
      <AbsoluteFill style={{background: C.ivory, color: C.ink}}>
        <div style={abs({...centred(w, 62), ...caps(fit(c.details[0], 40, 14), 12), color: C.accent})}>{c.details[0]}</div>
        <div style={abs({...centred(w, 170), ...script(fit(c.details[1], 170, 9), C.accent)})}>{c.details[1]}</div>
        <ArchLines box={big} offsets={[14, 24]} colour={C.gold} />
        <ArchPhoto src={c.hero} box={big} view={c.framing.detail} />
        <ArchLines box={inset} offsets={[12]} colour={C.gold} />
        <ArchPhoto src={c.hero} box={inset} view={c.framing.inset} />
        <Motif x={879} y={548} size={52} colour={C.gold} />
        <div style={abs({left: 734, top: 1066, width: 290, textAlign: 'center', ...serif(32)})}>{c.notes[1]}</div>
        <div style={abs({left: 60, top: 1244, width: 640, textAlign: 'center', ...serif(32)})}>{c.notes[0]}</div>
      </AbsoluteFill>
    );
  }
  const arch = {left: 60, top: 330, width: 680, height: h - 330};
  return (
    <AbsoluteFill style={{background: C.accent, color: C.ivory}}>
      <div style={abs({...centred(w, 62), ...caps(fit(c.statement[0], 40, 14), 12)})}>{c.statement[0]}</div>
      <div style={abs({...centred(w, 130), ...script(fit(c.statement[1], 190, 9), C.goldLight)})}>{c.statement[1]}</div>
      <div style={abs({...arch, clipPath: clipArch(arch.width, arch.height), background: C.ivory})} />
      <ArchLines box={arch} offsets={[16, 28]} colour={C.gold} />
      <Img src={c.cutout} style={abs({left: 24, top: h - 1537 * 0.65, width: 1023 * 0.65, height: 1537 * 0.65, maxWidth: 'none', objectFit: 'cover'})} />
      <Motif x={900} y={620} size={66} colour={C.gold} />
      {c.features.slice(0, 4).map((line, i) => (
        <div key={line} style={abs({left: 776, top: 730 + i * 92, width: 250, textAlign: 'center'})}>
          <div style={caps(fit(line, 24, 13), 5)}>{line}</div>
          <div style={{width: 40, height: 1.5, background: C.gold, margin: '18px auto 0'}} />
        </div>
      ))}
    </AbsoluteFill>
  );
}

export default adapt({Hero, Offer, Split, Detail});
