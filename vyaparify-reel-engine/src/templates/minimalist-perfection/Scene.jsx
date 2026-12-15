import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useTimeline} from '../shared/flagship/system';
import {Design, Opening, Details, Identity, Purchase} from './parts';
import {content} from './content';

const ease=x=>1-Math.pow(1-Math.max(0,Math.min(1,x)),3);
const pages=[Opening,Details,Identity,Purchase];
const starts=[0,108,220,332];

// Each approved page keeps its original coordinates. Motion is applied to its
// independent children, not to a flattened PNG. All layers settle by frame 82.
function Layers({children,time}) {
  return <>{React.Children.map(children,(child,i)=>{
    if(!React.isValidElement(child))return child;
    const delay=Math.min(i*4,24), p=ease((time-delay)/40);
    const photo=typeof child.type!=='string'&&['Crop','Figure'].includes(child.type.name);
    const move=photo?38:24;
    const settle=photo?1+.025*(1-ease(time/78)):1;
    return <AbsoluteFill style={{opacity:p,transform:`translateY(${move*(1-p)}px) scale(${settle})`,transformOrigin:'50% 65%',clipPath:!photo&&p<1?`inset(${(1-p)*3}% 0 0 0)`:'none'}}>{child}</AbsoluteFill>;
  })}</>;
}
export default function MinimalistPerfection(props){
  const d=content(props),t=useTimeline();
  return <Design.Provider value={d}><AbsoluteFill style={{background:d.palette.ivory}}>{pages.map((Page,i)=>{
    const at=starts[i],next=starts[i+1];
    if(t<at||(next!==undefined&&t>=next+24))return null;
    const reveal=ease((t-at)/24);
    return <AbsoluteFill key={at} style={{clipPath:i?`inset(0 ${(1-reveal)*100}% 0 0)`:'none'}}><Page motion={children=><Layers time={t-at}>{children}</Layers>}/></AbsoluteFill>;
  })}</AbsoluteFill></Design.Provider>;
}
