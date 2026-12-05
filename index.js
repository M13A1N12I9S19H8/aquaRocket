const $=id=>document.getElementById(id),R=287.05,G0=9.80665,PW=1000;
const FLD=[
['Bottle and nozzle',[['vol','Bottle volume','L',2.5,.01],['dia','Outer diameter','mm',108,1],['len','Bottle length','mm',335,1],['bm','Bottle mass','g',62,1],['nz','Nozzle inner diameter','mm',21.5,.1],['cd','Discharge coeff. Cd','',0.85,.01]]],
['Fill',[['wv','Water volume','L',0.9,.01],['pg','Gauge pressure','bar',6,.1],['tg','Air / ground temp','°C',22,1],['alt','Launch altitude ASL','m',1400,10],['gam','Adiabatic index γ','',1.4,.01]]],
['Nose cone',[['nl','Length','mm',160,1],['nm','Mass','g',35,1]]],
['Fins',[['fn','Count','',3,1],['fr','Root chord','mm',130,1],['ft','Tip chord','mm',60,1],['fs','Span','mm',90,1],['fw','Sweep','mm',60,1],['fo','Gap from tail end','mm',20,1],['fm','Total mass','g',30,1]]],
['Aerodynamics',[['cd0','Body drag Cd0 (subsonic)','',0.5,.01]]],
['Launch',[['ang','Angle from vertical','°',5,.5],['rail','Rail length','m',1,.1],['wind','Wind at 10 m (+ = to right)','m/s',2,.5]]]];
const DEF={};
FLD.forEach(([g,fs])=>{const d=document.createElement('details');d.open=true;d.innerHTML='<summary>'+g+'</summary>'+fs.map(([id,l,u,v,st])=>{DEF[id]=v;return `<label>${l}<span><input id="${id}" type="number" value="${v}" step="${st}"> ${u}</span></label>`}).join('');$('inp').append(d)});
const P=()=>{const p={};for(const k in DEF)p[k]=parseFloat($(k).value)||0;return p};

// ---------- atmosphere (US Standard Atmosphere 1976, to 32 km) ----------
function atm(h,dT){h=Math.max(h,-500);let T,p;
 if(h<=11000){T=288.15-.0065*h;p=101325*Math.pow(T/288.15,5.25588)}
 else if(h<=20000){T=216.65;p=22632.06*Math.exp(-G0*(h-11000)/(R*216.65))}
 else{T=216.65+.001*(h-20000);p=5474.89*Math.pow(T/216.65,-34.1632)}
 T+=dT;return{T,P:p,rho:p/(R*T),a:Math.sqrt(1.4*R*T)}}
const cdM=(M,c)=>M<.8?c*(1+.2*M*M):M<1.2?c*(1.13+.77*(1-Math.cos(Math.PI*(M-.8)/.4))/2):c*(1.9-.5*Math.min(1,(M-1.2)/1.5));

// ---------- geometry, Barrowman stability, mass properties ----------
function geo(p){const g={D:p.dia/1e3,Lb:p.len/1e3,Ln:p.nl/1e3,nm:p.nm/1e3,bm:p.bm/1e3,fm:p.fm/1e3,Cr:p.fr/1e3,Ct:p.ft/1e3,s:p.fs/1e3,sw:p.fw/1e3,N:p.fn};
 g.L=g.Ln+g.Lb;g.Ab=Math.PI*g.D*g.D/4;g.An=Math.PI*(p.nz/1e3)**2/4;g.Xf=g.L-p.fo/1e3-g.Cr;
 const r=g.D/2,Lm=Math.hypot(g.s,g.sw+g.Ct/2-g.Cr/2);
 const CNf=(1+r/(g.s+r))*4*g.N*(g.s/g.D)**2/(1+Math.sqrt(1+(2*Lm/(g.Cr+g.Ct))**2));
 const Xcf=g.Xf+g.sw*(g.Cr+2*g.Ct)/(3*(g.Cr+g.Ct))+(g.Cr+g.Ct-g.Cr*g.Ct/(g.Cr+g.Ct))/6;
 g.CNa=2+CNf;g.Xcp=(2*.466*g.Ln+CNf*Xcf)/g.CNa;return g}
