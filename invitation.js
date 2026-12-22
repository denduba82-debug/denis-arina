'use strict';
const recipient=new URLSearchParams(location.search).get('to');
function guestForInvitation(id){
 if(id==='a7k2')return {name:'Папа',hello:'Дорогой Папа!'};
 if(id==='m3f8')return {name:'Мама',hello:'Дорогая Мама!'};
 // The greeting travels with the invitation. No guest list is stored here.
 const matches=/^([mf])-([A-Za-z0-9_-]{2,100})$/.exec(id||'');
 if(!matches)return null;
 try{
  const bytes=atob(matches[2].replace(/-/g,'+').replace(/_/g,'/'));
  const name=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(bytes,c=>c.charCodeAt(0)));
  if(!/^[А-ЯЁа-яё]{1,28}(?:-[А-ЯЁа-яё]{1,18})?$/.test(name))return null;
  return {name,hello:(matches[1]==='m'?'Дорогой ':'Дорогая ')+name+'!'};
 }catch{return null}
}
const guest=guestForInvitation(recipient);
const invitationText = {
 greeting: guest?.hello || 'Дорогой гость',
 message: ['будем рады видеть', 'тебя на нашей свадьбе'],
 date: '17.02.2027'
};
const skiStart = 19.5;
function drawSky(ctx, seconds, copy){
 const t=seconds-skiStart;
 if(t<1.12 || t>=25.61)return;
 function smooth(a,b){
  const u=Math.min(1,Math.max(0,(t-a)/(b-a)));
  return u*u*(3-2*u);
 }
 function line(text,y,size,from,to){
  if(t<from||t>=to)return;
  const p=smooth(from,from+2.35);
  ctx.save();
  ctx.scale(720/540,720/540);
  ctx.globalAlpha=smooth(from,from+1.18)*(1-smooth(to-1.15,to));
  ctx.textAlign='center';
  ctx.font=size+'px Vibes, cursive';
  const w=ctx.measureText(text).width;
  if(w>480)ctx.font=(size*480/w)+'px Vibes, cursive';
  const color='#fff6ea';
  let ink=color;
  if(p<1){
   ink=ctx.createLinearGradient(630*p-90,0,630*p,0);
   ink.addColorStop(0,color);
   ink.addColorStop(1,'rgba(255,246,234,0)');
  }
  ctx.fillStyle=ink;
  ctx.fillText(text,270,y+5*(1-p));
  ctx.restore();
 }
 line(copy.greeting,197,76,1.12,6.65);
 line(copy.message[0],142,53,8.05,18.75);
 line(copy.message[1],212,52,9.42,18.75);
 line(copy.date,184,84,19.15,25.61);
}
document.fonts.load('76px Vibes',invitationText.greeting).catch(()=>{});
const get=id=>document.getElementById(id);
const paper=get('paper'), start=get('open'), hint=get('hint');
const player=document.createElement('video');
player.playsInline=true;
player.setAttribute('playsinline','');
player.setAttribute('webkit-playsinline','');
player.disablePictureInPicture=true;
player.disableRemotePlayback=true;
player.preload='metadata';
const ctx=get('art').getContext('2d',{alpha:false});
const edge=get('edges').getContext('2d',{alpha:false});
// Continue the sky and snow on taller screens without duplicating subjects or type.
function borders(source){
 edge.drawImage(source,32,1,206,11,0,0,90,80);
 edge.drawImage(source,146,1268,428,12,0,80,90,80);
}
const ready=()=>{if(!paper.hidden && paper.naturalWidth)borders(paper)};
paper.addEventListener('load',ready);ready();
let state='idle',last=-1,request=0,slow=0;
function draw(seconds){
 if(player.readyState<2||!player.videoWidth)return;
 ctx.drawImage(player,0,0,720,1280);
 drawSky(ctx,seconds,invitationText);
 borders(player);
 syncFlight(seconds);
 last=seconds;
 paper.hidden=true;start.hidden=true;hint.hidden=true;
 clearTimeout(slow);
}
function cancelTick(){
 if(player.cancelVideoFrameCallback)player.cancelVideoFrameCallback(request);
 else cancelAnimationFrame(request);
}
function tick(now,meta){
 if(state!=='playing')return;
 const seconds=meta?.mediaTime ?? player.currentTime;
 if(last!==seconds)draw(seconds);
 request=player.requestVideoFrameCallback?player.requestVideoFrameCallback(tick):requestAnimationFrame(tick);
}
function retry(){
 if(state!=='playing')return;
 state='idle';
 snow.hidden=true;
 cancelTick();
 clearTimeout(slow);
 start.hidden=false;
 hint.hidden=false;
 hint.style.animation='none';
 hint.textContent=player.error?'Не удалось загрузить. Коснись письма ещё раз':'Коснись, чтобы продолжить';
}
function begin(){
 if(state!=='idle')return;
 if(player.error)player.load();
 state='playing';
 hint.hidden=true;
 start.hidden=true;
 slow=setTimeout(()=>{if(state==='playing'&&last<0){hint.textContent='Загружаем…';hint.hidden=false;hint.style.animation='none'}},1600);
 player.play().then(()=>{if(state==='playing'){cancelTick();tick()}}).catch(retry);
}
start.addEventListener('click',begin);
player.addEventListener('error',retry);
player.addEventListener('pause',()=>{
 if(!player.ended&&state==='playing'&&!document.hidden)player.play().catch(retry);
});
// Keep the element unlocked by the tap on the letter. Only one track can play at a time.
function resumeMapMusic(){
 if(state!=='map'||document.hidden||!player.paused)return;
 if(player.error)player.load();
 player.play().catch(()=>{}); // If required, retry on the next tap.
}
function startMapMusic(){
 if(state!=='transition')return;
 state='map';
 player.loop=true;
 player.src='music.mp3?v=celesta2';
 resumeMapMusic();
}
document.addEventListener('click',resumeMapMusic,true);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){player.pause();return}
 if(state==='playing'&&!player.ended)player.play().catch(retry);
 else resumeMapMusic();
});
window.addEventListener('pageshow',resumeMapMusic);
// Flight follows media timestamps until the burst. The map then runs on the display clock.
const burstAt=2.025;
function winterTransition(makeCanvas){
 let seed=17227;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const smooth=(t,a,b)=>{
  const u=Math.min(1,Math.max(0,(t-a)/(b-a)));
  return u*u*(3-2*u);
 };
 const {PI,sin,cos}=Math;
 function sprite(n,draw){
  const c=makeCanvas(n,n),g=c.getContext('2d');
  g.translate(n/2,n/2);g.scale(n/2,n/2);
  draw(g);
  return c;
 }
 function dot(g,x,y,r,color){
  g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,PI*2);g.fill();
 }
 function soft(g,colors){
  const grad=g.createRadialGradient(0,0,0,0,0,1);
  colors.forEach((v,i)=>grad.addColorStop(i/(colors.length-1),v));
  g.fillStyle=grad;g.fillRect(-1,-1,2,2);
 }
 const pearl=sprite(40,g=>soft(g,['#ffffff','#ffffffef','#f9fdffce','#ecf6ff42','#effaff00']));
 const blur=sprite(90,g=>soft(g,['#fffffffa','#ffffffce','#f7fcff88','#f0f9ff27','#ffffff00']));
 // White cut-paper crystal. A heavier small version keeps the fine veins readable in flight.
 function makeCrystal(small){
  return sprite(small?288:768,g=>{
   g.scale(.01,.01);
   g.lineJoin='round';g.lineCap='round';
   g.fillStyle=g.strokeStyle='#fff';
   const vein=(d,w)=>{g.lineWidth=w;g.stroke(new Path2D(d))};
   const fill=d=>g.fill(new Path2D(d));
   const lace=small?3.05:1.75;
   for(let i=0;i<6;i++){
    // The white spine and cut diamonds remain opaque even at phone scale.
    fill('M0 -7 Q-5.7 -39 0 -89 Q5.7 -39 0 -7Z');
    vein('M0 -10V-88',small?4.7:2.55);
    vein('M0 -78 L-5 -88 L0 -97 L5 -88Z',lace);
    fill('M0 -83L-2.5 -88L0 -94L2.5 -88Z');
    for(const sign of [-1,1]){
     g.save();g.scale(sign,1);
     vein('M0 -10 L9.5 -22 L0 -36 M9.5 -22 Q17 -30 11 -43',lace);
     fill('M0 -28 Q8 -37 18 -38 Q13 -29 0 -28Z');
     vein('M0 -40 Q13 -48 23 -65 M0 -55 Q10 -62 16 -76 M0 -69 L9 -81',small?4:2.65);
     vein('M12 -51 Q15 -58 14 -65 M19 -59 L27 -61 M9 -65 L17 -68',lace);
     fill('M0 -42 L10 -55 L7 -45Z M0 -55 L6 -67 L6 -60Z');
     fill('M2 -47 Q10 -55 8 -61 Q2 -57 2 -47Z');
     dot(g,11,-43,small?2.45:1.8,'#fff');
     dot(g,23,-65,small?2.65:2.1,'#fff');
     dot(g,16,-76,small?2.35:1.7,'#fff');
     if(!small){
      vein('M0 -24 L5 -29 M5 -33 L6 -39 M22 -54 L28 -55',1.22);
      dot(g,27,-61,1.58,'#fff');dot(g,14,-65,1.55,'#fff');
     }
     g.restore();
    }
    g.rotate(PI/6);
    vein('M0 -7 L5 -16 L0 -31 L-5 -16 Z M0 -31V-51 M-7 -41 L0 -35 L7 -41',lace);
    fill('M0 -40 L-4 -49 L0 -56 L4 -49Z');
    vein('M-8 -48L0 -41L8 -48',small?2.55:1.5);
    dot(g,0,-60,small?2.1:1.65,'#fff');
    g.rotate(PI/6);
   }
   for(let i=0;i<6;i++){
    fill('M0 -22 L3 0 L0 22 L-3 0Z');g.rotate(PI/6);
   }
  });
 }
 const crystal=makeCrystal(false),flyCrystal=makeCrystal(true);
 const clouds=['#f8fcff','#e1eefc','#ffffff'].map(c=>sprite(192,g=>{
  soft(g,[c,c,c+'fa',c+'82',c+'00']);
  for(let i=0;i<60;i++){
   const a=rnd()*2*PI,r=rnd()*.79,b=.05+.16*rnd();
   g.save();g.translate(cos(a)*r,sin(a)*r);g.scale(b,b);
   soft(g,[c+'e8',c+'89',c+'00']);g.restore();
  }
 }));
 const track=[
  [0,-65,466],
  [.37,42,486,217,419,198,337],
  [.66,178,250,57,351,153,402],
  [1.01,248,454,345,302,429,370],
  [1.27,514,439,384,507,366,423],
  [1.56,349,348,270,469,270,480]
 ];
 function flight(t){
  let j=1;while(j<track.length-1&&t>track[j][0])j++;
  const a=track[j-1],b=track[j],p=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0]))),q=1-p;
  return [1,2].map(i=>q*q*q*a[a.length-3+i]+3*q*q*p*b[i]+3*q*p*p*b[i+2]+p*p*p*b[i+4]);
 }
 const wake=Array.from({length:64},()=>[rnd()-.5,rnd()-.5,rnd()*3+1]);
 const powder=Array.from({length:65},(_,i)=>{
  const a=i*2.39996,spread=.32+.68*rnd();
  return [cos(a)*spread,sin(a)*spread,.12+.17*rnd(),rnd()*.045];
 });
 const crumbs=Array.from({length:375},(_,i)=>{
  const a=2*PI*rnd(),reach=30+Math.pow(rnd(),1.42)*1100;
  return [cos(a)*reach,sin(a)*reach,1.8+Math.pow(rnd(),3)*16,rnd()*.103,rnd()*260+50];
 });
 function stamp(g,s,x,y,r){g.drawImage(s,x-r,y-r,2*r,2*r)}
 function falling(g,t,w,h){
  g.save();
  const H=h*540/w,R=Math.hypot(H/2,270);
  g.scale(w/540,w/540);
  g.translate(270,H/2);
  const dt=t-burstAt;
  if(dt<.07){
   for(let i=0;i<wake.length;i++){
    const u=i/wake.length,age=u*.35;
    if(t<age||t-age>1.55)continue;
    const [x,y]=flight(t-age),[dx,dy,r]=wake[i];
    g.globalAlpha=(1-u)*.95;
    stamp(g,pearl,x-270+dx*u*35,y-480+dy*u*34+u*13,r);
   }
   const [x,y]=flight(t);
   const v=Math.max(0,Math.min(1,(t-1.49)/.535));
   const size=57+6*sin(8*t)+164*v*v;
   g.translate(x-270,y-480);
   g.globalAlpha=1-smooth(dt,-.02,.08);

   const angle=.29+1.50*sin(4.85*t-.38)+2.4*v*v;
   g.rotate(angle);
   g.scale(.94+.06*cos(8*t),1);
   const detail=smooth(size,78,132);
   const opacity=g.globalAlpha;
   // Add the two white masks so their common strokes stay solid during the scale change.
   if(detail>0&&detail<1)g.globalCompositeOperation='lighter';
   if(detail<1){g.globalAlpha=opacity*(1-detail);stamp(g,flyCrystal,0,0,size)}
   if(detail>0){g.globalAlpha=opacity*detail;stamp(g,crystal,0,0,size)}
   g.restore();
   if(dt<0)return;
   g.save();g.scale(w/540,w/540);g.translate(270,H/2);
  }
  // An opaque inner puff hides the handoff even on very tall screens.
  const expansion=1-Math.pow(1-Math.min(1,dt/.23),2.2);
  const fade=1-smooth(dt,.37,.93);
  if(fade>0){
   const radius=R*(.125+1.29*expansion);
   const mist=g.createRadialGradient(0,0,0,0,0,radius);
   mist.addColorStop(0,'#fbfdff');mist.addColorStop(.54,'#ecf6ff');
   mist.addColorStop(.84,'#d7e8f8');mist.addColorStop(1,'#e1f1ff00');
   g.globalAlpha=fade;g.fillStyle=mist;g.fillRect(-270,-H/2,540,H);
   for(let i=0;i<powder.length;i++){
    const [x,y,r,d]=powder[i],p=Math.max(0,dt-d);
    const dist=R*(.19+1.18*(1-Math.exp(-7*p))+.19*p);
    g.globalAlpha=.89*fade*smooth(dt,d,d+.035);
    stamp(g,clouds[i%3],x*dist,y*dist+86*p*p,r*dist);
   }
  }
  for(const [x,y,r,d,gravity] of crumbs){
   const u=dt-d;
   if(u<=0)continue;
   const k=.10+1.14*(1-Math.exp(-6*u))+.15*u;
   const px=x*k,py=y*k+gravity*u*u;
   if(Math.abs(px)>310||Math.abs(py)>H/2+40)continue;
   g.globalAlpha=smooth(u,0,.03)*(1-smooth(u,.42,1.19));
   stamp(g,r<10?pearl:blur,px,py,r*(1+.6*u));
   if(r>7&&r<15){
    dot(g,px,py,r*.42,'#fcfeff');
    dot(g,px+r*.23,py-r*.32,r*.31,'#eef7ff');
    dot(g,px-r*.47,py+r*.16,r*.22,'#fff');
   }
  }
  g.restore();
 }
 const line=[];
 for(const [a,b,c,d] of [[[418,388],[519,427],[503,593],[394,586]],[[394,586],[285,579],[247,537],[184,624]]]){
  for(let i=0;i<=200;i++){
   const k=i/200,m=1-k;
   const p=a.map((v,j)=>v*m*m*m+3*b[j]*k*m*m+3*c[j]*k*k*m+d[j]*k*k*k);
   const q=line.at(-1);
   p.push(q?q[2]+Math.hypot(p[0]-q[0],p[1]-q[1]):0);
   line.push(p);
  }
 }
 const length=line.at(-1)[2];
 const flare=sprite(150,g=>soft(g,['#fffef1','#ffdf81ec','#f5a6407d','#ffac3028','#ffac3000']));
 const rays=new Path2D('M0 -18 Q1 -2 14 0 Q1 2 0 18 Q-1 2 -14 0 Q-1 -2 0 -18');
 function route(g,t,w,h){
  g.save();g.scale(w/540,h/1080);
  const distance=length*smooth(t,3.78,5.92);
  let stop=0;
  while(stop+1<line.length&&line[stop+1][2]<=distance)stop++;
  if(distance>0){
   g.beginPath();g.moveTo(...line[0].slice(0,2));
   for(let i=1;i<=stop;i++)g.lineTo(line[i][0],line[i][1]);
   g.strokeStyle='#fffbecdd';g.lineWidth=6;g.lineCap='round';g.stroke();
   g.setLineDash([2,10]);g.strokeStyle='#97475b';g.lineWidth=3.6;g.stroke();
   g.setLineDash([]);
  }
  if(t>3.42&&t<6.35){
   const power=smooth(t,3.42,3.84)*(1-smooth(t,5.92,6.35));
   for(let j=1;j<=18;j++){
    const [x,y]=line[Math.max(0,stop-j*2)];
    g.globalAlpha=power*(1-j/19);
    dot(g,x+sin(7*j)*j*.52,y+cos(j*9)*j*.5,2.1-.08*j,'#ffb74c');
   }
   const [x,y]=line[stop];
   g.globalAlpha=power;g.translate(x,y);
   const r=1+.13*sin(15*t);
   g.scale(r,r);g.drawImage(flare,-39,-39,78,78);
   g.fillStyle='#fffef1';g.fill(rays);g.lineWidth=.85;g.strokeStyle='#edb451';g.stroke(rays);
  }
  g.restore();
 }
 return {falling,route};
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function canvasOf(width,height){
 const c=document.createElement('canvas');
 c.width=width;c.height=height;
 return c;
}
const stage=get('stage'), story=get('story'), map=get('map');
const snow=get('falling'),snowCtx=snow.getContext('2d');
const route=get('route'),routeCtx=route.getContext('2d');
let effect;
function paintSnow(t){
 prepareSnow();
 const height=Math.round(720*stage.clientHeight/Math.max(1,stage.clientWidth));
 if(snow.width!==720)snow.width=720;
 if(snow.height!==height)snow.height=height;
 snowCtx.clearRect(0,0,snow.width,snow.height);
 effect.falling(snowCtx,t,snow.width,snow.height);
 snow.hidden=false;
}
function syncFlight(seconds){
 if(reduced||!Number.isFinite(player.duration))return;
 const remaining=player.duration-seconds;
 if(remaining>burstAt){snow.hidden=true;return}
 paintSnow(burstAt-Math.max(0,remaining));
}
function prepareSnow(){
 if(!effect)effect=winterTransition(canvasOf);
}
player.addEventListener('playing',()=>{
 if('requestIdleCallback' in window)window.requestIdleCallback(prepareSnow,{timeout:3500});
 else setTimeout(prepareSnow,1200);
},{once:true});
player.addEventListener('ended',()=>{
 if(state!=='playing')return;
 state='transition';
 clearTimeout(slow);
 cancelTick();
 story.inert=true;
 document.querySelector('.glass').disabled=true;
 prepareSnow();
 // Begin the burst in this event, without a poster swap or an extra frame of delay.
 let previous=performance.now(),clock=burstAt;
 function render(now){
  clock+=Math.min(.08,Math.max(0,(now-previous)/1000));
  previous=now;
  const t=clock;
  if(!reduced&&t<3.36)paintSnow(t);
  else snow.hidden=true;
  if(!story.hidden&&(reduced||t>=2.30)){
   stage.classList.add('landing');
   story.hidden=true;
  }
  if(!stage.classList.contains('arrived')&&(reduced||t>=2.89)){
   stage.classList.add('arrived');
   map.inert=false;
   startMapMusic();
   get('city').focus({preventScroll:true});
  }
  if(reduced||t>=5.75)document.querySelector('.glass').disabled=false;
  if(reduced||t>=3.42){
   routeCtx.clearRect(0,0,route.width,route.height);
   effect.route(routeCtx,reduced?7:t,route.width,route.height);
  }
  if(!reduced&&t<6.39)requestAnimationFrame(render);
  else effect=null;
 }
 render(previous);
});
for(let n=0;n<100;n++){
 const dot=document.createElement('i'),size=.9+Math.random()*3.8;
 dot.style.cssText='left:'+(-9+Math.random()*112)+'%;width:'+size+'px;height:'+size+'px;opacity:'+(Math.random()*.57+.32)+';animation-duration:'+(19-size*2+Math.random()*6)+'s;animation-delay:-'+Math.random()*25+'s';
 document.querySelector('.snow').append(dot);
}
const info=get('info');
document.querySelectorAll('.arch').forEach(place=>place.addEventListener('click',()=>{
 const label=get(place.getAttribute('aria-labelledby'));

 get('symbol').src=place.querySelector('img').src;
 const time=label.querySelector('time');
 get('place-hour').textContent=time.textContent;
 get('place-hour').dateTime=time.dateTime;
 info.showModal();
}));
info.addEventListener('click',event=>{if(event.target===info)info.close()});

