import React from 'react';
import {AbsoluteFill} from 'remotion';
import {loadFonts, SANS} from '../../templates/shared/flagship/fonts';
import {content} from '../../templates/crafted-perfection/Scene';
import {Region, Standing, abs, fit} from '../shared';

loadFonts();

// Design configuration for Crafted to Perfection: photography first, restrained
// tracked capitals, asymmetric splits, an underlined CTA, no ornament.
const THEME = {paper: '#E9E6E2', night: '#170B0F', ink: '#141112', light: '#F1ECE8', font: SANS};

// Regions of the pilot photograph, in 1023 x 1537 coordinates.
const VIEW = {
  look: {x: 100, y: 55, w: 750, h: 1260},
  upper: {x: 160, y: 60, w: 650, h: 900},
  collar: {x: 318, y: 380, w: 270, h: 430},
  print: {x: 185, y: 545, w: 340, h: 430},
  hem: {x: 355, y: 790, w: 290, h: 470},
};

const caps = (size, spacing = 5, weight = 500) => ({fontFamily: THEME.font, fontSize: size, fontWeight: weight, letterSpacing: spacing, textTransform: 'uppercase', lineHeight: 1.3});
const text = (size) => ({fontFamily: THEME.font, fontSize: size, lineHeight: 1.45});
const box = (left, top, width, height) => ({left, top, width, height});

function Cta({label, size = 26, colour = THEME.ink, style}) {
  return <div style={abs({...caps(fit(label, size, 16), 5), color: colour, borderBottom: `3px solid ${colour}`, paddingBottom: 12, whiteSpace: 'nowrap', ...style})}>{label}</div>;
}

const page = (background, colour, children) => <AbsoluteFill style={{background, color: colour}}>{children}</AbsoluteFill>;

// Carousel 1: the full look beside its detail.
function Cover(c) {
  return page(THEME.paper, THEME.ink, (
    <>
      <Standing src={c.cutout} box={box(-60, 600, 640, 750)} />
      <Region src={c.hero} box={box(560, 0, 520, 1350)} region={VIEW.collar} />
      <div style={abs({left: 64, top: 110, ...caps(58)})}>{c.details.map((l, i) => <div key={i}>{l}</div>)}</div>
      <div style={abs({left: 66, top: 372, width: 70, height: 3, background: THEME.ink})} />
      <div style={abs({left: 66, top: 400, ...caps(18, 4)})}>{c.brand}</div>
    </>
  ));
}

// Carousel 2: the print.
function Print(c) {
  return page(THEME.paper, THEME.ink, (
    <>
      <Region src={c.hero} box={box(0, 0, 960, 990)} region={VIEW.print} />
      <div style={abs({left: 1040, top: 90, transform: 'rotate(90deg)', transformOrigin: 'left top', whiteSpace: 'nowrap', ...caps(20, 9)})}>{c.brand}</div>
      <div style={abs({left: 72, top: 1055, ...caps(fit(c.printTitle, 64, 11), 7)})}>{c.printTitle}</div>
      <div style={abs({left: 74, top: 1155, width: 540, ...text(30)})}>{c.printLine}</div>
      <div style={abs({...box(736, 794, 274, 454), background: THEME.paper})} />
      <Region src={c.hero} box={box(748, 806, 250, 430)} region={VIEW.look} />
    </>
  ));
}

// Carousel 3: the finishing.
function Finishing(c) {
  return page(THEME.night, THEME.light, (
    <>
      <Region src={c.hero} box={box(430, 0, 650, 1350)} region={VIEW.hem} />
      <div style={abs({left: 64, top: 120, ...caps(48)})}>{c.finishTitle.map((l, i) => <div key={i}>{l}</div>)}</div>
      <div style={abs({...box(56, 396, 448, 448), background: THEME.night})} />
      <Region src={c.hero} box={box(70, 410, 420, 420)} region={{x: 320, y: 420, w: 200, h: 200}} />
      <div style={abs({left: 70, top: 900, width: 310, ...text(29)})}>{c.finishLine}</div>
      <div style={abs({left: 70, top: 1220, opacity: 0.7, ...caps(18, 4)})}>{c.brand}</div>
    </>
  ));
}

