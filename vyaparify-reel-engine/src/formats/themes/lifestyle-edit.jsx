import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Figure, Tile, abs, bold, centred, content, fit, serif, text} from '../../templates/lifestyle-edit/parts';
import {adapt} from '../adapt';

// The Lifestyle Edit recomposed per platform.

// The whole garment in a box: side margins are cropped before the garment is.
const whole = (box) => {
  const scale = Math.max(box.height / 1250, box.width / 1023);
  return {x: (1023 - box.width / scale) / 2, y: 40, scale};
};
const Link = ({c, size}) => <span style={{...bold(fit(c.cta, size, 16), 4), borderBottom: `3px solid ${c.colors.ink}`, paddingBottom: 6}}>{c.cta}</span>;

function Hero(p) {
  const {w, h} = p;
  const c = content(p);
  const C = c.colors;
  const top = 450;
  const main = {left: 0, top, width: 736, height: h - top};
  return (
    <AbsoluteFill style={{background: C.deep, color: C.ivory}}>
      <div style={abs({left: 64, top: 60, ...bold(fit(c.brand, 22, 24), 8)})}>{c.brand}</div>
      <div style={abs({left: 56, top: 118, ...bold(fit(c.hook[0], 180, 9), -6)})}>{c.hook[0]}</div>
      <div style={abs({left: 66, top: 310, ...serif(fit(c.hook[1], 92, 22)), color: C.goldLight})}>{c.hook[1]}</div>
      <Tile src={c.hero} box={main} view={whole(main)} />
      <Tile src={c.hero} box={{left: 756, top, width: w - 756, height: 400}} view={c.framing.inset} />
      <Tile src={c.hero} box={{left: 756, top: top + 420, width: w - 756, height: h - top - 420}} view={c.framing.finishInset} />
    </AbsoluteFill>
  );
}

function Offer(p) {
  const {w, h, top = 0, bottom = 0} = p;
  const c = content(p);
  const C = c.colors;
  const u = w / 1080;
  const photoTop = top + 420 * u;
  const box = {left: 0, top: photoTop, width: w, height: h - bottom - photoTop};
  const line = `${c.name}, ${c.colourName}`;
  return (
    <AbsoluteFill style={{background: C.ivory, color: C.ink}}>
      <div style={abs({...centred(w, top + 40 * u), ...bold(fit(c.brand, 21 * u, 24), 9), color: C.accent})}>{c.brand}</div>
      <div style={abs({...centred(w, top + 84 * u), ...bold(62 * u, 8)})}>Shop the look</div>
      <div style={abs({...centred(w, top + 166 * u), ...serif(fit(line, 50 * u, 40))})}>{line}</div>
      <div style={abs({...centred(w, top + 238 * u), ...text(48 * u), lineHeight: 1.2})}>
        <span style={{fontWeight: 700}}>{c.price}</span>
        <span style={{display: 'inline-block', width: 40 * u}} />
        <Link c={c} size={28 * u} />
      </div>
      <div style={abs({...centred(w, top + 322 * u), ...text(fit(c.terms, 22 * u, 72))})}>{c.terms}</div>
      <div style={abs({...centred(w, top + 358 * u), ...text(fit(c.disclaimer, 22 * u, 72)), fontWeight: 700, color: C.deep})}>{c.disclaimer}</div>
      <Tile src={c.hero} box={box} view={whole(box)} />
    </AbsoluteFill>
  );
}

