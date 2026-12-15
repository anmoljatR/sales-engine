import React, {createContext, useContext} from 'react';
import defaults from './campaign.json';
import {AbsoluteFill, Img, Still, continueRender, delayRender, registerRoot, staticFile} from 'remotion';
import w300 from '@fontsource/inter/files/inter-latin-300-normal.woff2';
import w500 from '@fontsource/inter/files/inter-latin-500-normal.woff2';
import w800 from '@fontsource/inter/files/inter-latin-800-normal.woff2';
import e300 from '@fontsource/inter/files/inter-latin-ext-300-normal.woff2';
import e500 from '@fontsource/inter/files/inter-latin-ext-500-normal.woff2';
import e800 from '@fontsource/inter/files/inter-latin-ext-800-normal.woff2';

// F09 static approval compositions. Campaign data is supplied through Remotion inputProps.
// Swiss grid, 72 px margin, two weights in contrast, one accent taken from the product.

if (typeof document !== 'undefined') {
  const handle = delayRender('minimalist fonts');
  Promise.all(
    [['MinSans', w300, '300'], ['MinSans', w500, '500'], ['MinSans', w800, '800'], ['MinExt', e300, '300'], ['MinExt', e500, '500'], ['MinExt', e800, '800']].map(([family, url, weight]) =>
      new FontFace(family, `url(${url})`, {weight}).load().then((f) => document.fonts.add(f)),
    ),
  ).then(() => continueRender(handle));
}

// Everything a merchant changes.
const Design = createContext(defaults);
const useDesign = () => {const DATA = useContext(Design); return {DATA, C: DATA.palette};};
const asset = (src) => /^(https?:|data:)/.test(src) ? src : staticFile(src);
const fit = (text, size, max) => Math.min(size, max / Math.max(1, text.length * .57));

const M = 72;

const abs = (style) => ({position: 'absolute', ...style});
const type = (size, weight = 500, spacing = 0) => ({fontFamily: 'MinSans, MinExt, sans-serif', fontSize: size, fontWeight: weight, letterSpacing: spacing, lineHeight: 1.12, whiteSpace: 'nowrap'});
const label = (size = 22) => ({...type(size, 500, 4), textTransform: 'uppercase'});

function Crop({box, crop}) {
  const {DATA} = useDesign();
  const {sx=0,sy=0,scale=1} = DATA.crops?.[crop] || {};
  const SRC_W = DATA.imageWidth, SRC_H = DATA.imageHeight;
  return (
    <div style={abs({...box, overflow: 'hidden'})}>
      <Img src={asset(DATA.hero)} style={abs({left: -sx * scale, top: -sy * scale, width: SRC_W * scale, height: SRC_H * scale, maxWidth: 'none'})} />
    </div>
  );
}
function Figure({x,y,scale}) {
  const {DATA} = useDesign();
  const width = DATA.imageWidth * scale, height = DATA.imageHeight * scale;
  return <Img src={asset(DATA.cutout || DATA.hero)} style={abs({left:x, top:y, width, height, objectFit:'contain', objectPosition:DATA.figurePosition, maxWidth:'none'})} />;
}

// The running head every frame shares: brand, rule, accent square.
function Head({colour, right}) {
  const {DATA,C} = useDesign();
  colour ||= C.charcoal;
  return (
    <>
      <div style={abs({left: M, top: 180, ...label(Math.min(22, 470 / (DATA.brand.length * .8))), color: colour})}>{DATA.brand}</div>
      <div style={abs({right: M, top: 180, ...label(), color: colour})}>{right}</div>
      <div style={abs({left: M, width: 1080 - 2 * M, top: 226, height: 1.5, background: colour})} />
    </>
  );
}

function Opening() {
  const {DATA,C} = useDesign();
  const SRC_W = DATA.imageWidth, SRC_H = DATA.imageHeight;
  return (
    <AbsoluteFill style={{background: C.ivory, color: C.charcoal}}>
      <div style={abs({left: 396, top: 690, width: 1080 - 396, height: 1230, background: C.sand})} />
      <Head right={DATA.colourName} />
      <div style={abs({left: M - 8, top: 278, ...type(fit(DATA.opening[0],166,936), 800, -8)})}>{DATA.opening[0]}</div>
      <div style={abs({left: M - 6, top: 454, ...type(fit(DATA.opening[1],166,936), 300, -8)})}>{DATA.opening[1]}</div>
      <Figure x={186} y={1920 - SRC_H * 0.9} scale={0.9} />
      <div style={abs({left: M, top: 700, width: 26, height: 26, background: DATA.accent})} />
    </AbsoluteFill>
  );
}