function props(g,Vw){const hw=Math.min(Vw/g.Ab,g.Lb),it=[[g.nm,.6*g.Ln,g.Ln],[g.bm,g.Ln+g.Lb/2,g.Lb],[g.fm,g.Xf+g.Cr/2,g.Cr],[PW*Vw,g.L-hw/2,hw]];
 let m=0,mx=0;for(const[a,x]of it){m+=a;mx+=a*x}const xcg=mx/m;let I=0;for(const[a,x,l]of it)I+=a*((x-xcg)**2+l*l/12);return{m,xcg,I}}

// ---------- simulation ----------
function simulate(p){
 const g=geo(p),gam=p.gam,Cd=p.cd,Vb=p.vol/1e3,Vw0=Math.min(p.wv/1e3,Vb*.999),H0=p.alt,th0=p.ang*Math.PI/180;
 const dT=p.tg+273.15-atm(H0,0).T,a0=atm(H0,dT),P0=p.pg*1e5+a0.P,T0=p.tg+273.15,rho0=P0/(R*T0),ma0=rho0*(Vb-Vw0);
 const pr0=props(g,Vw0),x0=(g.L-pr0.xcg)*Math.sin(th0),y0=(g.L-pr0.xcg)*Math.cos(th0),sn0=Math.sin(th0),cs0=Math.cos(th0);
 let X={};
 const f=s=>{const[x,y,vx,vy,th,om,V0,ma]=s,Vw=Math.max(V0,0),h=H0+y,at=atm(h,dT),Va=Vb-Vw,rho=ma/Va,Pt=P0*Math.pow(rho/rho0,gam),Ta=Pt/(rho*R);
  let mdw=0,mda=0,ve=0,Pe=at.P,Th=0,ch=0;
  if(Pt>at.P*1.0001){
   if(Vw>1e-9){const v=Math.sqrt(2*(Pt-at.P)/(PW*(1-(g.An/g.Ab)**2)));mdw=Cd*PW*g.An*v;ve=v;Th=mdw*v}
   else if(ma>1e-9){const r=at.P/Pt,cr=Math.pow(2/(gam+1),gam/(gam-1));
    if(r>cr){mda=Cd*g.An*Pt*Math.sqrt(2*gam/((gam-1)*R*Ta))*Math.sqrt(Math.pow(r,2/gam)-Math.pow(r,(gam+1)/gam));ve=Math.sqrt(2*gam*R*Ta/(gam-1)*(1-Math.pow(r,(gam-1)/gam)))}
    else{mda=Cd*g.An*Pt*Math.sqrt(gam/(R*Ta))*Math.pow(2/(gam+1),(gam+1)/(2*(gam-1)));ve=Math.sqrt(2*gam*R*Ta/(gam+1));Pe=Pt*cr;ch=1}
    Th=mda*ve+(Pe-at.P)*g.An*Cd}}
  const pr=props(g,Vw),m=pr.m+ma,w=p.wind*Math.pow(Math.max(y,1)/10,1/7),sn=Math.sin(th),cs=Math.cos(th);
  const rx=vx-w,ry=vy,V=Math.hypot(rx,ry)+1e-9,M=V/at.a,q=.5*at.rho*V*V,va=rx*sn+ry*cs,vn=rx*cs-ry*sn,al=Math.atan2(vn,va);
  const Fax=-Math.sign(va)*q*g.Ab*cdM(M,p.cd0)*Math.cos(al)**2;
  const CN=g.CNa*Math.sin(al)*Math.abs(Math.cos(al)),Fn=-q*g.Ab*CN-q*g.L*g.D*Math.sin(al)**2*Math.sign(vn),Fa=Th+Fax;
  const Fx=Fa*sn+Fn*cs,Fy=Fa*cs-Fn*sn-m*G0,d=g.Xcp-pr.xcg,dom=(-d*Fn-.5*at.rho*V*g.Ab*g.CNa*d*d*om)/pr.I;
  X={Th,P:Pt,Ta,M,m,xcg:pr.xcg,Fa,ve,ch,Pe,mda,mdw,Vw};
  return[vx,vy,Fx/m,Fy/m,om,dom,-mdw/PW,-mda]};
 const add=(s,k,c)=>s.map((v,i)=>v+k[i]*c);
 const rk4=(s,h)=>{const k1=f(s),k2=f(add(s,k1,h/2)),k3=f(add(s,k2,h/2)),k4=f(add(s,k3,h));return s.map((v,i)=>v+h/6*(k1[i]+2*k2[i]+2*k3[i]+k4[i]))};
 let t=0,s=[x0,y0,0,0,th0,0,Vw0,ma0],dist=0,on=true,nr=0,n=0,log=[],A;
 const r={peakTh:0,imp:0,maxV:0,maxM:0,maxG:0,minT:T0,ymax:y0,tApo:0,tW:null,tB:null,vRail:0,chk:0,minSM:99,peakVe:0,ok:true,hasLanded:false};
 while(t<300&&n++<1e6){
  f(s);A=X;
  if(t>=nr){log.push({t,x:s[0],y:s[1],th:s[4],Th:A.Th,P:A.P,M:A.M,Vw:Math.max(s[6],0),m:A.m,xcg:A.xcg,Ta:A.Ta,g:A.Fa/A.m/G0,sm:(g.Xcp-A.xcg)/g.D,sp:Math.hypot(s[2],s[3]),vy:s[3]});nr=t+(A.Th>0?.002:.02)}
  const h=A.Th>0?.0005:.004,sp=Math.hypot(s[2],s[3]);
  r.peakTh=Math.max(r.peakTh,A.Th);r.imp+=A.Th*h;r.maxV=Math.max(r.maxV,sp);r.maxM=Math.max(r.maxM,A.M);r.maxG=Math.max(r.maxG,A.Fa/A.m/G0);r.minT=Math.min(r.minT,A.Ta);r.peakVe=Math.max(r.peakVe,A.ve);
  if(A.ch)r.chk+=h;if(!on)r.minSM=Math.min(r.minSM,(g.Xcp-A.xcg)/g.D);
  if(r.tB===null&&A.Th<=0&&t>0)r.tB=t;
  if(on&&t>2&&A.Th<=0){r.ok=false;break}
  const yp=s[1],xp=s[0];s=rk4(s,h);t+=h;
  if(r.tW===null&&s[6]<=0)r.tW=t;
  if(on){const spo=Math.max(0,sp),spn=Math.max(0,s[2]*sn0+s[3]*cs0);dist+=.5*(spo+spn)*h;
   s[4]=th0;s[5]=0;s[2]=spn*sn0;s[3]=spn*cs0;s[0]=x0+dist*sn0;s[1]=y0+dist*cs0;if(dist>=p.rail){on=false;r.vRail=spn}}
  if(s[1]>r.ymax){r.ymax=s[1];r.tApo=t}
  if(!on&&t>.1&&s[1]<=0){const fr=yp/(yp-s[1]),tl=t-h+h*fr;r.hasLanded=true;r.xL=xp+(s[0]-xp)*fr;r.vImp=Math.hypot(s[2],s[3]);r.tL=tl;
   log.push({...log[log.length-1],t:tl,x:r.xL,y:0,Th:0,Vw:0,th:s[4],sp:r.vImp,vy:s[3]});break}}
 r.mw0=PW*Vw0;r.ma0=ma0;r.P0=P0;r.xcg0=pr0.xcg;r.x0=x0;r.Patm=a0.P;r.mEnd=s[7];
 return{g,log,r,Vw0,th0,p}}

