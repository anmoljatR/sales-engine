import React from 'react';
import { AbsoluteFill, Sequence, useVideoConfig } from 'remotion';
import { CinematicPhoto, AnimatedTypography, ImageReveal, SplitComposition, DetailCloseup, ColourTransition, ProductInformationCard, PriceReveal, PurchaseCTA, Stage, palette } from './Phase3Motion';
function Timeline({
  parts
}) {
  const {
    durationInFrames
  } = useVideoConfig();
  let start = 0;
  return <AbsoluteFill>{parts.map((part, i) => {
      const frames = i === parts.length - 1 ? durationInFrames - start : Math.floor(durationInFrames * part.weight);
      const from = start;
      start += frames;
      return <Sequence key={i} from={from} durationInFrames={frames}>{part.content}</Sequence>;
    })}</AbsoluteFill>;
}
const photo = (p, index = 0) => p.media.images[index]?.url || p.media.images[0]?.url;
function End({
  p,
  title = 'Make it yours'
}) {
  return <Stage brand={p.brand} eyebrow={title}><div style={{
      height: 490
    }}><CinematicPhoto src={photo(p)} zoom={1} /></div><AnimatedTypography size={44} serif>{p.product.name}</AnimatedTypography>{p.copy.subheadline && <AnimatedTypography size={30}>{p.copy.subheadline}</AnimatedTypography>}<PriceReveal product={p.product} /><PurchaseCTA label={p.copy.cta || 'Shop now'} /></Stage>;
}
export function Craftsmanship(p) {
  const f = p.product.features || [];
  return <Timeline parts={[{
    weight: .25,
    content: <Stage brand={p.brand} eyebrow="The details make the difference"><AnimatedTypography serif size={76}>{p.copy.headline || p.product.name}</AnimatedTypography><div style={{
        height: 700
      }}><ImageReveal><CinematicPhoto src={photo(p)} /></ImageReveal></div></Stage>
  }, {
    weight: .30,
    content: <Stage brand={p.brand} eyebrow="A closer look"><DetailCloseup src={photo(p)} /><ProductInformationCard label="PRINT & FINISH" text={f[0]} /><AnimatedTypography size={34} serif>{f[1]}</AnimatedTypography></Stage>
  }, {
    weight: .20,
    content: <Stage brand={p.brand} eyebrow="Product notes"><SplitComposition photo={<CinematicPhoto src={photo(p)} zoom={1} />}>{f.slice(0, 2).map((v, i) => <ProductInformationCard key={i} index={'0' + (i + 1)} text={v} />)}</SplitComposition></Stage>
  }, {
    weight: .25,
    content: <End p={p} title="Explore the craftsmanship" />
  }]} />;
}
export function Collection(p) {
  const items = [{
    productId: p.product.productId,
    name: p.product.name,
    imageUrl: photo(p),
    priceLabel: p.product.priceLabel
  }, ...(p.collection || [])];
  return <Timeline parts={[{
    weight: .25,
    content: <Stage brand={p.brand} eyebrow="The collection"><AnimatedTypography serif size={78}>{p.copy.headline || 'Find your favourite'}</AnimatedTypography><ColourTransition><div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          height: 650,
          gap: 20
        }}>{items.slice(0, 2).map(item => <ImageReveal key={item.productId}><CinematicPhoto src={item.imageUrl} /></ImageReveal>)}</div></ColourTransition></Stage>
  }, ...items.slice(0, 2).map(item => ({
    weight: .25,
    content: <Stage brand={p.brand} eyebrow={'Collection · ' + item.productId}><div style={{
        height: 650
      }}><ImageReveal direction="top"><CinematicPhoto src={item.imageUrl} /></ImageReveal></div><AnimatedTypography size={44} serif>{item.name}</AnimatedTypography><PriceReveal product={item} /></Stage>
  })), {
    weight: .25,
    content: <End p={p} title="Explore the collection" />
  }]} />;
}
export function Lifestyle(p) {
  const look = p.media.images.find(i => i.role === 'look')?.url || photo(p);
  return <Timeline parts={[{
    weight: .30,
    content: <Stage brand={p.brand} eyebrow="The style edit"><AnimatedTypography serif size={76}>{p.copy.headline || "Wear it your way."}</AnimatedTypography><div style={{
        height: 760,
        border: '12px solid white',
        boxShadow: '0 10px 35px #24201918'
      }}><ImageReveal direction="top"><CinematicPhoto src={look} /></ImageReveal></div></Stage>
  }, {
    weight: .40,
    content: <Stage brand={p.brand} eyebrow="Shop the look"><SplitComposition photo={<CinematicPhoto src={look} zoom={1.02} />} ratio="56% 44%"><AnimatedTypography serif size={54}>Style notes</AnimatedTypography><AnimatedTypography size={38}>{p.product.facts?.styling}</AnimatedTypography></SplitComposition><AnimatedTypography size={36}>{p.product.name}</AnimatedTypography></Stage>
  }, {
    weight: .30,
    content: <End p={p} title="Your next look" />
  }]} />;
}
export function Reasons(p) {
  return <Timeline parts={[{
    weight: .16,
    content: <Stage brand={p.brand} eyebrow="Why choose this piece?"><AnimatedTypography size={160}>03</AnimatedTypography><AnimatedTypography serif size={68}>{p.copy.headline || "Reasons to make it yours."}</AnimatedTypography><div style={{
        height: 560
      }}><CinematicPhoto src={photo(p)} zoom={1} /></div></Stage>
  }, ...(p.product.features || []).slice(0, 3).map((feature, i) => ({
    weight: .20,
    content: <Stage brand={p.brand} eyebrow={'Reason 0' + (i + 1)}><div style={{
        height: 570
      }}><ImageReveal direction={i % 2 ? 'top' : 'left'}><CinematicPhoto src={photo(p)} zoom={1.025} /></ImageReveal></div><ProductInformationCard index={'0' + (i + 1)} label="PRODUCT FACT" text={feature} /></Stage>
  })), {
    weight: .24,
    content: <End p={p} title="Choose your size" />
  }]} />;
}
export function DirectSales(p) {
  return <Timeline parts={[{
    weight: .30,
    content: <Stage brand={p.brand} eyebrow="Discover your next favourite"><PriceReveal product={p.product} /><div style={{
        height: 680
      }}><ImageReveal><CinematicPhoto src={photo(p)} zoom={1} /></ImageReveal></div><AnimatedTypography size={42}>{p.copy.headline || p.product.name}</AnimatedTypography></Stage>
  }, {
    weight: .35,
    content: <Stage brand={p.brand} eyebrow="The product, at a glance"><SplitComposition photo={<CinematicPhoto src={photo(p)} zoom={1} />}><AnimatedTypography size={40} serif>{p.product.name}</AnimatedTypography>{(p.product.features || []).slice(0, 2).map((text, i) => <AnimatedTypography key={i} size={32} delay={i * 8}>— {text}</AnimatedTypography>)}</SplitComposition></Stage>
  }, {
    weight: .35,
    content: <Stage brand={p.brand} eyebrow="Order directly from the merchant"><div style={{
        height: 430
      }}><CinematicPhoto src={photo(p)} zoom={1} /></div><AnimatedTypography size={44} serif>{p.product.name}</AnimatedTypography><PriceReveal product={p.product} /><AnimatedTypography size={30}>{p.product.facts?.dispatch || ''}</AnimatedTypography><PurchaseCTA label={p.copy.cta || 'Shop now'} /></Stage>
  }]} />;
}
