import React from 'react';
import {AbsoluteFill, Img, Still, registerRoot, staticFile} from 'remotion';
const ids=['m1-opening','m2-details','m3-identity','m4-purchase'];
function Board(){return <AbsoluteFill style={{background:'#555'}}><div style={{position:'absolute',width:2224,height:494,overflow:'hidden'}}><Img src={staticFile('comparison.png')} style={{width:2224}} /></div>{ids.map((id,i)=><Img key={id} src={staticFile('keyframes/'+id+'.png')} style={{position:'absolute',left:8+i*556,top:526,width:540,height:960}} />)}</AbsoluteFill>}
registerRoot(()=> <Still id="F09-review-board" component={Board} width={2224} height={1494}/>);