// Carousel 4: the complete piece and how to buy it.
function Complete(c) {
  return page(THEME.paper, THEME.ink, (
    <>
      <Region src={c.hero} box={box(232, 0, 800, 970)} region={{x: 0, y: 55, w: 1023, h: 1230}} />
      <div style={abs({left: 96, top: 90, transform: 'rotate(90deg)', transformOrigin: 'left top', whiteSpace: 'nowrap', ...caps(20, 9)})}>{c.brand}</div>
      <div style={abs({left: 72, top: 1012, ...caps(fit(c.completeTitle, 44, 22), 4)})}>{c.completeTitle}</div>
      <div style={abs({...box(72, 1084, 936, 1.5), background: THEME.ink})} />
      <div style={abs({left: 72, top: 1104, ...text(fit(c.name, 28, 40))})}>{c.name}</div>
      <div style={abs({left: 72, top: 1148, ...text(54), fontWeight: 500})}>{c.price}</div>
      <div style={abs({left: 72, top: 1236, ...text(23)})}>{c.terms}</div>
      <Cta label={c.cta} style={{right: 72, top: 1150}} />
    </>
  ));
}

// Instagram post: a contact sheet of the piece, the look large and two details.
function InstagramPost(c) {
  return page(THEME.paper, THEME.ink, (
    <>
      <Region src={c.hero} box={box(40, 40, 650, 1080)} region={VIEW.look} />
      <Region src={c.hero} box={box(708, 40, 332, 531)} region={VIEW.collar} />
      <Region src={c.hero} box={box(708, 589, 332, 531)} region={VIEW.print} />
      <div style={abs({left: 40, top: 1160, ...caps(fit(c.details.join(' '), 40, 28), 5)})}>{c.details.join(' ')}</div>
      <div style={abs({...box(40, 1232, 1000, 1.5), background: THEME.ink})} />
      <div style={abs({left: 40, top: 1256, ...caps(22, 6)})}>{c.brand}</div>
      <div style={abs({right: 40, top: 1256, ...caps(22, 6)})}>{c.name.length > 34 ? c.price : c.name}</div>
    </>
  ));
}

// Story: original setting, safe top and bottom, two detail chips and the offer.
function Story(c) {
  return page(THEME.paper, THEME.ink, (
    <>
      <div style={abs({left: 0, right: 0, top: 236, textAlign: 'center', ...caps(fit(c.details.join(' '), 46, 27), 5)})}>{c.details.join(' ')}</div>
      <div style={abs({left: 0, right: 0, top: 310, textAlign: 'center', ...caps(20, 6)})}>{c.brand}</div>
      <Region src={c.hero} box={box(60, 376, 700, 960)} region={VIEW.look} />
      <Region src={c.hero} box={box(778, 376, 242, 471)} region={VIEW.collar} />
      <Region src={c.hero} box={box(778, 865, 242, 471)} region={VIEW.print} />
      <div style={abs({left: 60, top: 1368, ...text(fit(c.name, 30, 40))})}>{c.name}</div>
      <div style={abs({left: 60, top: 1414, ...text(62), fontWeight: 500})}>{c.price}</div>
      <div style={abs({left: 60, top: 1514, ...text(24)})}>{c.terms}</div>
      <Cta label={c.cta} size={28} style={{right: 60, top: 1418}} />
    </>
  ));
}

// Facebook post: the offer, on the dark ground.
function FacebookPost(c) {
  return page(THEME.night, THEME.light, (
    <>
      <Region src={c.hero} box={box(470, 0, 610, 1350)} region={{x: 165, y: 60, w: 620, h: 1370}} />
      <div style={abs({left: 56, top: 90, ...caps(20, 6)})}>{c.brand}</div>
      <div style={abs({left: 56, top: 190, width: 380, ...caps(46, 4)})}>{c.completeTitle}</div>
      <Region src={c.hero} box={box(56, 450, 358, 400)} region={VIEW.collar} />
      <div style={abs({left: 56, top: 905, width: 370, ...text(30)})}>{c.name}</div>
      <div style={abs({left: 56, top: 1010, ...text(62), fontWeight: 500})}>{c.price}</div>
      <div style={abs({left: 56, top: 1105, width: 370, ...text(22)})}>{c.terms}</div>
      <Cta label={c.cta} colour={THEME.light} style={{left: 56, top: 1220}} />
    </>
  ));
}