function Split(p) {
  const {w, h, offer} = p;
  const c = content(p);
  const C = c.colors;
  const col = w * (offer ? 0.54 : 0.48);
  const box = {left: 0, top: 0, width: col, height: h};
  const x = col + 36;
  const room = {left: x, width: w - x - 30};
  return (
    <AbsoluteFill style={{background: offer ? C.ivory : C.deep, color: offer ? C.ink : C.ivory}}>
      <Tile src={c.hero} box={box} view={whole(box)} />
      <div style={abs({...room, top: 56, ...bold(16, 6), whiteSpace: 'normal', color: offer ? C.accent : C.goldLight})}>{c.brand}</div>
      {offer ? (
        <>
          <div style={abs({...room, top: h * 0.15, ...serif(56), whiteSpace: 'normal'})}>{c.name}, {c.colourName}</div>
          <div style={abs({...room, top: h * 0.45, ...text(64), fontWeight: 700, lineHeight: 1.1})}>{c.price}</div>
          <div style={abs({...room, top: h * 0.54, ...text(23)})}>
            {c.terms.split(' · ').map((l) => (
              <div key={l}>{l}</div>
            ))}
          </div>
          <div style={abs({...room, top: h * 0.68, ...text(21), fontWeight: 700, color: C.deep})}>{c.disclaimer}</div>
          <div style={abs({left: x, bottom: 56})}>
            <Link c={c} size={28} />
          </div>
        </>
      ) : (
        <>
          <div style={abs({...room, top: h * 0.3, ...bold(fit(c.hook[0], 84, 9), -2)})}>{c.hook[0]}</div>
          <div style={abs({...room, top: h * 0.47, ...serif(52), whiteSpace: 'normal', color: C.goldLight})}>{c.hook[1]}</div>
          <div style={abs({...room, bottom: 52, ...text(21)})}>{c.name}, {c.colourName}</div>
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
    return (
      <AbsoluteFill style={{background: C.goldLight, color: C.ink}}>
        <Tile src={c.hero} box={{left: 0, top: 0, width: 420, height: 460}} view={c.framing.print} />
        <Tile src={c.hero} box={{left: 0, top: 480, width: 420, height: 460}} view={c.framing.detail} />
        <Tile src={c.hero} box={{left: 660, top: 0, width: 420, height: 360}} view={c.framing.finish} />
        <Tile src={c.hero} box={{left: 660, top: 380, width: 420, height: 560}} view={c.framing.extra} />
        <div style={abs({left: 0, top: 0, width: w, height: 940, overflow: 'hidden'})}>
          <Figure src={c.cutout} x={149} y={84} scale={0.765} />
        </div>
        <div style={abs({...centred(w, 992), ...bold(fit(c.styleTitle, 88, 14), 6)})}>{c.styleTitle}</div>
        <div style={abs({left: 90, right: 90, top: 1116, textAlign: 'center', ...text(31)})}>
          {c.styleLines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
        <div style={abs(centred(w, 1242))}>
          <span style={{...serif(48), borderBottom: `2px solid ${C.ink}`}}>{c.cta}</span>
        </div>
      </AbsoluteFill>
    );
  }
  const scale = 0.74;
  const x = -30;
  const y = h - 1537 * scale;
  return (
    <AbsoluteFill style={{background: C.accent, color: C.ivory}}>
      <div style={abs({left: 64, top: 56, ...bold(fit(c.brand, 21, 24), 8)})}>{c.brand}</div>
      <div style={abs({left: 62, top: 108, ...serif(fit(c.express, 150, 16))})}>{c.express}</div>
      <Figure src={c.cutout} x={x} y={y} scale={scale} />
      {c.points.slice(0, c.callouts.length).map(([px, py], i) => {
        const labelY = 600 + i * 160;
        return (
          <React.Fragment key={c.callouts[i]}>
            <svg width={w} height={h} style={abs({left: 0, top: 0})}>
              <polyline points={`${x + px * scale},${y + py * scale} 730,${labelY + 18} 780,${labelY + 18}`} fill="none" stroke={C.ivory} strokeWidth={2} />
              <circle cx={x + px * scale} cy={y + py * scale} r={6} fill={C.ivory} />
            </svg>
            <div style={abs({left: 796, top: labelY - 12, width: 250, ...text(29), fontWeight: 700, lineHeight: 1.3})}>{c.callouts[i]}</div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
}

export default adapt({Hero, Offer, Split, Detail});
