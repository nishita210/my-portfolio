/* Surfer runner: the portfolio's surfer rides a wave along the bottom of the page.
   She follows the scroll and surfs the way she is going; when you stop she stays on the board, riding the swell in place.
   Artwork: assets/surfer/*.webp, cut from the character sheets (surfing). One script tag does everything. */
(()=>{
if(window.__surferRunner)return;window.__surferRunner={};
const NS='http://www.w3.org/2000/svg';
const el=(n,a,par)=>{const e=document.createElementNS(NS,n);if(a)for(const k in a)e.setAttribute(k,a[k]);if(par)par.appendChild(e);return e};
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,sstep=x=>{x=clamp(x);return x*x*(3-2*x)};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const BLUE='#2f7fbb';

/* ---------- the character sheets, cut into puppet parts (sheet px -> local px with F) ---------- */
const DIR='assets/surfer/';
const F=0.3;
const PARTS={"surf_wave":[43,235,1448,682,434,205],"surf_rider":[581,238,486,616,146,185],"surf_armR":[789,362,206,116,62,35],"surf_armL":[530,352,202,167,61,50],"surf_pony":[551,256,194,125,58,38],"surf_marks":[515,426,50,48,15,14],"surf_splashL":[513,597,87,52,26,16],"surf_splashR":[987,707,67,62,20,19]};       /* name: [x0,y0,w,h,pw,ph] in sheet px (w,h) and sprite px (pw,ph) */
const FOOT={"surf":[840,850]};         /* view: [x,y] the point the view is anchored on, in sheet px */
const PIV={"armL":[708,395],"armR":[806,400],"pony":[733,300],"marks":[548,470],"splashL":[522,606],"splashR":[1000,716]};           /* pivots in sheet px */
const BUB=[[442.5,601,14],[611,606.5,12],[645,631.5,9],[348,692.5,12],[267,714.5,15],[1071,735.5,10],[1100,780,14]];           /* spray bubbles: [x,y,r] in sheet px */
const FH=210;                /* figure height in local px (used to size the strip) */

function view(name,build){
 const g=el('g',{});const ox=FOOT[name][0],oy=FOOT[name][1];
 const L=(X,Y)=>[(X-ox)*F,(Y-oy)*F];
 const img=(part,par)=>{const p=PARTS[part],q=L(p[0],p[1]);
  const i=el('image',{x:q[0].toFixed(2),y:q[1].toFixed(2),width:p[4],height:p[5],preserveAspectRatio:'none'},par||g);
  i.setAttribute('href',DIR+part+'.webp');i.setAttributeNS('http://www.w3.org/1999/xlink','href',DIR+part+'.webp');return i};
 build(g,L,img);return g}

let surfWave,surfPony,surfArmL,surfArmR,surfMarks,surfSplL,surfSplR,surfBub=[];
const V={};
/* surfing: the swell and rider are one piece; arms, ponytail, spray move on their own */
V.surf=view('surf',(g,L,img)=>{
 surfWave=el('g',null,g);img('surf_wave',surfWave);
 surfSplL=el('g',null,g);img('surf_splashL',surfSplL);surfSplL.pivot=L(PIV.splashL[0],PIV.splashL[1]);
 surfSplR=el('g',null,g);img('surf_splashR',surfSplR);surfSplR.pivot=L(PIV.splashR[0],PIV.splashR[1]);
 BUB.forEach((b,i)=>{const q=L(b[0],b[1]);const c=el('circle',{cx:q[0].toFixed(2),cy:q[1].toFixed(2),r:(b[2]*F*.82).toFixed(2),fill:'none',stroke:BLUE,'stroke-width':1.7},g);c.q=q;surfBub.push(c)});
 surfPony=el('g',null,g);img('surf_pony',surfPony);surfPony.pivot=L(PIV.pony[0],PIV.pony[1]);
 img('surf_rider');
 surfArmL=el('g',null,g);img('surf_armL',surfArmL);surfArmL.pivot=L(PIV.armL[0],PIV.armL[1]);
 surfArmR=el('g',null,g);img('surf_armR',surfArmR);surfArmR.pivot=L(PIV.armR[0],PIV.armR[1]);
 surfMarks=el('g',null,g);img('surf_marks',surfMarks);surfMarks.pivot=L(PIV.marks[0],PIV.marks[1]);
});
const rotAbout=(g,deg,p)=>g.setAttribute('transform','rotate('+deg.toFixed(2)+' '+p[0].toFixed(2)+' '+p[1].toFixed(2)+')');

/* ---------- the strip ---------- */
let K=.44,H=130,Y0=104;
const css=`
.sr{position:fixed;left:0;right:0;bottom:0;z-index:25;pointer-events:none;overflow:hidden}
.sr svg{position:absolute;left:0;bottom:0;display:block;overflow:visible}
body{padding-bottom:64px}
@media print{.sr{display:none}}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const wrap=document.createElement('div');wrap.className='sr';wrap.setAttribute('aria-hidden','true');
document.body.appendChild(wrap);
const svg=el('svg',{});wrap.appendChild(svg);
const defs=el('defs',null,svg);
const g=el('linearGradient',{id:'srG',gradientUnits:'userSpaceOnUse',x1:0,y1:0,x2:0,y2:1},defs);
el('stop',{offset:0,'stop-color':'#b6dcf1'},g);el('stop',{offset:.5,'stop-color':'#6fb2dd'},g);el('stop',{offset:1,'stop-color':'#3f89c4'},g);
const f=el('filter',{id:'srRough',x:'-5%',y:'-30%',width:'110%',height:'160%','color-interpolation-filters':'sRGB'},defs);
el('feTurbulence',{type:'fractalNoise',baseFrequency:'0.03',numOctaves:2,seed:3,result:'n'},f);
el('feDisplacementMap',{in:'SourceGraphic',in2:'n',scale:2.2,xChannelSelector:'R',yChannelSelector:'G'},f);
const sea=el('g',{filter:'url(#srRough)'},svg);
const seaP=el('path',{fill:'url(#srG)'},sea);
const foam2=el('polyline',{fill:'none',stroke:'#fff','stroke-width':2,'stroke-linecap':'round','stroke-dasharray':'34 26 90 40',opacity:.5},sea);
const foam1=el('polyline',{fill:'none',stroke:'#fff','stroke-width':2,'stroke-linecap':'round','stroke-dasharray':'60 34 22 52',opacity:.7},sea);
const lg=el('linearGradient',{id:'srLine',gradientUnits:'userSpaceOnUse',x1:0,y1:0,x2:240,y2:0},defs);
const lgS=[0,.13,.8,1].map(o=>el('stop',{offset:o,'stop-color':BLUE,'stop-opacity':1},lg));
const line=el('polyline',{fill:'none',stroke:'url(#srLine)','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round'},sea);
/* the figure */
const fig=el('g',null,svg);const flip=el('g',null,fig);
flip.appendChild(V.surf);

let W=innerWidth;
function size(){W=innerWidth;K=W<640?.36:.44;H=Math.ceil(FH*K+38);Y0=H-26;
 wrap.style.height=H+'px';svg.setAttribute('width',W);svg.setAttribute('height',H);svg.setAttribute('viewBox','0 0 '+W+' '+H);
 g.setAttribute('y1',Y0-8);g.setAttribute('y2',H)}
size();addEventListener('resize',size);

const t0=performance.now();
let speed=0,lastY=scrollY,last=t0,sx=null,wph=0,R=0,mv=0;
let faceDir=1,lean=0,surfA=1;

function waveY(x,p,amp){return Y0+amp*(Math.sin(x/112+p)+.42*Math.sin(x/47-p*1.6)+.18*Math.sin(x/23+p*2.3))}


function frame(now){
 const dt=Math.min(.05,(now-last)/1000)||.016;last=now;
 const tm=reduce?0:(now-t0)/1000;
 const dy=Math.abs(scrollY-lastY);lastY=scrollY;
 const inst=reduce?0:clamp(dy/(dt*1400+1e-6));
 speed=lerp(speed,inst,Math.min(1,dt*(inst>speed?9:2.6)));
 if(!reduce)wph+=dt*(.9+3.2*speed);
 const amp=2.6+speed*3;
 /* where she is: her place on the strip follows how far down the page you are */
 const doc=document.documentElement,max=Math.max(1,doc.scrollHeight-innerHeight);
 const p=clamp(scrollY/max),pad=Math.max(46,FH*K*.4);
 const tx=lerp(pad,W-pad,p);
 const px=sx==null?tx:sx;
 sx=sx==null?tx:lerp(sx,tx,reduce?1:Math.min(1,dt*6));
 const vx=(sx-px)/dt;                      /* px per second on screen */
 const moving=Math.abs(vx)>6;
 if(moving)faceDir=vx>0?1:-1;
 mv=lerp(mv,moving?1:0,reduce?(moving?1:0):Math.min(1,dt*4));   /* 1 while she is travelling, 0 once she settles */
 /* the sea */
 const pts=[];for(let x=-14;x<=W+14;x+=11)pts.push([x,waveY(x,wph,amp)]);
 const s=pts.map(q=>q[0]+','+q[1].toFixed(1)).join(' ');
 line.setAttribute('points',s);
 foam1.setAttribute('points',pts.map(q=>q[0]+','+(q[1]+9).toFixed(1)).join(' '));
 foam2.setAttribute('points',pts.map(q=>(q[0]+30)+','+(q[1]+18).toFixed(1)).join(' '));
 foam1.setAttribute('stroke-dashoffset',(-tm*30).toFixed(1));foam2.setAttribute('stroke-dashoffset',(tm*22).toFixed(1));
 seaP.setAttribute('d','M'+s.split(' ')[0]+pts.slice(1).map(q=>'L'+q[0]+' '+q[1].toFixed(1)).join('')+'L'+(W+14)+' '+H+'L-14 '+H+'Z');
 /* her feet stay on the swell */
 const sl=(waveY(sx+22,wph,amp)-waveY(sx-22,wph,amp))/44;
 const tilt=clamp(Math.atan(sl)*57.3*.9,-9,9);
 const feetY=waveY(sx,wph,amp)+4;
 R=lerp(R,tilt,reduce?1:Math.min(1,dt*8));
 /* the sea line steps aside under the swell, so the painted wave and the sea read as one water */
 surfA=1;
 lg.setAttribute('x1',(sx-130).toFixed(1));lg.setAttribute('x2',(sx+110).toFixed(1));
 lgS[1].setAttribute('stop-opacity',(1-surfA).toFixed(2));lgS[2].setAttribute('stop-opacity',(1-surfA).toFixed(2));
 let bob=0,sy=1;
{
  const sp=clamp(Math.abs(vx)/260),k0=.3+.7*mv;      /* k0: she rides calmly in place, livelier while travelling */
  lean=lerp(lean,2+sp*4,Math.min(1,dt*5));
  bob=Math.sin(tm*3.4)*1.6*(.45+.55*mv);sy=1+.025*k0*Math.sin(tm*2.6+.8);
  /* arms balance against each other, the ponytail streams back, spray lifts off the crest */
  rotAbout(surfArmL,7*k0*Math.sin(tm*3.1)+sp*5,surfArmL.pivot);
  rotAbout(surfArmR,-7*k0*Math.sin(tm*3.1+.6)-sp*4,surfArmR.pivot);
  rotAbout(surfPony,clamp(3+sp*7+Math.sin(tm*6.3)*3.5*k0,-9,9),surfPony.pivot);
  surfMarks.setAttribute('opacity',(.35+.65*Math.max(0,Math.sin(tm*5.2))).toFixed(2));
  surfBub.forEach((c,i)=>{const k=((tm*.55+i*.37)%1);c.setAttribute('transform','translate('+((i%2?1:-1)*k*3).toFixed(2)+' '+(-k*11).toFixed(2)+')');c.setAttribute('opacity',(Math.sin(k*Math.PI)).toFixed(2))});
  [[surfSplL,0],[surfSplR,1.7]].forEach(([e,ph0])=>{const k=.82+.22*Math.sin(tm*4.4+ph0);e.setAttribute('transform','translate('+e.pivot[0].toFixed(2)+' '+e.pivot[1].toFixed(2)+') scale('+k.toFixed(3)+') translate('+(-e.pivot[0]).toFixed(2)+' '+(-e.pivot[1]).toFixed(2)+')');e.setAttribute('opacity',(.55+.45*Math.sin(tm*4.4+ph0+1)).toFixed(2))});
 }
 fig.setAttribute('transform','translate('+sx.toFixed(1)+' '+feetY.toFixed(1)+') rotate('+R.toFixed(2)+') scale('+K+') translate(0 '+bob.toFixed(2)+')');
 flip.setAttribute('transform','scale('+faceDir+' '+sy.toFixed(3)+') rotate('+lean.toFixed(2)+')');
 if(!reduce)requestAnimationFrame(frame);
}
Object.assign(window.__surferRunner,{frame,force(o){if('face' in o)faceDir=o.face}});
if(reduce){frame(performance.now());addEventListener('scroll',()=>frame(performance.now()),{passive:true})}
else requestAnimationFrame(frame);
})();