// Pinterest: tall, saveable; headline first, then look and details.
function Pin(c) {
  return page(THEME.paper, THEME.ink, (
    <>
      <div style={abs({left: 48, top: 58, ...caps(fit(c.details.join(' '), 44, 26), 4)})}>{c.details.join(' ')}</div>
      <div style={abs({left: 48, top: 126, ...caps(18, 6)})}>{c.brand}</div>
      <Region src={c.hero} box={box(48, 176, 560, 1100)} region={VIEW.look} />
      <Region src={c.hero} box={box(624, 176, 328, 360)} region={VIEW.collar} />
      <Region src={c.hero} box={box(624, 546, 328, 360)} region={VIEW.print} />
      <Region src={c.hero} box={box(624, 916, 328, 360)} region={VIEW.hem} />
      <div style={abs({left: 48, top: 1308, ...text(fit(c.name, 28, 40))})}>{c.name}</div>
      <div style={abs({left: 48, top: 1348, ...text(52), fontWeight: 500})}>{c.price}</div>
      <div style={abs({left: 48, top: 1432, ...text(20)})}>{c.terms}</div>
      <Cta label={c.cta} size={24} style={{right: 48, top: 1352}} />
    </>
  ));
}

// WhatsApp: compact and legible in a chat thread.
function WhatsApp(c) {
  return page(THEME.paper, THEME.ink, (
    <>
      <Region src={c.hero} box={box(0, 0, 580, 1080)} region={{x: 150, y: 60, w: 680, h: 1270}} />
      <div style={abs({left: 624, top: 76, width: 420, ...caps(22, 5)})}>{c.brand}</div>
      <Region src={c.hero} box={box(624, 140, 412, 330)} region={{x: 310, y: 400, w: 300, h: 240}} />
      <div style={abs({left: 624, top: 510, width: 412, ...text(38), lineHeight: 1.25})}>{c.name}</div>
      <div style={abs({left: 624, top: 640, ...text(fit(c.price, 64, 11)), fontWeight: 500, whiteSpace: 'nowrap'})}>{c.price}</div>
      <div style={abs({left: 624, top: 764, width: 412, ...text(30)})}>{c.terms.split(' · ').map((l) => <div key={l} style={{marginBottom: 6}}>{l}</div>)}</div>
      <Cta label={c.cta} size={30} style={{left: 624, top: 956}} />
    </>
  ));
}

// Blog cover: landscape triptych.
function BlogCover(c) {
  return page(THEME.paper, THEME.ink, (
    <>
      <div style={abs({left: 56, top: 62, ...caps(17, 5)})}>{c.brand}</div>
      <div style={abs({left: 56, top: 190, ...caps(46, 4)})}>{c.details.map((l, i) => <div key={i}>{l}</div>)}</div>
      <div style={abs({...box(58, 408, 60, 3), background: THEME.ink})} />
      <div style={abs({left: 56, top: 440, width: 360, ...text(22)})}>{c.name}</div>
      <Region src={c.hero} box={box(470, 0, 340, 630)} region={VIEW.collar} />
      <Region src={c.hero} box={box(822, 0, 378, 630)} region={VIEW.upper} />
    </>
  ));
}

const SINGLE = {
  'instagram-post': InstagramPost,
  'instagram-story': Story,
  'facebook-post': FacebookPost,
  'pinterest-pin': Pin,
  'whatsapp-creative': WhatsApp,
  'blog-cover': BlogCover,
};
const CAROUSEL = [Cover, Print, Finishing, Complete];

export default function CraftedFormats({format, slide, ...props}) {
  const c = content(props);
  const Layout = format === 'instagram-carousel' ? CAROUSEL[slide] : SINGLE[format];
  return Layout ? Layout(c) : null;
}