// ---------- results ----------
let S,G,RES,simT=0,playing=false,ymaxSeen=0;
const f1=(v,d=1)=>isFinite(v)?v.toFixed(d):'–';
function results(){const r=RES,p=S.p,g=G;let w=[];
 if(p.pg>8)w.push('Gauge pressure above 8 bar: PET bottle may burst. Wear eye protection and keep clear.');
 if(p.wv>p.vol)w.push('Water volume exceeds bottle volume.');
 if(!r.ok)w.push('Rocket does not lift off. Raise pressure, add water, or reduce mass.');
 const sm0=(g.Xcp-r.xcg0)/g.D;if(r.minSM<1&&r.ok)w.push('Stability margin below 1 caliber: fins need more area or the nose needs more mass.');
 const row=(a,b)=>`<dt>${a}</dt><dd>${b}</dd>`,tw=r.tW??0,tb=r.tB??0,pm=r.mw0+r.ma0-r.mEnd;
 $('out').innerHTML=`<div class="hero">Apogee<br><b>${f1(r.ymax,1)} m</b> <span>(${f1(r.ymax*3.2808,0)} ft AGL)</span></div>${w.map(x=>`<div class="warn">${x}</div>`).join('')}
 <h3>Flight</h3><dl>${row('Apogee ASL',f1(r.ymax+p.alt,0)+' m')}${row('Time to apogee',f1(r.tApo,2)+' s')}${row('Flight time',f1(r.hasLanded?r.tL:NaN,2)+' s')}${row('Range',f1(r.xL-r.x0,1)+' m')}${row('Max speed',f1(r.maxV,1)+' m/s')}${row('Max Mach',f1(r.maxM,3))}${row('Max acceleration',f1(r.maxG,1)+' g')}${row('Rail exit speed',f1(r.vRail,1)+' m/s')}${row('Impact speed',f1(r.vImp,1)+' m/s')}</dl>
 <h3>Propulsion</h3><dl>${row('Initial abs. pressure',f1(r.P0/1e5,2)+' bar')}${row('Air mass',f1(r.ma0*1e3,2)+' g')}${row('Water burnout',f1(tw,3)+' s')}${row('Thrust end',f1(tb,3)+' s')}${row('Choked flow time',f1(r.chk,3)+' s')}${row('Peak thrust',f1(r.peakTh,0)+' N')}${row('Peak exit velocity',f1(r.peakVe,0)+' m/s')}${row('Total impulse',f1(r.imp,1)+' N·s')}${row('Specific impulse',f1(r.imp/(G0*pm),1)+' s')}${row('Min air temp (adiabatic)',f1(r.minT-273.15,1)+' °C')}${row('Liftoff mass',f1(log0().m*1e3,0)+' g')}${row('Thrust/weight at start',f1(log0().Th/(log0().m*G0),1))}</dl>
 <h3>Stability</h3><dl>${row('CG wet (from nose)',f1(r.xcg0*100,1)+' cm')}${row('CP (Barrowman)',f1(g.Xcp*100,1)+' cm')}${row('Margin at launch',f1(sm0,2)+' cal')}${row('Minimum margin',f1(r.minSM,2)+' cal')}${row('Rocket length',f1(g.L*100,1)+' cm')}${row('Fineness ratio',f1(g.L/g.D,1))}</dl><canvas id="plot"></canvas>`}