function Details() {
  const {DATA,C} = useDesign();
  const SRC_W = DATA.imageWidth, SRC_H = DATA.imageHeight;
  return (
    <AbsoluteFill style={{background: C.ivory, color: C.charcoal}}>
      <div style={abs({left: 0, top: 0, width: 540, height: 720, background: C.sage})} />
      <Crop box={{left: 540, top: 0, width: 540, height: 720}} crop="collar" />
      <Crop box={{left: 0, top: 720, width: 540, height: 800}} crop="print" />
      <Crop box={{left: 0, top: 1520, width: 1080, height: 400}} crop="hem" />
      <div style={abs({left: M, top: 180, ...label(20)})}>{DATA.brand}</div>
      <div style={abs({left: M, top: 420, ...type(68, 800, -3)})}>{DATA.details.title[0]}</div>
      <div style={abs({left: M, top: 500, ...type(68, 300, -3)})}>{DATA.details.title[1]}</div>
      <div style={abs({left: M, top: 624, width: 26, height: 26, background: DATA.accent})} />
      {DATA.details.points.map((point, i) => (
        <div key={point} style={abs({left: 594, top: 790 + i * 232, width: 420})}>
          <div style={{height: 1.5, background: C.charcoal}} />
          <div style={{...label(20), marginTop: 20}}>{String(i + 1).padStart(2, '0')}</div>
          <div style={{...type(40, 500, -1), whiteSpace: 'normal', marginTop: 16, lineHeight: 1.22}}>{point}</div>
        </div>
      ))}
    </AbsoluteFill>
  );
}

function Identity() {
  const {DATA,C} = useDesign();
  const SRC_W = DATA.imageWidth, SRC_H = DATA.imageHeight;
  return (
    <AbsoluteFill style={{background: C.sage, color: C.charcoal}}>
      <Head right={DATA.category} />
      <div style={abs({left: M - 4, top: 262, width: 1080 - 2 * M + 8, display: 'flex', justifyContent: 'space-between', ...type(fit(DATA.identity.word,190,1000), 800), textTransform: 'uppercase', color: C.ivory})}>
        {DATA.identity.word.split('').map((letter, i) => (
          <span key={i}>{letter}</span>
        ))}
      </div>
      <div style={abs({left: M, top: 486, ...type(104, 300, -4)})}>{DATA.identity.tail}</div>
      <Figure x={232} y={1920 - SRC_H * 0.88} scale={0.88} />
      {DATA.identity.points.map(([name, value], i) => (
        <div key={name} style={abs({left: M, top: 1020 + i * 150, width: 250})}>
          <div style={{height: 1.5, background: C.charcoal}} />
          <div style={{...label(18), marginTop: 18}}>{name}</div>
          <div style={{...type(34, 500, -1), marginTop: 8}}>{value}</div>
        </div>
      ))}
    </AbsoluteFill>
  );
}

function Purchase() {
  const {DATA,C} = useDesign();
  const SRC_W = DATA.imageWidth, SRC_H = DATA.imageHeight;
  return (
    <AbsoluteFill style={{background: C.stone, color: C.charcoal}}>
      <Head right={DATA.colourName} />
      <div style={abs({left: M - 4, top: 262, ...type(fit(DATA.name[0],96,936), 800, -5)})}>{DATA.name[0]}</div>
      <div style={abs({left: M - 4, top: 362, ...type(fit(DATA.name[1],96,936), 300, -5)})}>{DATA.name[1]}</div>
      <div style={abs({left: M, top: 512, ...type(84, 800, -4)})}>{DATA.price}</div>
      <div style={abs({right: M, top: 514, height: 92, padding: '0 40px', display: 'flex', alignItems: 'center', gap: 22, background: C.charcoal, color: C.ivory, ...type(fit(DATA.cta,30,270), 500)})}>
        {DATA.cta}
        <span style={{color: DATA.accent, fontSize: 40}}>→</span>
      </div>
      <div style={abs({left: M, top: 640, ...type(25, 500)})}>{DATA.terms.join('  ·  ')}</div>
      <Crop box={{left: M, top: 714, width: 936, height: 1206}} crop="purchase" />
    </AbsoluteFill>
  );
}

const FRAMES = {'m1-opening': Opening, 'm2-details': Details, 'm3-identity': Identity, 'm4-purchase': Purchase};

registerRoot(() => (
  <>
    {Object.entries(FRAMES).map(([id, component]) => (
      <Still key={id} id={id} component={(props) => <Design.Provider value={{...defaults, ...props, palette:{...defaults.palette,...props.palette}}}>{React.createElement(component)}</Design.Provider>} width={1080} height={1920} />
    ))}
  </>
));
