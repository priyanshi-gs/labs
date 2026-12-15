(function(){var P=CanvasRenderingContext2D.prototype,a=P.arc,e=P.ellipse;if(P.__safeArc)return;P.__safeArc=1;P.arc=function(x,y,r,s,t,cc){return a.call(this,x,y,Math.max(0,r),s,t,cc)};P.ellipse=function(x,y,rx,ry,ro,s,t,cc){return e.call(this,x,y,Math.max(0,rx),Math.max(0,ry),ro,s,t,cc)};})();
(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
// Model: stomata open with light, close under water stress; vapour gradient set by humidity.
function model(light,hum,soil,blocked){
  var stress=soil<30?(30-soil)/25:0;               // 0..1 water stress
  var open=clamp((0.15+0.85*light/100)*(1-0.9*stress),0,1);
  if(blocked)open=0.03;
  var vpd=(100-hum)/80;                            // relative vapour-pressure deficit
  var demand=8*open*vpd;                           // mmol H2O m^-2 s^-1 (typical 0-8)
  var supply=10*soil/100;                          // root uptake capacity
  var uptake=Math.min(demand,supply);
  var deficit=demand-uptake;
  var photo=light/100*(0.3+0.7*open);              // photosynthesis needs open stomata (CO2)
  var state=deficit>0.6||stress>0.6?'Wilting':deficit>0.15||stress>0.2?'Mild stress':'Turgid';
  return {open:open,trans:demand,uptake:uptake,xylem:uptake*0.9,sugar:photo,state:state,stress:stress,deficit:deficit,bubble:uptake*3.2};
}
function setupCanvas(c){
  var ctx=c.getContext('2d');
  function size(){var r=c.getBoundingClientRect(),d=window.devicePixelRatio||1;c.width=Math.max(1,Math.round(r.width*d));c.height=Math.max(1,Math.round(r.height*d));ctx.setTransform(d,0,0,d,0,0);c._w=r.width;c._h=r.height;}
  size();window.addEventListener('resize',size);return ctx;
}
var mc=$('model'),ic=$('investigation'),mctx=setupCanvas(mc),ictx=setupCanvas(ic);
var S={},I={},t=0;
function read(){S={light:+$('light').value,hum:+$('hum').value,soil:+$('soil').value,blocked:$('vas').checked};S.m=model(S.light,S.hum,S.soil,S.blocked);
  I={light:+$('ilight').value,hum:+$('ihum').value,soil:+$('isoil').value};I.m=model(I.light,I.hum,I.soil,false);}
function f1(v){return v.toFixed(1);}
function ui(){
  read();var m=S.m;
  $('lightout').textContent=S.light+' %';$('humout').textContent=S.hum+' %';$('soilout').textContent=S.soil+' %';
  $('ilightout').textContent=I.light+' %';$('ihumout').textContent=I.hum+' %';$('isoilout').textContent=I.soil+' %';
  $('r1').textContent=Math.round(m.open*100)+' %';
  $('r2').textContent=f1(m.trans)+' mmol/m²/s';
  $('r3').textContent=f1(m.xylem)+' (rel.) ↑';
  $('r4').textContent=f1(m.sugar*10)+' (rel.) ↕';
  $('r5').textContent=f1(m.uptake)+' mmol/m²/s';
  $('state').textContent=m.state;
  $('equation').textContent='Water lost from stomata → tension in xylem → water pulled up from roots (transpiration pull)';
  $('caption').textContent='Blue = water in xylem (up only) · Orange = sugar in phloem (up and down)';
  var s;
  if(S.blocked)s='<strong>Stomata blocked.</strong> With almost no evaporation from the leaves there is little transpiration pull, so water movement in the xylem nearly stops. Most water loss from a plant happens through stomata.';
  else if(m.state==='Wilting')s='<strong>Water loss exceeds uptake.</strong> Roots cannot replace water as fast as leaves lose it, so cells lose turgor and the plant wilts. Guard cells close the stomata to save water, which also cuts CO₂ intake and photosynthesis.';
  else if(S.hum>=80)s='<strong>Humid air slows transpiration.</strong> The air is already nearly saturated, so less water vapour diffuses out of the stomata and the xylem column moves more slowly.';
  else if(S.light<20)s='<strong>Low light: stomata mostly closed.</strong> Transpiration pull is weak. At night, root pressure is the main force pushing water into the xylem. Little food is made, so phloem transport is slow.';
  else s='<strong>Transpiration pull at work.</strong> Evaporation through open stomata creates suction that pulls a continuous column of water and dissolved minerals up the xylem from the roots. Phloem uses energy (ATP) to move sucrose from leaves (source) to roots, buds and fruits (sinks), in both directions — this is translocation.';
  $('insight').innerHTML=s;
}
function drawPlant(ctx,w,h,m,light,soil,potometer){
  if(!w||!h)return;
  ctx.clearRect(0,0,w,h);
  var sun=light/100;
  ctx.fillStyle='rgba(255,194,14,'+(0.15+0.75*sun)+')';ctx.beginPath();ctx.arc(w-48,44,18+10*sun,0,7);ctx.fill();
  var gy=potometer?h*0.55:h*0.68,cx=potometer?w*0.38:w*0.45,top=h*0.2,below=potometer?h*0.06:h*0.2;
  if(!potometer){
    ctx.fillStyle='#8a6a48';ctx.fillRect(0,gy,w,h-gy);
    ctx.fillStyle='rgba(60,120,210,'+(soil/100*0.45)+')';ctx.fillRect(0,gy,w,h-gy);
  }
  ctx.fillStyle='#5f9b3c';ctx.fillRect(cx-14,top,28,gy-top);
  ctx.fillStyle='#d9ecff';ctx.fillRect(cx-10,top,8,gy-top+below);
  ctx.fillStyle='#ffe9cc';ctx.fillRect(cx+2,top,8,gy-top+(potometer?0:below));
  if(!potometer){ctx.strokeStyle='#c9b48d';ctx.lineWidth=3;for(var i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(cx,gy);ctx.quadraticCurveTo(cx+i*30,gy+40,cx+i*55,h-14);ctx.stroke();}}
  var wilt=m.state==='Wilting'?1:m.state==='Mild stress'?0.5:0;
  [[-1,top+20],[1,top+50],[-1,top+90],[1,top+120]].forEach(function(L){
    ctx.save();ctx.translate(cx+L[0]*12,L[1]);ctx.rotate(L[0]*(-0.4+wilt*0.9));
    ctx.fillStyle=wilt>0.7?'#9bb04a':'#3f8f3a';ctx.beginPath();ctx.ellipse(L[0]*48,0,48,15,0,0,7);ctx.fill();
    ctx.fillStyle='#1d4d1a';for(var k=1;k<=3;k++){ctx.beginPath();ctx.ellipse(L[0]*24*k,4,3,1+2*m.open,0,0,7);ctx.fill();}
    var n=Math.round(m.trans*1.5);ctx.fillStyle='rgba(31,116,214,0.55)';
    for(var j=0;j<n;j++){var ph=((t*0.6*(0.5+m.trans/8)+j*37+L[1])%60)/60;ctx.globalAlpha=1-ph;ctx.beginPath();ctx.arc(L[0]*(20+(j*10)%80),12+ph*30,2,0,7);ctx.fill();}
    ctx.globalAlpha=1;ctx.restore();
  });
  var span=gy-top+below,speed=m.xylem*6;
  ctx.fillStyle='#1f74d6';
  for(var p=0;p<14;p++){var y=gy+below-((t*speed*0.3+p*span/14)%span);ctx.beginPath();ctx.arc(cx-6,y,2.6,0,7);ctx.fill();}
  ctx.fillStyle='#dc143c';ctx.beginPath();ctx.arc(cx,top-8,9,0,7);ctx.fill();
  var mid=top+80,sp=m.sugar*4;
  ctx.fillStyle='#e07b00';
  var dn=(potometer?gy:gy+below)-mid;
  for(var q=0;q<8;q++){ctx.fillRect(cx+4,mid+((t*sp*0.4+q*20)%dn),4,4);}
  for(q=0;q<4;q++){ctx.fillRect(cx+4,mid-((t*sp*0.4+q*20)%(mid-top)),4,4);}
  ctx.fillStyle='#002147';ctx.font='600 12px system-ui';ctx.strokeStyle='#63758b';ctx.lineWidth=1;
  function lab(tx,x,y,lx,ly){ctx.fillText(tx,x,y);ctx.beginPath();ctx.moveTo(x<lx?x+ctx.measureText(tx).width+3:x-3,y-4);ctx.lineTo(lx,ly);ctx.stroke();}
  var rx=Math.min(w-120,cx+125);
  lab('Xylem (water ↑)',10,gy-40,cx-8,gy-40);
  lab('Phloem (food ↕)',rx,gy-20,cx+8,gy-20);
  lab('Stomata',rx,top+80,cx+60,top+56);
  lab('Bud (sink)',rx,top-20,cx+10,top-8);
  ctx.fillText('Water vapour out ↑',10,top-24);
  if(!potometer)lab('Root hairs absorb water',rx-20,h-10,cx+60,h-30);
  if(potometer){
    var ty=gy+below+4,tx0=cx-10,len=w-tx0-20;
    ctx.fillStyle='#d9ecff';ctx.fillRect(tx0,ty,len,10);ctx.strokeRect(tx0,ty,len,10);
    var bx=w-30-((t*I.m.bubble*0.5)%(len-30));ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(bx,ty+5,7,4,0,0,7);ctx.fill();ctx.stroke();
    ctx.fillStyle='#002147';
    ctx.fillText('Potometer: the air bubble moves as the shoot draws up water',10,h-34);
    ctx.fillText('Bubble ≈ '+I.m.bubble.toFixed(1)+' mm/min · Transpiration '+I.m.trans.toFixed(1)+' mmol/m²/s · '+I.m.state,10,h-14);
  }
}
var running=false;
function frame(){
  if(!reduce)t+=1;
  if(!$('explore').hidden)drawPlant(mctx,mc._w,mc._h,S.m,S.light,S.soil,false);
  else drawPlant(ictx,ic._w,ic._h,I.m,I.light,I.soil,true);
  if(!reduce)requestAnimationFrame(frame);
}
function redraw(){if(reduce){t=40;frame();}}
['light','hum','soil','vas','ilight','ihum','isoil'].forEach(function(id){$(id).addEventListener('input',function(){ui();redraw();});$(id).addEventListener('change',function(){ui();redraw();});});
window.addEventListener('resize',redraw);
var tabs=Array.prototype.slice.call(document.querySelectorAll('.tabs button'));
function show(btn){tabs.forEach(function(b){var on=b===btn;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;$(b.dataset.page).hidden=!on;});window.dispatchEvent(new Event('resize'));}
tabs.forEach(function(b,i){b.tabIndex=i===0?0:-1;b.addEventListener('click',function(){show(b);});b.addEventListener('keydown',function(e){if(e.key==='ArrowRight'||e.key==='ArrowLeft'){var n=tabs[(i+(e.key==='ArrowRight'?1:tabs.length-1))%tabs.length];n.focus();show(n);}});});
var trials=[];
$('record').addEventListener('click',function(){
  read();var m=I.m;trials.push([I.light,I.hum,I.soil,f1(m.trans),f1(m.bubble),m.state]);
  $('trials').innerHTML=trials.map(function(r,i){return '<tr><td>'+(i+1)+'</td><td>'+r.join('</td><td>')+'</td></tr>';}).join('');
  var fb='Trial '+trials.length+' recorded.';
  if(trials.length>1){var a=trials[trials.length-2],b=trials[trials.length-1],ch=[0,1,2].filter(function(k){return a[k]!==b[k];});
    if(ch.length>1)fb+=' You changed more than one variable — change only one for a fair test.';
    else if(ch.length===1)fb+=' Changing '+['light','humidity','soil water'][ch[0]]+' made transpiration go '+(+b[3]>+a[3]?'up':+b[3]<+a[3]?'down':'nowhere (unchanged)')+'.';
    else fb+=' Same settings as before — the result repeats.';}
  $('feedback').textContent=fb;
});
$('clear').addEventListener('click',function(){trials=[];$('trials').innerHTML='<tr><td colspan="7">No readings yet</td></tr>';$('feedback').textContent='Run a trial to begin.';});
ui();
if(reduce){t=40;}
frame();
})();