const log0=()=>S.log[0];

// ---------- sampling ----------
function sample(t){const L=S.log;if(t<=0)return L[0];if(t>=L[L.length-1].t)return L[L.length-1];let a=0,b=L.length-1;while(b-a>1){const m=(a+b)>>1;L[m].t<=t?a=m:b=m}
 const u=(t-L[a].t)/(L[b].t-L[a].t||1),o={};for(const k in L[a])o[k]=L[a][k]+(L[b][k]-L[a][k])*u;return o}

// ---------- drawing ----------
const cv=$('cv'),c=cv.getContext('2d');let dpr=1;
function fit(){dpr=window.devicePixelRatio||1;const w=$('cw');cv.width=w.clientWidth*dpr;cv.height=w.clientHeight*dpr}
new ResizeObserver(()=>{fit();draw()}).observe($('cw'));
function bottlePath(k,U){const g=G,r=g.D/2,rn=.016,u0=g.Ln,Lb=g.Lb,pts=[[u0,r*.8],[u0+.012*Lb,r*.97],[u0+.02*Lb,r],[u0+.78*Lb,r]];
 for(let i=1;i<=8;i++){const tt=i/8;pts.push([u0+(.78+.14*tt)*Lb,r+(rn-r)*(1-Math.cos(Math.PI*tt))/2])}pts.push([u0+Lb,rn]);
 c.beginPath();pts.forEach(([u,v],i)=>i?c.lineTo(v*k,U(u)):c.moveTo(v*k,U(u)));for(let i=pts.length-1;i>=0;i--)c.lineTo(-pts[i][1]*k,U(pts[i][0]));c.closePath()}