// Separate receipt for every deliberate submission. Reuse it only for network retries.
const drinksURL='https://script.google.com/macros/s/AKfycbxPZHKY3YHr-zxSHRkXB5UedeP5csGtjzWDWAi0nvmk4oVI10pojOKf2XwzwMz1SU4T/exec';
const drinksDialog=get('drinks'),preferences=get('preferences'),thanks=get('drink-saved');
function guestFromLink(search){
 const label=new URLSearchParams(search).get('guest')||'';
 return label.replace(/[\x00-\x1f\x7f]/g,' ').replace(/\s+/g,' ').trim().slice(0,70)||'Гость';
}
const choices=preferences.querySelector('fieldset');
const sendDrink=preferences.querySelector('[type=submit]'),drinkError=preferences.querySelector('.drink-error');
let pendingAnswer=null,busy=false;
function showChoices(){
 if(busy)return;
 thanks.hidden=true;
 preferences.hidden=false;
 drinksDialog.scrollTop=0;
 get('drinks-title').focus({preventScroll:true});
}
document.querySelector('.glass').addEventListener('click',()=>{
 drinksDialog.showModal();
 showChoices();
});
for(const button of [drinksDialog.querySelector('.close'),thanks.querySelector('.send-drinks')]){
 button.addEventListener('click',()=>drinksDialog.close());
}
drinksDialog.addEventListener('click',event=>{if(event.target===drinksDialog)drinksDialog.close()});
get('drink-again').addEventListener('click',showChoices);
preferences.addEventListener('input',()=>{drinkError.hidden=true});
function showProblem(message){
 drinkError.textContent=message;
 drinkError.hidden=false;
 drinkError.scrollIntoView({block:'nearest'});
}
function newReceipt(){
 return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
}
async function recordDrinks(body){
 const stop=new AbortController();
 const timeout=setTimeout(()=>stop.abort(),25000);
 try{
  const result=await fetch(drinksURL,{
   method:'POST',credentials:'omit',redirect:'follow',referrerPolicy:'no-referrer',
   headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body),signal:stop.signal
  });
  const reply=await result.json();
  if(!result.ok||reply.ok!==true||reply.version!==2||reply.id!==body.id)throw Error('Missing receipt');
 }finally{clearTimeout(timeout)}
}
preferences.addEventListener('submit',async event=>{
 event.preventDefault();
 if(busy||preferences.hidden)return;
 const data=new FormData(preferences);
 const drinks=data.getAll('drink'),name=guest?.name || guestFromLink(location.search),other=String(data.get("other")||"").trim();
 if(!drinks.length&&!other){showProblem('Выбери напиток или напиши свой вариант');return}
 if(!pendingAnswer||pendingAnswer.name!==name||pendingAnswer.other!==other||pendingAnswer.drinks.join()!==drinks.join()){
  pendingAnswer={id:newReceipt(),name,drinks,other};
 }
 busy=true;
 choices.disabled=sendDrink.disabled=true;
 sendDrink.textContent='Отправляем…';
 drinkError.hidden=true;
 try{
  await recordDrinks(pendingAnswer);
  pendingAnswer=null;
  preferences.hidden=true;
  thanks.hidden=false;
  preferences.reset();
  drinksDialog.scrollTop=0;
  if(drinksDialog.open)thanks.querySelector('h3').focus({preventScroll:true});
 }catch{
  showProblem('Не удалось подтвердить отправку. Проверь интернет и нажми ещё раз.');
 }finally{
  busy=false;
  choices.disabled=sendDrink.disabled=false;
  sendDrink.textContent='Отправить';
 }
});
player.src='story-sky.mp4?v=celesta2';