function rocket(sm,k){const g=G,r=g.D/2,U=u=>(u-sm.xcg)*k;
 if(sm.Th>0){const wet=sm.Vw>1e-9,len=g.L*k*(.2+.9*Math.min(1,sm.Th/RES.peakTh)),y0=U(g.L),gr=c.createLinearGradient(0,y0,0,y0+len);
  gr.addColorStop(0,wet?'rgba(235,248,255,.95)':'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=gr;
  const w0=Math.max(2,.0108*k),w1=len*(wet?.12:.28);c.beginPath();c.moveTo(-w0,y0);c.lineTo(w0,y0);c.lineTo(w1,y0+len);c.lineTo(-w1,y0+len);c.fill()}
 c.lineWidth=Math.max(1,dpr);c.strokeStyle='#26323a';
 c.fillStyle='#f0a537';c.beginPath();c.moveTo(0,U(0));c.quadraticCurveTo(r*.9*k,U(g.Ln*.55),r*k,U(g.Ln));c.lineTo(-r*k,U(g.Ln));c.quadraticCurveTo(-r*.9*k,U(g.Ln*.55),0,U(0));c.fill();c.stroke();
 bottlePath(k,U);c.fillStyle='rgba(205,232,242,.45)';c.fill();
 c.save();bottlePath(k,U);c.clip();
 const hw=Math.min(sm.Vw/g.Ab,g.Lb);c.fillStyle='rgba(40,120,220,.75)';c.fillRect(-r*k,U(g.L-hw),g.D*k,hw*k);
 const l0=U(g.Ln+.3*g.Lb),l1=U(g.Ln+.62*g.Lb);c.fillStyle='#c8102e';c.fillRect(-r*k,l0,g.D*k,l1-l0);
 c.strokeStyle='#fff';c.lineWidth=Math.max(2,.012*k);c.beginPath();for(let i=0;i<=20;i++){const yy=l0+(l1-l0)*i/20,xx=Math.sin(i/20*Math.PI*2)*r*.5*k;i?c.lineTo(xx,yy):c.moveTo(xx,yy)}c.stroke();c.restore();
 c.lineWidth=Math.max(1,dpr);c.strokeStyle='#26323a';bottlePath(k,U);c.stroke();
 c.fillStyle='#444';c.fillRect(-.019*k,U(g.L)-.006*k,.038*k,.008*k);
 c.fillStyle='#2b3f7a';for(const sd of[-1,1]){c.beginPath();c.moveTo(sd*r*k,U(g.Xf));c.lineTo(sd*(r+g.s)*k,U(g.Xf+g.sw));c.lineTo(sd*(r+g.s)*k,U(g.Xf+g.sw+g.Ct));c.lineTo(sd*r*k,U(g.Xf+g.Cr));c.closePath();c.fill();c.stroke()}
 if(g.N>=3){c.fillStyle='#3a52a0';c.fillRect(-1.5*dpr,U(g.Xf+g.sw*.4),3*dpr,(g.Cr-g.sw*.2)*k)}
 const mk=(u,col,tx)=>{c.beginPath();c.arc(0,U(u),Math.max(4*dpr,.01*k),0,7);c.fillStyle=col;c.fill();c.strokeStyle='#fff';c.stroke();c.fillStyle='#fff';c.font=11*dpr+'px sans-serif';c.fillText(tx,r*k+8*dpr,U(u)+4*dpr)};
 if(k>40*dpr){mk(sm.xcg,'#111','CG');mk(g.Xcp,'#e11','CP')}}
function draw(){if(!S||!S.log.length||!cv.width)return;const W=cv.width,H=cv.height,sm=sample(simT);ymaxSeen=Math.max(ymaxSeen,sm.y);
 const Hv=Math.max(2.2*G.L,1.8*ymaxSeen+3),s=H/Hv,cy=Math.max(sm.y,.38*H/s),X=wx=>W/2+(wx-sm.x)*s,Y=wy=>H/2-(wy-cy)*s,yG=Y(0);
 c.setTransform(1,0,0,1,0,0);const f=Math.min(1,sm.y/400),gr=c.createLinearGradient(0,0,0,H);
 gr.addColorStop(0,`rgb(${Math.round(70-50*f)},${Math.round(140-90*f)},${Math.round(210-90*f)})`);gr.addColorStop(1,'#cfe6f3');c.fillStyle=gr;c.fillRect(0,0,W,H);
 const top=cy+H/2/s,bot=cy-H/2/s,steps=[1,2,5,10,20,50,100,200,500,1000,2000,5000],st=steps.find(v=>v*s>=70*dpr)||5000;
 c.font=11*dpr+'px sans-serif';c.strokeStyle='rgba(255,255,255,.35)';c.fillStyle='rgba(20,40,60,.8)';c.lineWidth=dpr;
 for(let a=Math.ceil(Math.max(bot,0)/st)*st;a<top;a+=st){if(a<=0)continue;c.beginPath();c.moveTo(0,Y(a));c.lineTo(W,Y(a));c.stroke();c.fillText(a+' m',6*dpr,Y(a)-3*dpr)}
 if(yG<H+200){c.fillStyle='#7d9aa8';c.beginPath();c.moveTo(0,yG);for(let px=0;px<=W;px+=8){const q=px+sm.x*s*.15;c.lineTo(px,yG-(45+32*Math.sin(q/170)+18*Math.sin(q/61))*dpr)}c.lineTo(W,yG);c.fill();
  c.fillStyle='#5f8a52';c.fillRect(0,yG,W,H-yG);c.fillStyle='#4a7040';c.fillRect(0,yG,W,3*dpr);
  const gs=[1,2,5,10,20,50,100,200,500,1000].find(v=>v*s>=60*dpr)||1000;c.fillStyle='#e8f5e0';c.font=10*dpr+'px sans-serif';
  for(let m=Math.ceil((sm.x-W/2/s)/gs)*gs;m<sm.x+W/2/s;m+=gs){c.fillRect(X(m),yG,dpr,7*dpr);c.fillText(f1(m-G.x0,0)+' m',X(m)+3*dpr,yG+18*dpr)}
  const xt=S.log[0].x-(G.L-S.log[0].xcg)*Math.sin(S.th0)*0,bx=G.x0-(G.L-RES.xcg0)*Math.sin(S.th0)*1+0;
  c.strokeStyle='#555';c.lineWidth=Math.max(2*dpr,.01*s);c.beginPath();c.moveTo(X(bx),Y(0));c.lineTo(X(bx+S.p.rail*Math.sin(S.th0)),Y(S.p.rail*Math.cos(S.th0)));c.stroke();
  c.fillStyle='#444';c.beginPath();c.moveTo(X(bx)-12*dpr,yG);c.lineTo(X(bx)+12*dpr,yG);c.lineTo(X(bx),yG-8*dpr);c.fill()}
 c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=1.5*dpr;c.beginPath();let first=1;for(const q of S.log){if(q.t>simT)break;first?c.moveTo(X(q.x),Y(q.y)):c.lineTo(X(q.x),Y(q.y));first=0}c.stroke();
 c.save();c.translate(X(sm.x),Y(sm.y));c.rotate(sm.th);rocket(sm,Math.max(s,86*dpr/G.L));c.restore();
 c.fillStyle='#10202a';c.font='bold '+12*dpr+'px sans-serif';c.fillText(`Wind ${S.p.wind>=0?'→':'←'} ${Math.abs(S.p.wind)} m/s at 10 m`,10*dpr,18*dpr);
 const T=[sm.t,sm.y,sm.sp,sm.M,sm.Th,(sm.P-RES.Patm)/1e5,sm.g,sm.sm],U=['s','m','m/s','','N','bar','g','cal'],N=['T+','Altitude','Speed','Mach','Thrust','Tank gauge','Accel','Margin'];
 $('tel').innerHTML=N.map((n,i)=>`<div>${n}<b>${f1(T[i],i==3?3:i==0?2:1)}${U[i]?' '+U[i]:''}</b></div>`).join('');plot()}
function plot(){const pc=$('plot');if(!pc)return;const w=pc.width=pc.clientWidth*dpr,h=pc.height=pc.clientHeight*dpr,q=pc.getContext('2d'),L=S.log,te=L[L.length-1].t;
 const cs=getComputedStyle(document.documentElement),ink=cs.getPropertyValue('--mut');q.font=10*dpr+'px sans-serif';q.lineWidth=1.5*dpr;
 [['y','#2a7fd6','Alt'],['sp','#e0832b','Speed'],['Th','#1b9a5a','Thrust']].forEach(([k,col,nm],j)=>{const mx=Math.max(...L.map(o=>o[k]))||1;q.strokeStyle=col;q.beginPath();L.forEach((o,i)=>{const X=o.t/te*w,Y=h-12*dpr-(o[k]/mx)*(h-24*dpr);i?q.lineTo(X,Y):q.moveTo(X,Y)});q.stroke();q.fillStyle=col;q.fillText(nm+' '+f1(mx,0),4*dpr+j*80*dpr,10*dpr)});
 q.fillStyle=ink;q.fillText('0',2,h-1);q.fillText(f1(te,1)+' s',w-40*dpr,h-1);q.strokeStyle=ink;q.beginPath();q.moveTo(simT/te*w,0);q.lineTo(simT/te*w,h);q.stroke()}

// ---------- control ----------
let last=0;
function loop(ts){const dt=Math.min(.05,(ts-last)/1e3||0);last=ts;
 if(S&&playing){const te=S.log[S.log.length-1].t;simT=Math.min(te,simT+dt*parseFloat($('sp').value));if(simT>=te)playing=false;$('sc').value=simT/te*1000;draw()}
 requestAnimationFrame(loop)}
function reset(){playing=false;S=simulate(P());G=S.g;RES=S.r;simT=0;ymaxSeen=0;$('sc').value=0;results();draw()}
$('go').onclick=()=>{if(!RES.ok)return;if(simT>=S.log[S.log.length-1].t-.01){simT=0;ymaxSeen=0}playing=true};
$('pa').onclick=()=>playing=false;$('rs').onclick=reset;
$('sc').oninput=e=>{playing=false;simT=e.target.value/1000*S.log[S.log.length-1].t;draw()};
$('pre').onclick=()=>{for(const k in DEF)$(k).value=DEF[k];reset()};
let tm;$('inp').addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(reset,150)});
fit();reset();requestAnimationFrame(loop);
$('heroApo').textContent=f1(simulate({...DEF}).r.ymax,0);
const DEV_EMAIL='subedimanishraj@gmail.com';
const root=document.documentElement,FLAGS=['hc','rm','rf','ul','big'];let pref={};try{pref=JSON.parse(localStorage.getItem('wrs')||'{}')}catch(e){}
const sv=()=>{try{localStorage.setItem('wrs',JSON.stringify(pref))}catch(e){}};
const dark=()=>pref.theme?pref.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;
function applyPrefs(){root.dataset.theme=dark()?'dark':'light';root.style.setProperty('--fs',pref.fs||1);FLAGS.forEach(k=>{root.classList.toggle(k,!!pref[k]);$('a_'+k).checked=!!pref[k]});$('a_th').value=pref.theme||'';$('a_fs').value=pref.fs||1;$('th').textContent=dark()?'Day mode':'Night mode';$('th').setAttribute('aria-pressed',dark());draw()}
$('th').onclick=()=>{pref.theme=dark()?'light':'dark';sv();applyPrefs()};
$('a_th').onchange=e=>{pref.theme=e.target.value;sv();applyPrefs()};
$('a_fs').onchange=e=>{pref.fs=parseFloat(e.target.value);sv();applyPrefs()};
FLAGS.forEach(k=>$('a_'+k).onchange=e=>{pref[k]=e.target.checked;sv();applyPrefs()});
$('a_rs').onclick=()=>{pref={};sv();applyPrefs()};
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>{if(!pref.theme)applyPrefs()});applyPrefs();
const NAMES={t:'time_s',x:'x_m',y:'altitude_m',sp:'speed_mps',vy:'vertical_velocity_mps',th:'pitch_from_vertical_rad',M:'mach',Th:'thrust_N',P:'tank_abs_pressure_Pa',Vw:'water_volume_m3',m:'mass_kg',xcg:'cg_from_nose_m',Ta:'air_temp_K',g:'axial_accel_g',sm:'stability_margin_cal'};
async function saveFile(name,text,type){const b=new Blob([text],{type}),st=$('xs');try{const dl=window.claude?await window.claude.use('downloads'):null;if(dl){await dl.save({filename:name,data:b});st.textContent='Saved '+name}else{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click();st.textContent='Exported '+name}}catch(e){st.textContent=e&&e.code==='declined'?'Export cancelled':'Export is not available here'}}
$('xc').onclick=()=>{const ks=Object.keys(NAMES);saveFile('water_rocket_flight.csv',ks.map(k=>NAMES[k]).join(',')+'\n'+S.log.map(o=>ks.map(k=>+(+o[k]).toPrecision(8)).join(',')).join('\n'),'text/csv')};
$('xj').onclick=()=>saveFile('water_rocket_flight.json',JSON.stringify({generated:new Date().toISOString(),inputs:S.p,results:RES,columns:NAMES,samples:S.log},null,1),'application/json');
const mt=()=>{return;$('mt').href='mailto:'+DEV_EMAIL+'?subject='+encodeURIComponent('Water Rocket Simulator: '+$('c_s').value)+'&body='+encodeURIComponent($('c_m').value+'\n\n'+$('c_n').value)};
$('em').textContent=DEV_EMAIL;$('em').href='mailto:'+DEV_EMAIL;
const lk=[...document.querySelectorAll('.wn nav a')],io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)lk.forEach(a=>a.hash==='#'+e.target.id?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))}),{rootMargin:'-45% 0px -50% 0px'});
['home','simulator','privacy','accessibility','contact'].forEach(i=>io.observe($(i)));