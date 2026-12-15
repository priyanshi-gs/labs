(function(){var P=CanvasRenderingContext2D.prototype,a=P.arc,e=P.ellipse;if(P.__safeArc)return;P.__safeArc=1;P.arc=function(x,y,r,s,t,cc){return a.call(this,x,y,Math.max(0,r),s,t,cc)};P.ellipse=function(x,y,rx,ry,ro,s,t,cc){return e.call(this,x,y,Math.max(0,rx),Math.max(0,ry),ro,s,t,cc)};})();
(function(){'use strict';
var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var ACT=['Asleep / resting','Sitting, studying','Walking','Jogging','Running fast'];
function $(id){return document.getElementById(id)}
function v(id){return +$(id).value}
function set(id,t){var e=$(id);if(e)e.textContent=t}
/* Model: 1 g glucose oxidised releases ~16 kJ (~4.4 W·h/g... i.e. 16 kJ/h per g/h = 4.44 W) and uses ~0.75 L O2, gives ~0.75 L CO2 */
function model(food,act,o2){
  var need=80+(act-1)*85;                 // W; ~80 W basal maintenance
  var foodW=food*4.44;                    // W available from glucose eaten (g/h)
  var storeW=120;                         // stored glycogen/fat can cover resting needs for a while, not hard exercise
  var supply=foodW+storeW;
  var o2cap=480*(o2/21);                  // max aerobic power the lungs+blood can support
  var aer=Math.min(need,supply,o2cap);
  var deficit=need-aer;
  var lactic=deficit>1&&o2cap<Math.min(need,supply);
  var gluc=aer/4.44;                      // g/h oxidised
  var o2L=gluc*0.75,co2L=gluc*0.75;
  var demandRatio=Math.min(need,supply)/Math.max(o2cap,1);
  var breaths=Math.round(12+(need-80)/340*28+(21-o2)*1.1);
  var heart=Math.round(65+(need-80)/340*95+(21-o2)*1.6);
  var urea=(0.02*need/80).toFixed(2);
  var state;
  if(food===0&&deficit<1)state='Using stored food';
  else if(lactic)state='O₂ debt – lactic acid';
  else if(deficit>1)state='Energy shortfall';
  else if(foodW<need)state='Food + stores used';else if(o2<17)state='Low O₂ – breathing harder';
  else state='Needs met';
  return{need:need,foodW:foodW,aer:aer,deficit:deficit,lactic:lactic,o2L:o2L,co2L:co2L,breaths:breaths,heart:heart,urea:urea,state:state,o2cap:o2cap,demandRatio:demandRatio};
}
function fmt(x,d){return Number(x.toFixed(d||0)).toLocaleString()}
function resize(c){var r=c.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,2),w=Math.max(280,r.width),h=Math.max(280,r.height);
  if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
  var g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);return{g:g,w:w,h:h}}
function txt(g,t,x,y,col,sz,al){g.fillStyle=col||'#002147';g.font='700 '+(sz||12)+'px system-ui';g.textAlign=al||'left';g.fillText(t,x,y);g.textAlign='left'}
function rr(g,x,y,w,h,r,fill,stroke){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=2;g.stroke()}}
function arrow(g,x,y,X,Y,col,wd){g.save();g.strokeStyle=col;g.fillStyle=col;g.lineWidth=wd||3;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();var a=Math.atan2(Y-y,X-x),s=9;g.beginPath();g.moveTo(X,Y);g.lineTo(X-s*Math.cos(a-.45),Y-s*Math.sin(a-.45));g.lineTo(X-s*Math.cos(a+.45),Y-s*Math.sin(a+.45));g.closePath();g.fill();g.restore()}
function particles(g,pts,t,col,n,r){for(var i=0;i<n;i++){var f=((t*0.25+i/n)%1),k=Math.floor(f*(pts.length-1)),l=f*(pts.length-1)-k,a=pts[k],b=pts[Math.min(k+1,pts.length-1)];g.fillStyle=col;g.beginPath();g.arc(a[0]+(b[0]-a[0])*l,a[1]+(b[1]-a[1])*l,r||4,0,7);g.fill()}}

function curve(g,p){g.moveTo(p[0][0],p[0][1]);for(var i=1;i<p.length-1;i++){g.quadraticCurveTo(p[i][0],p[i][1],(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2)}var l=p[p.length-1];g.lineTo(l[0],l[1])}
function vessel(g,p,col,wd){g.save();g.lineJoin=g.lineCap='round';g.strokeStyle=col;g.lineWidth=wd;g.beginPath();curve(g,p);g.stroke();g.restore()}
function lead(g,x1,y1,x2,y2,label,al){g.strokeStyle='#9aa8b8';g.lineWidth=1;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();txt(g,label,x1+(al==='right'?-5:5),y1+4,'#44566c',11,al)}
function lung(g,s,k){var X=function(d){return 240+s*d};g.save();g.translate(240,170);g.scale(k,k);g.translate(-240,-170);
  var gr=g.createLinearGradient(X(70),110,X(10),230);gr.addColorStop(0,'#f7b9c8');gr.addColorStop(1,'#ee94ab');
  g.beginPath();g.moveTo(X(12),118);g.bezierCurveTo(X(50),106,X(70),150,X(66),198);g.bezierCurveTo(X(64),228,X(25),232,X(12),205);g.closePath();g.fillStyle=gr;g.fill();g.strokeStyle='#d9788f';g.lineWidth=1.5;g.stroke();
  g.strokeStyle='#fbd3dd';g.lineWidth=2;g.beginPath();g.moveTo(X(4),132);g.lineTo(X(30),152);g.lineTo(X(52),150);g.moveTo(X(30),152);g.lineTo(X(40),185);g.lineTo(X(52),205);g.moveTo(X(30),152);g.lineTo(X(26),190);g.stroke();g.restore()}
function mito(g,x,y,rot,glow){g.save();g.translate(x,y);g.rotate(rot);if(glow>0.05){g.shadowColor='#ffd23f';g.shadowBlur=6+16*glow}
  g.fillStyle='#f4bd78';g.strokeStyle='#c9772b';g.lineWidth=1.5;g.beginPath();g.ellipse(0,0,30,14,0,0,7);g.fill();g.stroke();g.shadowBlur=0;
  g.beginPath();for(var i=-20;i<=20;i+=8){g.moveTo(i,-9);g.quadraticCurveTo(i+4,0,i,9)}g.stroke();g.restore()}

function draw(c,m,food,act,o2,t,title){
  var o=resize(c),g=o.g,w=o.w,h=o.h;g.clearRect(0,0,w,h);
  var gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#fff');gr.addColorStop(1,'#eef3f9');g.fillStyle=gr;g.fillRect(0,0,w,h);
  txt(g,title,18,31,'#002147',Math.max(14,Math.min(19,w*.034)));
  txt(g,'Nutrition → Respiration → Transport → Excretion',18,51,'#63758b',12);
  var s=Math.min(w/640,(h-70)/420),ox=w/2-320*s,oy=70+((h-70)-420*s)/2;
  g.save();g.translate(ox,oy);g.scale(s,s);
  var frac=Math.min(1,m.aer/m.need),sa=Math.max(0,Math.min(1,(satOf(o2)-.35)/.62)),rc=function(a,b2){return Math.round(a+(b2-a)*(1-sa))},RED='rgb('+rc(214,110)+','+rc(58,30)+','+rc(79,70)+')',PR='rgb('+rc(255,150)+','+rc(122,60)+','+rc(138,100)+')',BLUE='#4a6fd0';
  var br=RM?0:Math.sin(t*(m.breaths/60)*2*Math.PI),hb=RM?1:1+0.12*Math.max(0,Math.sin(t*(m.heart/60)*2*Math.PI));
  var sp=t*(0.5+act*0.22);
  // body silhouette
  var sk=g.createLinearGradient(170,80,310,340);sk.addColorStop(0,'#fce8da');sk.addColorStop(1,'#f5d1ba');
  g.fillStyle=sk;g.strokeStyle='#c89b7b';g.lineWidth=2.5;
  g.beginPath();g.arc(240,50,30,0,7);g.fill();g.stroke();
  g.beginPath();g.moveTo(216,84);g.lineTo(264,84);g.lineTo(280,92);g.bezierCurveTo(305,92,312,110,312,140);g.lineTo(310,230);g.bezierCurveTo(308,290,280,335,240,340);g.bezierCurveTo(200,335,172,290,170,230);g.lineTo(168,140);g.bezierCurveTo(168,110,175,92,200,92);g.closePath();g.fill();g.stroke();
  // digestive tract
  g.lineCap='round';g.lineJoin='round';
  g.strokeStyle='#e7b0a0';g.lineWidth=5;g.beginPath();g.moveTo(240,78);g.lineTo(240,226);g.stroke();            // food pipe
  g.strokeStyle='#e6bcc6';g.lineWidth=5;g.beginPath();g.moveTo(240,66);g.lineTo(240,128);g.moveTo(240,128);g.lineTo(212,150);g.moveTo(240,128);g.lineTo(268,150);g.stroke(); // trachea + bronchi
  g.fillStyle='#e9a58f';g.strokeStyle='#b9705a';g.lineWidth=1.5;g.beginPath();g.moveTo(236,226);g.bezierCurveTo(205,222,200,262,228,262);g.bezierCurveTo(250,262,262,244,254,234);g.bezierCurveTo(250,228,244,230,240,226);g.fill();g.stroke(); // stomach
  g.strokeStyle='#c98a3b';g.lineWidth=9;g.globalAlpha=.55;g.beginPath();g.moveTo(206,274);g.lineTo(206,318);g.lineTo(274,318);g.lineTo(274,274);g.lineTo(212,274);g.stroke();g.globalAlpha=1; // large intestine
  g.strokeStyle='#e8b04b';g.lineWidth=6;g.beginPath();for(var i=0;i<=40;i++){var px=218+i*1.05,py=286+Math.sin(i*.9)*7+(i%8<4?0:10)*0+ (i>20?14:0);i?g.lineTo(px,py):g.moveTo(px,py)}g.stroke(); // small intestine
  // kidneys, ureters, bladder
  g.strokeStyle='#caa27f';g.lineWidth=2.5;g.beginPath();g.moveTo(213,262);g.quadraticCurveTo(200,300,236,326);g.moveTo(267,262);g.quadraticCurveTo(280,300,244,326);g.stroke();
  [[205,246,-.25],[275,246,.25]].forEach(function(k){g.save();g.translate(k[0],k[1]);g.rotate(k[2]);g.fillStyle='#9a4a3c';g.strokeStyle='#6f3328';g.lineWidth=1.5;g.beginPath();g.ellipse(0,0,10,17,0,0,7);g.fill();g.stroke();g.fillStyle='#f5d1ba';g.beginPath();g.ellipse(k[2]<0?6:-6,0,3,6,0,0,7);g.fill();g.restore()});
  g.fillStyle='#f0d56a';g.strokeStyle='#b99b2a';g.lineWidth=1.5;g.beginPath();g.arc(240,330,9+(act>3?0:0),0,7);g.fill();g.stroke();
  // lungs (breathing) + heart
  var k=1+br*0.035;lung(g,-1,k);lung(g,1,k);
  vessel(g,[[236,185],[212,168]],BLUE,3);vessel(g,[[200,176],[230,198]],RED,3);vessel(g,[[256,185],[270,168]],BLUE,3);vessel(g,[[282,176],[256,198]],RED,3);
  g.save();g.translate(244,198);g.scale(hb*1.1,hb*1.1);
  g.beginPath();g.moveTo(0,16);g.bezierCurveTo(-30,-4,-16,-28,0,-12);g.bezierCurveTo(16,-28,30,-4,0,16);g.closePath();g.fillStyle='#c8283c';g.fill();
  g.save();g.clip();g.fillStyle='#4a6fd0';g.fillRect(-40,-40,40,80);g.restore();g.strokeStyle='#7b1626';g.lineWidth=1.2;g.stroke();g.restore();
  // systemic circulation
  var art=[[252,212],[257,262],[257,304],[300,322],[390,302],[420,272]],vein=[[420,306],[392,338],[300,346],[228,318],[226,262],[232,212]];
  vessel(g,art,RED,5);vessel(g,vein,BLUE,5);
  vessel(g,[[420,272],[446,276],[450,290]],RED,3.5);vessel(g,[[450,290],[446,302],[420,306]],BLUE,3.5);
  // zoom link
  g.setLineDash([4,4]);g.strokeStyle='#8aa0b8';g.lineWidth=1.2;g.beginPath();g.arc(300,322,12,0,7);g.moveTo(311,317);g.lineTo(436,214);g.moveTo(309,331);g.lineTo(436,350);g.stroke();g.setLineDash([]);
  // body cell
  var cx=506,cy=282;
  g.fillStyle='#e9f5ee';g.strokeStyle=m.lactic?'#dc143c':'#13875b';g.lineWidth=3;g.beginPath();g.ellipse(cx,cy,78,74,0,0,7);g.fill();g.stroke();
  g.fillStyle='#cfdde8';g.strokeStyle='#7c93a8';g.lineWidth=1.5;g.beginPath();g.ellipse(cx+24,cy-34,20,18,0,0,7);g.fill();g.stroke();
  txt(g,'nucleus',cx+24,cy-30,'#4d647a',9,'center');
  mito(g,cx-18,cy+6,-.3,frac);mito(g,cx+22,cy+38,.35,frac);mito(g,cx-30,cy-26,.25,frac);
  txt(g,'Body cell',cx,cy-52,'#13875b',13,'center');
  txt(g,'mitochondria',cx+4,cy+62,'#8a5a14',10,'center');
  txt(g,fmt(m.aer)+' W released',cx,cy+78+8,m.lactic?'#dc143c':'#0d5c3e',12,'center');
  if(m.lactic)txt(g,'lactic acid → cramps',cx,cy+100,'#dc143c',11,'center');
  // moving particles
  if(!RM){
    particles(g,[[240,40],[240,128]],t*.7,'#1f74d6',Math.max(3,Math.round(o2/5)),3);
    particles(g,[[240,128],[240,40]],t*.7+.5,'#9aa7b6',4,3);
    particles(g,art,sp,PR,Math.max(3,Math.round(m.o2L/6)),3.8);
    particles(g,vein,sp+.5,'#33406b',Math.max(3,Math.round(m.co2L/6)),3.4);
    if(food>0)particles(g,[[240,262],[236,290],[257,300]],t*.4,'#f2a900',Math.max(2,Math.round(food/20)),3);
    particles(g,[[213,262],[200,300],[236,326]],t*.25,'#c9a227',2,2.5);
  }
  // inputs & outputs
  arrow(g,78,26,222,52,'#1f74d6',2+o2/8);txt(g,'O₂ in ('+o2+'%)',20,20,'#1f74d6',12);
  arrow(g,258,50,372,28,'#63758b',3);txt(g,'CO₂ + H₂O out',376,32,'#63758b',12);
  arrow(g,78,96,222,66,'#b7791f',2+food/25);txt(g,'Food: '+food+' g/h',20,92,'#8a5a14',12);
  arrow(g,240,340,240,392,'#8b4b3b',2.5);txt(g,'Urea → urine',250,392,'#8b4b3b',12);
  // organ labels
  lead(g,150,150,182,150,'Lungs','right');lead(g,330,200,262,200,'Heart','left');
  lead(g,150,232,205,238,'Stomach','right');lead(g,150,290,208,290,'Intestines','right');
  lead(g,336,244,285,246,'Kidneys','left');lead(g,336,332,250,330,'Bladder','left');
  // legend & energy bar
  g.fillStyle=RED;g.beginPath();g.arc(430,380,5,0,7);g.fill();txt(g,'O₂-rich blood',440,384,'#44566c',11);
  g.fillStyle=BLUE;g.beginPath();g.arc(430,398,5,0,7);g.fill();txt(g,'CO₂-rich blood',440,402,'#44566c',11);
  var bx=20,by=345,bw=130;txt(g,'Energy met',bx,by-8,'#002147',12);rr(g,bx,by,bw,14,7,'#e2e8f0',null);
  rr(g,bx,by,Math.max(8,bw*frac),14,7,frac>.98?'#13875b':m.lactic?'#dc143c':'#e6a514',null);
  txt(g,Math.round(frac*100)+'% of '+fmt(m.need)+' W',bx,by+32,'#63758b',12);
  g.restore();
}

var tabs=document.querySelectorAll('[role=tab]');
function show(p){tabs.forEach(function(b){var on=b.dataset.page===p;b.setAttribute('aria-selected',on);$(b.dataset.page).hidden=!on});frame(performance.now())}
tabs.forEach(function(b,i){b.addEventListener('click',function(){show(b.dataset.page)});b.addEventListener('keydown',function(e){if(e.key==='ArrowRight'||e.key==='ArrowLeft'){var n=tabs[(i+(e.key==='ArrowRight'?1:tabs.length-1))%tabs.length];n.focus();show(n.dataset.page)}})});

function insight(m,food,act,o2){
  if(m.lactic)return 'Oxygen at '+o2+'% cannot support '+fmt(m.need)+' W of activity. Muscle cells switch to <strong>anaerobic respiration</strong>: glucose → lactic acid + a little energy. Breathing ('+m.breaths+'/min) and heart rate rise to repay the oxygen debt.';
  if(m.deficit>1)return 'Food intake is too low for this activity, so energy falls short. Without <strong>nutrition</strong> there is no glucose to respire – the body starts breaking down stored fat and proteins, which cannot last.';
  if(o2<16)return 'Thin air ('+o2+'% O₂) lowers blood oxygen saturation to about '+Math.round(satOf(o2)*100)+'%. Breathing ('+m.breaths+'/min) and heart rate ('+m.heart+' bpm) rise to compensate, and the blood leaving the lungs is darker. At rest this is enough; with hard activity the supply (max '+fmt(m.o2cap)+' W) falls below the need and muscles switch to <strong>anaerobic respiration</strong>.';
  if(food===0)return 'No food is eaten, yet the body still needs ~80 W just to stay alive (maintenance). It draws on <strong>stored food</strong> – showing that nutrition must continue.';
  if(act===1)return 'Even while <strong>resting or asleep</strong>, cells respire: glucose + O₂ → CO₂ + H₂O + energy. Breathing, heartbeat and kidney filtering never stop – these are <strong>life processes</strong> that maintain the body.';
  return 'Activity raises energy demand to '+fmt(m.need)+' W. Cells oxidise more glucose, so <strong>transport</strong> (heart, blood) speeds up to deliver O₂ and remove CO₂, and <strong>excretion</strong> removes extra wastes like CO₂ and urea.';
}
function update(){
  var food=v('x'),act=v('y'),o2=v('z'),m=model(food,act,o2);
  set('xout',food+' g/h');set('yout',act+' · '+ACT[act-1]);set('zout',o2+' %');
  set('r1',fmt(m.need)+' W');set('r2',fmt(m.aer)+' W');set('r3',fmt(m.o2L,1)+' / '+fmt(m.co2L,1)+' L/h');set('r4',m.breaths+' /min');set('r5',m.heart+' bpm');set('state',m.state);extra(m,o2);
  $('equation').innerHTML='Glucose + O₂ → CO₂ + H₂O + Energy<br><span style="font-weight:600;font-size:.85em">'+fmt(m.aer/4.44,1)+' g/h glucose respired · urea ≈ '+m.urea+' g/h</span>';
  set('caption',m.state+' · '+fmt(m.aer)+' of '+fmt(m.need)+' W');
  $('insight').innerHTML=insight(m,food,act,o2);
}
function iupdate(){var a=v('ix'),o=v('iy');set('ixout',a+' · '+ACT[a-1]);set('iyout',o+' %')}
['x','y','z'].forEach(function(id){$(id).addEventListener('input',function(){update();if(RM)frame(0)})});
['ix','iy'].forEach(function(id){$(id).addEventListener('input',function(){iupdate();if(RM)frame(0)})});
var trials=[];
$('record').addEventListener('click',function(){var a=v('ix'),o=v('iy'),m=model(60,a,o);
  trials.push([trials.length+1,ACT[a-1],o,fmt(m.need),m.breaths,fmt(m.co2L,1),m.lactic?'Yes':'No']);
  $('trials').innerHTML=trials.map(function(r){return '<tr>'+r.map(function(c){return '<td>'+c+'</td>'}).join('')+'</tr>'}).join('');
  var fb='Trial '+trials.length+' recorded.';
  if(trials.length>1){var p=trials[trials.length-2],q=trials[trials.length-1];fb+=q[4]>p[4]?' Breathing rose – more O₂ needed for more respiration.':q[4]<p[4]?' Breathing fell – less energy demand.':' Breathing unchanged.'}
  if(m.lactic)fb+=' Low O₂: anaerobic respiration began.';set('feedback',fb)});
$('clear').addEventListener('click',function(){trials=[];$('trials').innerHTML='<tr><td colspan="7">No readings yet</td></tr>';set('feedback','Run a trial to begin.')});
function frame(ts){var t=RM?0:ts/1000;
  if(!$('explore').hidden)draw($('model'),model(v('x'),v('y'),v('z')),v('x'),v('y'),v('z'),t,'Life processes in the body');
  else draw($('investigation'),model(60,v('ix'),v('iy')),60,v('ix'),v('iy'),t,'Investigation: activity & oxygen');}
function loop(ts){sample(ts);trace();frame(ts);requestAnimationFrame(loop)}
window.addEventListener('resize',function(){frame(performance.now())});

var hist=[],lastS=0;
function sample(ts){if(ts-lastS<120)return;lastS=ts;var m=model(v('x'),v('y'),v('z'));hist.push([m.need,m.aer]);if(hist.length>120)hist.shift()}
function trace(){var c=$('trace');if(!c||!c.offsetParent||hist.length<2)return;var d=Math.min(devicePixelRatio||1,2),w=c.clientWidth,h=c.clientHeight;
 if(c.width!==Math.round(w*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
 var g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
 var X=function(i){return i/119*w},Y=function(p){return h-6-(h-12)*p/520},n=hist.length,o=119-n+1;
 g.fillStyle='#f7f9fc';g.fillRect(0,0,w,h);
 g.beginPath();hist.forEach(function(p,i){i?g.lineTo(X(i+o),Y(p[0])):g.moveTo(X(i+o),Y(p[0]))});
 for(var i=n-1;i>=0;i--)g.lineTo(X(i+o),Y(hist[i][1]));g.closePath();g.fillStyle='#dc143c44';g.fill();
 [[1,'#13875b',[],3],[0,'#002147',[6,4],2]].forEach(function(s){g.beginPath();g.strokeStyle=s[1];g.lineWidth=s[3];g.setLineDash(s[2]);hist.forEach(function(p,i){i?g.lineTo(X(i+o),Y(p[s[0]])):g.moveTo(X(i+o),Y(p[s[0]]))});g.stroke()});g.setLineDash([])}
$('presets').addEventListener('click',function(e){var b=e.target.closest('[data-p]');if(!b)return;var p=b.dataset.p.split(',');
 ['x','y','z'].forEach(function(id,i){$(id).value=p[i];$(id).dispatchEvent(new Event('input'))});hist=[]});
function prog(){var A=trials.map(function(r){return ACT.indexOf(r[1])+1}),O=trials.map(function(r){return +r[2]});
 var ck=[['Record at least 3 trials',trials.length>=3],['Test a hard activity (level 4 or 5)',A.some(function(a){return a>=4})],['Test low oxygen (12% or less)',O.some(function(o){return o<=12})],['See lactic acid appear (anaerobic respiration)',trials.some(function(r){return r[6]==='Yes'})]];
 var done=ck.every(function(c){return c[1]});
 $('progress').innerHTML=ck.map(function(c){return '<p style="margin:4px 0;color:'+(c[1]?'#13875b':'#63758b')+'">'+(c[1]?'✅ ':'⬜ ')+c[0]+'</p>'}).join('')+'<p style="margin-top:8px;font-weight:800;color:'+(done?'#13875b':'#002147')+'">'+(done?'🏅 Badge earned!':'Keep investigating to earn it.')+'</p>'}
$('record').addEventListener('click',prog);$('clear').addEventListener('click',prog);prog();
var BD=window.BADGE_DOC,bf=$('bf');(document.querySelector('[data-page=badge]')||{addEventListener:function(){}}).addEventListener('click',function(){if(!bf.srcdoc)bf.srcdoc=BD});
function satOf(o2){var P=Math.max(8,o2/100*713-50),k=Math.pow(P,2.7);return k/(k+Math.pow(26.6,2.7))}
function lh(a,b,t){function c(s){return Math.round((a>>s&255)+((b>>s&255)-(a>>s&255))*t)}return(c(16)<<16)|(c(8)<<8)|c(0)}
function extra(m,o2){var s=satOf(o2),e=$('r6');if(!e)return;e.textContent=Math.round(s*100)+' %';e.style.color=s<.9?'#dc143c':'';set('r7',fmt(m.o2cap)+' W')}
var M3=true,sel=-1,drag=false,interacted=false,rotY=0,zoom=2.3,gl=null,PINFO=[];
function initGL(){try{
 var B=window.BODY,cv=$('c3'),R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio||1,2));
 var sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.05,20),root=new THREE.Group();sc.add(root);root.position.y=-1.12;
 sc.add(new THREE.HemisphereLight(0xffffff,0x8899bb,.9));var dl=new THREE.DirectionalLight(0xffffff,1);dl.position.set(1,2,3);sc.add(dl);var d2=new THREE.DirectionalLight(0x9db8ff,.4);d2.position.set(-2,0,-2);sc.add(d2);
 var CF={lungs:[0xf2a0b4,.55],airways:[0xe9b7c2,1],heart:[0xc43a4a,1],arteries:[0xd9304a,1],veins:[0x3f63d6,1],liver:[0x8b3a2a,1],stomach:[0xe9a58f,1],oesophagus:[0xe7b0a0,1],small_int:[0xe8b04b,1],large_int:[0xc98a3b,1],kidneys:[0x9a4a3c,1]};
 var SC={lungs:0xd6416a,heart:0xe0102e,arteries:0xff1030,veins:0x1040ff,liver:0x7a2412,stomach:0xe0704f,oesophagus:0xd9704f,small_int:0xe09a10,large_int:0xb8740f,kidneys:0xc0301a,airways:0xd6416a};
 var G={},dc=function(b){var s=atob(b),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer};
 Object.keys(B.g).forEach(function(k){var grp=new THREE.Group(),mt=new THREE.MeshStandardMaterial({color:CF[k][0],roughness:.55,metalness:0,side:THREE.DoubleSide,transparent:CF[k][1]<1,opacity:CF[k][1],depthWrite:CF[k][1]>=1}),lo=[9,9,9],hi=[-9,-9,-9],pts=[];
  B.g[k].forEach(function(P){var q=new Int16Array(dc(P[0])),n=P[2],f=new Float32Array(n*3);for(var i=0;i<n*3;i++){f[i]=q[i]/32767*B.ext+B.ctr[i%3]}
   for(i=0;i<n;i++)for(var a=0;a<3;a++){lo[a]=Math.min(lo[a],f[i*3+a]);hi[a]=Math.max(hi[a],f[i*3+a])}
   var ib=dc(P[1]),ix=n<65535?new Uint16Array(ib):new Uint32Array(ib),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(f,3));g.setIndex(new THREE.BufferAttribute(ix,1));
   if(k!=='arteries'&&k!=='veins')g.computeVertexNormals();else g.computeVertexNormals();pts.push([g,f]);});
  var c=[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(lo[2]+hi[2])/2];pts.forEach(function(p){p[0].translate(-c[0],-c[1],-c[2]);grp.add(new THREE.Mesh(p[0],mt))});grp.position.set(c[0],c[1],c[2]);root.add(grp);G[k]={g:grp,m:mt,c:c}});
 var cvs=document.createElement('canvas');cvs.width=cvs.height=32;var cx=cvs.getContext('2d'),rg=cx.createRadialGradient(16,16,2,16,16,15);rg.addColorStop(0,'#fff');rg.addColorStop(.6,'#fff');rg.addColorStop(1,'rgba(255,255,255,0)');cx.fillStyle=rg;cx.fillRect(0,0,32,32);var tex=new THREE.CanvasTexture(cvs);
 var PT={};['arteries','veins'].forEach(function(k){var ps=(B.paths[k]||[]).map(function(b){var q=new Int16Array(dc(b)),n=q.length/3,a=new Float32Array(q.length),cum=[0],i;for(i=0;i<q.length;i++)a[i]=q[i]/32767*B.ext+B.ctr[i%3];for(i=1;i<n;i++){var dx=a[i*3]-a[i*3-3],dy=a[i*3+1]-a[i*3-2],dz=a[i*3+2]-a[i*3-1];cum.push(cum[i-1]+Math.sqrt(dx*dx+dy*dy+dz*dz))}return{a:a,n:n,cum:cum,L:cum[n-1]}}).filter(function(p){return p.L>.03}),
  tot=ps.reduce(function(s,p){return s+p.L},0),N=k==='arteries'?1500:1100,pr=[],i;
  for(i=0;i<N;i++){var r=Math.random()*tot,j=0;while(j<ps.length-1&&r>ps[j].L){r-=ps[j].L;j++}pr.push({p:ps[j],u:Math.random(),s:.7+Math.random()*.6})}
  var geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3));
  var pm=new THREE.PointsMaterial({color:k==='arteries'?0xff2a40:0x3a62ff,size:.016,map:tex,alphaTest:.05,sizeAttenuation:true,transparent:true,opacity:.95,depthWrite:false}),pts=new THREE.Points(geo,pm);pts.frustumCulled=false;root.add(pts);PT[k]={pr:pr,geo:geo,pts:pts,pm:pm,N:N}});
 // anchors for pins (world coords inside root)
 function mean(k,f){var s=[0,0,0],n=0;G[k].g.children.forEach(function(me){var a=me.geometry.attributes.position.array,o=G[k].c;for(var i=0;i<a.length;i+=3){var p=[a[i]+o[0],a[i+1]+o[1],a[i+2]+o[2]];if(f(p)){s[0]+=p[0];s[1]+=p[1];s[2]+=p[2];n++}}});return n?[s[0]/n,s[1]/n,s[2]/n]:G[k].c}
 var an={arteries:mean('arteries',function(p){return p[1]>1.0&&p[1]<1.2&&p[0]>.02}),veins:mean('veins',function(p){return p[1]>1.0&&p[1]<1.2&&p[0]<-.03})};
 PINFO=[['Lungs','lungs',[G.lungs.c[0]-.075,G.lungs.c[1]+.04,G.lungs.c[2]+.02],function(m,o2){return '<b>Respiration (gas exchange).</b> Breathing '+m.breaths+'/min brings in O₂ ('+o2+'% in air) and removes CO₂. Blood O₂ saturation ≈ '+Math.round(satOf(o2)*100)+'%. About '+fmt(m.o2L,1)+' L/h of O₂ is used.'}],
  ['Heart','heart',G.heart.c,function(m){return '<b>Transport.</b> Beating '+m.heart+' times/min pumps O₂-rich blood (red) to cells and brings CO₂-rich blood (blue) back. Left side = oxygenated, right side = deoxygenated.'}],
  ['Arteries','arteries',an.arteries,function(m){return '<b>Transport.</b> Thick-walled arteries carry O₂-rich blood and glucose away from the heart to every cell – faster and stronger at higher activity.'}],
  ['Veins','veins',an.veins,function(m){return '<b>Transport.</b> Veins return CO₂-rich blood with wastes (urea) to the heart, lungs and kidneys. They have valves to prevent backflow.'}],
  ['Stomach & food pipe','stomach',G.stomach.c,function(m,o2,f){return '<b>Nutrition.</b> Food ('+f+' g/h of glucose here) is swallowed down the food pipe and digested in the stomach.'}],
  ['Liver','liver',G.liver.c,function(m){return '<b>Nutrition / excretion.</b> Stores glucose as glycogen and converts harmful ammonia to urea (≈ '+m.urea+' g/h) for the kidneys.'}],
  ['Small intestine','small_int',G.small_int.c,function(m,o2,f){return '<b>Nutrition.</b> Digestion finishes here and glucose is absorbed into the blood through villi: '+f+' g/h entering the blood.'}],
  ['Large intestine','large_int',G.large_int.c,function(){return '<b>Nutrition.</b> Absorbs water; undigested food leaves the body as faeces (egestion – not excretion).'}],
  ['Kidneys','kidneys',[G.kidneys.c[0]-.05,G.kidneys.c[1]+.035,G.kidneys.c[2]],function(m){return '<b>Excretion.</b> Filter urea and extra water from the blood to make urine (≈ '+m.urea+' g/h urea).'}]];
 $('pins').innerHTML=PINFO.map(function(p,i){return '<button data-i="'+i+'" aria-label="'+p[0]+'">'+(i+1)+'</button>'}).join('');
 var IO=[['o2',[0,1.615,.08],'L','#1f74d6'],['food',[0,1.565,.075],'L','#b7791f'],['co2',[.01,1.59,.075],'R','#63758b'],['urea',[0,.9,.02],'R','#8b4b3b']];
 $('labs').innerHTML=PINFO.map(function(p,i){return '<button class="lb" data-i="'+i+'">'+p[0]+'</button>'}).join('')+IO.map(function(o){return '<div class="io" style="color:'+o[3]+'"></div>'}).join('');
 $('labs').addEventListener('click',function(e){var b=e.target.closest('[data-i]');if(!b)return;sel=sel===+b.dataset.i?-1:+b.dataset.i;interacted=true});
 $('pins').addEventListener('click',function(e){var b=e.target.closest('[data-i]');if(!b)return;sel=sel===+b.dataset.i?-1:+b.dataset.i;interacted=true});
 document.querySelectorAll('#layers input').forEach(function(cb){cb.addEventListener('change',function(){cb.dataset.g.split(',').forEach(function(k){G[k].g.visible=cb.checked})})});
 cv.addEventListener('pointerdown',function(e){drag=true;interacted=true;cv.setPointerCapture(e.pointerId);cv._x=e.clientX});
 cv.addEventListener('pointermove',function(e){if(drag){rotY+=(e.clientX-cv._x)*.01;cv._x=e.clientX}});
 ['pointerup','pointercancel'].forEach(function(n){cv.addEventListener(n,function(){drag=false})});
 cv.addEventListener('wheel',function(e){e.preventDefault();zoom=Math.max(.6,Math.min(4,zoom*(1+e.deltaY*.001)))},{passive:false});
 $('zi').onclick=function(){zoom=Math.max(.6,zoom*.8)};$('zo').onclick=function(){zoom=Math.min(4,zoom*1.25)};
 gl={IO:IO,CF:CF,SC:SC,PT:PT,R:R,sc:sc,cam:cam,root:root,G:G,cv:cv};
}catch(err){console.warn('3D unavailable',err);M3=false;setMode(false)}}
function setMode(on){M3=on&&!!(gl||window.BODY&&!gl&&on);$('v3').hidden=!M3;$('t3').setAttribute('aria-pressed',M3);$('t2').setAttribute('aria-pressed',!M3);if(M3&&!gl)initGL()}
$('t3').onclick=function(){setMode(true)};$('t2').onclick=function(){setMode(false)};
var tmp=null;
function l3(ts){requestAnimationFrame(l3);if(!M3||!gl||!on3())return;
 var R=gl.R,cv=gl.cv,w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;if(cv._w!==w||cv._h!==h){R.setSize(w,h,false);gl.cam.aspect=w/h;gl.cam.updateProjectionMatrix();cv._w=w;cv._h=h}
 var t=RM?0:ts/1000,_p3=P3(),food=_p3[0],act=_p3[1],o2=_p3[2],m=model(food,act,o2),G=gl.G,TP=Math.PI*2;
 if(!interacted&&!RM)rotY=Math.sin(t*.25)*.5;gl.root.rotation.y=rotY;gl.cam.position.set(0,.12,zoom*1.3);gl.cam.lookAt(0,.05,0);
 var hp=Math.sin(t*m.heart/60*TP),beat=RM?.5:Math.pow(Math.max(0,hp),2),br=RM?0:Math.sin(t*m.breaths/60*TP),k=Math.min(1,.35+act*.13),
  hl=sel>=0?PINFO[sel][1]:'';
 function em(g,r,gg,b,i){var c=G[g].m.emissive;c.setRGB(r*i,gg*i,b*i)}
 G.heart.g.scale.setScalar(1+.09*beat);em('heart',.9,.1,.1,.25+.6*beat);
 var amp=.035*(1+Math.max(0,21-o2)/6),sat=satOf(o2),ds=1-Math.max(0,Math.min(1,(sat-.35)/.62));G.lungs.g.scale.setScalar(1+amp*br);G.airways.g.scale.setScalar(1+amp*br);gl.CF.arteries[0]=lh(0xd9304a,0x5a1840,ds);gl.PT.arteries.pm.color.setHex(lh(0xff2a40,0x6a1a50,ds));em('lungs',.15,.45,1,(.12+.14*(br*.5+.5))*o2/21);
 em('arteries',1,.12,.15,(.15+.9*beat)*k);em('veins',.2,.35,1,(.12+.35*(.5+.5*Math.sin(t*m.heart/60*TP-1.6)))*k);
 var fe=Math.min(1,food/80)*(.35+.2*Math.sin(t*2));['stomach','oesophagus','small_int','large_int'].forEach(function(g){em(g,1,.65,.1,fe)});
 em('liver',.9,.5,.1,.08+.25*Math.min(1,m.need/420));em('kidneys',1,.85,.1,.12+.45*Math.min(1,m.need/420));
var CF=gl.CF,SCc=gl.SC,vs=function(g){return g==='arteries'||g==='veins'};
 Object.keys(G).forEach(function(g){var mt=G[g].m,on=g===hl||(hl==='airways'&&g==='lungs')||(hl==='lungs'&&g==='airways'),op=hl?(on?(g==='lungs'?.9:1):(vs(g)?.35:.15)):CF[g][1];
  mt.color.setHex(on?SCc[g]:CF[g][0]);mt.opacity=op;mt.transparent=op<.99;mt.depthWrite=op>=.99});
 if(hl){G[hl].m.emissive.setHex(SCc[hl]).multiplyScalar(.28+.1*Math.sin(t*5))}
 var dt=Math.min(.05,t-(l3.t||t));l3.t=t;
 ['arteries','veins'].forEach(function(k){var P=gl.PT[k],cnt=Math.floor(P.N*Math.min(1,.45+.14*act)),sp=k==='arteries'?(.09+.06*act)*(.5+1.4*beat):(.07+.045*act),a=P.geo.attributes.position.array,i;
  P.pts.visible=G[k].g.visible;P.pm.size=(hl===k||hl==='heart')?.024:.016;P.geo.setDrawRange(0,cnt);
  for(i=0;i<cnt;i++){var q=P.pr[i],p=q.p;q.u=(q.u+dt*sp*q.s/p.L)%1;var d=q.u*p.L,j=1;while(j<p.n-1&&p.cum[j]<d)j++;var f=(d-p.cum[j-1])/(p.cum[j]-p.cum[j-1]+1e-9),A=(j-1)*3,Bq=j*3;
   a[i*3]=p.a[A]+(p.a[Bq]-p.a[A])*f;a[i*3+1]=p.a[A+1]+(p.a[Bq+1]-p.a[A+1])*f;a[i*3+2]=p.a[A+2]+(p.a[Bq+2]-p.a[A+2])*f}
  P.geo.attributes.position.needsUpdate=true});
 gl.root.updateMatrixWorld(true);R.render(gl.sc,gl.cam);
 var bs=$('pins').children,labs=$('labs').children,tv=new THREE.Vector3(),it=[],NP=PINFO.length;
 function pj(q){tv.set(q[0],q[1],q[2]);gl.root.localToWorld(tv);tv.project(gl.cam);return[(tv.x+1)/2*w,(1-tv.y)/2*h]}
 PINFO.forEach(function(p,i){var s=pj(p[2]);bs[i].style.left=s[0]+'px';bs[i].style.top=s[1]+'px';bs[i].classList.toggle('on',i===sel);labs[i].classList.toggle('on',i===sel);it.push({el:labs[i],x:s[0],y:s[1],side:s[0]<w/2?'L':'R',col:i===sel?'#dc143c':'#6b7f95',io:0})});
 var IT=['O₂ in ('+o2+'%) · blood '+Math.round(sat*100)+'%','Food: '+food+' g/h','CO₂ + H₂O out','Urea → urine'];
 gl.IO.forEach(function(o,j){var s=pj(o[1]),el=labs[NP+j];el.textContent=IT[j];it.push({el:el,x:s[0],y:s[1],side:o[2],col:o[3],io:j+1})});
 var svg='';['L','R'].forEach(function(sd){var L=it.filter(function(q){return q.side===sd}).sort(function(a,b){return a.y-b.y}),y=64;
  L.forEach(function(q){q.ty=Math.max(q.y,y);y=q.ty+27});var ov=y-(h-58-(sd==='R'?CELL_RES:0));if(ov>0)for(var k=L.length-1;k>=0;k--){var mx=k===L.length-1?h-72-(sd==='R'?CELL_RES:0):L[k+1].ty-27;L[k].ty=Math.min(L[k].ty,mx)}
  L.forEach(function(q){var el=q.el,ew=el.offsetWidth;el.style.top=(q.ty-12)+'px';el.style.left=sd==='L'?'10px':'auto';el.style.right=sd==='R'?'10px':'auto';
   var x0=sd==='L'?10+ew+3:w-10-ew-3,y0=q.ty,x1=q.x,y1=q.y,out=q.io===3||q.io===4,ax=out?x0:x1,ay=out?y0:y1,bx=out?x1:x0,by=out?y1:y0;
   svg+='<line x1="'+x0+'" y1="'+y0+'" x2="'+x1+'" y2="'+y1+'" stroke="'+q.col+'" stroke-width="'+(q.io?2.2:1.2)+'" opacity=".85"/>';
   if(q.io){var ang=Math.atan2(y1-y0,x1-x0)+(out?Math.PI:0),tx=out?x0:x1,ty2=out?y0:y1;if(out){ang=Math.atan2(y1-y0,x1-x0);tx=x1;ty2=y1;}
    var s2=9;svg+='<polygon fill="'+q.col+'" points="'+tx+','+ty2+' '+(tx-s2*Math.cos(ang-.45))+','+(ty2-s2*Math.sin(ang-.45))+' '+(tx-s2*Math.cos(ang+.45))+','+(ty2-s2*Math.sin(ang+.45))+'"/>'}
   else svg+='<circle cx="'+x1+'" cy="'+y1+'" r="3" fill="'+q.col+'"/>'})});
 $('lsvg').innerHTML=svg;
 $('pinfo').innerHTML=sel>=0?'<b style="color:#dc143c">'+(sel+1)+'. '+PINFO[sel][0]+'</b> — '+PINFO[sel][3](m,o2,food):'Tap a label to learn what each part does. Drag to rotate · + / − to zoom. <span style="color:#d63a4f">● O₂-rich blood</span> <span style="color:#4a6fd0">● CO₂-rich blood</span>'}
/* ---- 3D body cell: zoom-in from the arteries, as in the 2D diagram ---- */
var CEL=null,cellBig=false,CELL_RES=0;
function initCell(){if(CEL||!window.CELL||!window.THREE)return;try{
 var C=window.CELL,cv=$('cc'),R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio||1,2));
 var sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(32,1,.05,30),root=new THREE.Group(),spin=new THREE.Group();spin.add(root);sc.add(spin);
 sc.add(new THREE.HemisphereLight(0xffffff,0x7f8aa6,1.1));var dl=new THREE.DirectionalLight(0xffffff,1.6);dl.position.set(1.5,3,2.5);sc.add(dl);var d2=new THREE.DirectionalLight(0xffe6d0,.5);d2.position.set(-2,1,-1);sc.add(d2);
 var dc=function(b){var s=atob(b),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer};
 var K={},mats=[];
 C.parts.forEach(function(P){var q=new Int16Array(dc(P.p)),n=P.n,f=new Float32Array(n*3),i;for(i=0;i<n*3;i++)f[i]=q[i]/32767*C.ext;
  var ib=dc(P.i),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(f,3));g.setIndex(new THREE.BufferAttribute(n<65535?new Uint16Array(ib):new Uint32Array(ib),1));g.computeVertexNormals();
  var mt=new THREE.MeshStandardMaterial({color:P.c,roughness:P.r,metalness:0,side:THREE.DoubleSide}),me=new THREE.Mesh(g,mt);root.add(me);mats.push(mt);
  var top=0;for(i=1;i<n;i++)if(f[i*3+1]>f[top*3+1])top=i;var ce=[f[top*3],f[top*3+1],f[top*3+2]];
  (K[P.k]=K[P.k]||{m:[],c:[]}).m.push(mt);K[P.k].c.push(ce)});
 // the model is cut open on top (y≈0.28): look down into it
 root.rotation.x=0;root.position.y=.25;
 function ctr(k){var a=K[k]?K[k].c:null;if(!a)return null;var b=a.reduce(function(p,c){return c[1]>p[1]?c:p});return[b[0],b[1]+.25,b[2]]}
 var LB=[['Nucleus','Core'],['Mitochondrion','MITOH'],['Golgi apparatus','GojB'],['Rough ER','Retic'],['Smooth ER','Smooth Re'],['Lysosome','Lyb'],['Cell membrane','Base']].map(function(l){return[l[0],ctr(l[1]),l[1]]}).filter(function(l){return l[1]});
 $('clabs').innerHTML=LB.map(function(l){return '<span>'+l[0]+'</span>'}).join('');
 // drag to rotate the cell; a click without drag toggles zoom
 var box=$('cellbox'),dn=null,rot=0;
 box.addEventListener('pointerdown',function(e){dn={x:e.clientX,y:e.clientY,r:rot,moved:false};box.setPointerCapture(e.pointerId)});
 box.addEventListener('pointermove',function(e){if(!dn)return;var dx=e.clientX-dn.x;if(Math.abs(dx)>4||Math.abs(e.clientY-dn.y)>4)dn.moved=true;if(cellBig&&dn.moved){rot=dn.r+dx*.01;CEL.user=true}});
 box.addEventListener('pointerup',function(){if(dn&&!dn.moved)toggleCell();dn=null});
 box.addEventListener('pointercancel',function(){dn=null});
 box.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();toggleCell()}else if(e.key==='Escape'&&cellBig)toggleCell()});
 CEL={R:R,sc:sc,cam:cam,root:root,spin:spin,K:K,LB:LB,cv:cv,get rot(){return rot},set rot(v){rot=v},user:false,anchor:null};
}catch(err){console.warn('3D cell unavailable',err);var b=$('cellbox');if(b)b.hidden=true}}
function toggleCell(){cellBig=!cellBig;var b=$('cellbox');b.classList.toggle('big',cellBig);b.setAttribute('aria-expanded',cellBig);$('chint').textContent=cellBig?'Drag to turn · tap to close':'Tap to zoom in · drag to turn';b.setAttribute('aria-label',cellBig?'Body cell, zoomed in. Drag to rotate, tap to close.':'Body cell. Tap to zoom in.')}
function cellAnchor(){var G=gl.G,s=[0,0,0],n=0;if(!G.arteries)return[0,.6,0];
 G.arteries.g.children.forEach(function(me){var a=me.geometry.attributes.position.array,o=G.arteries.c;for(var i=0;i<a.length;i+=3){var y=a[i+1]+o[1],x=a[i]+o[0];if(y>.5&&y<.68&&x>.03&&x<.14){s[0]+=x;s[1]+=y;s[2]+=a[i+2]+o[2];n++}}});
 return n?[s[0]/n,s[1]/n,s[2]/n]:G.arteries.c}
function lc(ts){requestAnimationFrame(lc);if(!M3||!gl||!on3())return;if(!CEL)initCell();if(!CEL)return;
 var box=$('cellbox');var cv=CEL.cv,w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
 if(cv._w!==w||cv._h!==h){CEL.R.setSize(w,h,false);CEL.cam.aspect=w/h;CEL.cam.updateProjectionMatrix();cv._w=w;cv._h=h}
 var t=RM?0:ts/1000,_p3=P3(),food=_p3[0],act=_p3[1],o2=_p3[2],m=model(food,act,o2),frac=Math.min(1,m.aer/m.need);
 // camera: overview in the small window, closer when zoomed
 var d=cellBig?4.3:3.6;CEL.cam.position.set(0,d*.78,d*.72);CEL.cam.lookAt(0,-.05,0);
 if(!CEL.user&&!RM)CEL.rot=t*.25;CEL.spin.rotation.y=CEL.rot;
 // mitochondria glow with the energy they release; pulse with the heartbeat
 var hp=RM?.5:.5+.5*Math.sin(t*m.heart/60*Math.PI*2),gk=(.25+.75*frac)*(.6+.4*hp);
 ['MITOH','Goj'].forEach(function(k){if(CEL.K[k])CEL.K[k].m.forEach(function(mt){mt.emissive.setRGB(1*gk*.55,.75*gk*.55,.1*gk*.55)})});
 if(CEL.K.Base)CEL.K.Base.m.forEach(function(mt){mt.emissive.setRGB(m.lactic?.35+.15*hp:0,0,0)});
 CEL.R.render(CEL.sc,CEL.cam);
 box.style.borderColor=m.lactic?'#dc143c':'#13875b';
 $('cw').textContent=fmt(m.aer)+' W released'+(m.lactic?' · lactic acid':'');$('cw').style.color=m.lactic?'#dc143c':'#0d5c3e';
 // organelle labels when zoomed
 var ls=$('clabs').children,tv=new THREE.Vector3();CEL.sc.updateMatrixWorld(true);
 CEL.LB.forEach(function(l,i){var el=ls[i];if(!cellBig){el.style.display='none';return}el.style.display='';tv.set(l[1][0],l[1][1],l[1][2]);CEL.spin.localToWorld(tv);tv.project(CEL.cam);
  el.style.left=((tv.x+1)/2*w)+'px';el.style.top=((1-tv.y)/2*h)+'px'});
 // link: a point on the arteries in the body → the cell window (dashed zoom lines + artery/vein into the cell)
 var sv=$('csvg');if(cellBig){sv.innerHTML='';box.style.top='';return}
 if(!CEL.anchor)CEL.anchor=cellAnchor();
 var bc=gl.cv,W=bc.clientWidth,H=bc.clientHeight;tv.set(CEL.anchor[0],CEL.anchor[1],CEL.anchor[2]);gl.root.localToWorld(tv);tv.project(gl.cam);
 var ax=(tv.x+1)/2*W,ay=(1-tv.y)/2*H,bh=box.offsetHeight;box.style.top=Math.max(70,Math.min(H-bh-150,ay-bh*.15))+'px';
 var vr=$('v3').getBoundingClientRect(),br=box.getBoundingClientRect(),cx=br.left-vr.left+br.width/2,cy=br.top-vr.top+br.width/2,r=br.width/2;
 var a1=Math.atan2(ay-cy,ax-cx),sp=.55,p1=[cx+r*Math.cos(a1-sp),cy+r*Math.sin(a1-sp)],p2=[cx+r*Math.cos(a1+sp),cy+r*Math.sin(a1+sp)],off=RM?0:-(t*(14+act*8))%24;
 var art='M'+ax+','+(ay-3)+' Q'+((ax+cx)/2)+','+(ay-30)+' '+(cx-r*.95)+','+(cy-r*.32),vein='M'+(cx-r*.95)+','+(cy+r*.3)+' Q'+((ax+cx)/2)+','+(ay+40)+' '+ax+','+(ay+3);
 sv.innerHTML='<circle cx="'+ax+'" cy="'+ay+'" r="11" fill="none" stroke="#8aa0b8" stroke-width="1.3" stroke-dasharray="4 4"/>'+
  '<line x1="'+ax+'" y1="'+ay+'" x2="'+p1[0]+'" y2="'+p1[1]+'" stroke="#8aa0b8" stroke-width="1.2" stroke-dasharray="4 4"/><line x1="'+ax+'" y1="'+ay+'" x2="'+p2[0]+'" y2="'+p2[1]+'" stroke="#8aa0b8" stroke-width="1.2" stroke-dasharray="4 4"/>'+
  '<path d="'+art+'" fill="none" stroke="#d9304a" stroke-width="4" stroke-linecap="round" opacity=".85"/><path d="'+art+'" fill="none" stroke="#ffd0d6" stroke-width="2" stroke-dasharray="3 9" stroke-dashoffset="'+off+'" stroke-linecap="round"/>'+
  '<path d="'+vein+'" fill="none" stroke="#3f63d6" stroke-width="4" stroke-linecap="round" opacity=".85"/><path d="'+vein+'" fill="none" stroke="#cfd9ff" stroke-width="2" stroke-dasharray="3 9" stroke-dashoffset="'+off+'" stroke-linecap="round"/>';
}
requestAnimationFrame(lc);
/* ---- 3D shared by both tabs: Explore uses its sliders, the investigation uses its own (food fixed at 60 g/h) ---- */
function page3(){return !$('investigate').hidden?'investigate':!$('explore').hidden?'explore':''}
function on3(){return !!page3()}
function P3(){return page3()==='investigate'?[60,v('ix'),v('iy')]:[v('x'),v('y'),v('z')]}
function dock3(){var p=page3();if(!p)return;var vis=$(p).querySelector('.visual');['v3','vt','csvg'].forEach(function(id){var e=$(id);if(e&&e.parentNode!==vis&&id!=='csvg')vis.appendChild(e)})}
tabs.forEach(function(b){b.addEventListener('click',function(){setTimeout(dock3,0)})});
/* ---- blood-flow arrows: arteries point away from the heart, veins back towards it ---- */
var ARW=null;
function initArrows(){var H=gl.G.heart&&gl.G.heart.c;if(!H||!gl.PT)return;ARW={};
 function dd(a,i){var x=a[i*3]-H[0],y=a[i*3+1]-H[1],z=a[i*3+2]-H[2];return x*x+y*y+z*z}
 ['arteries','veins'].forEach(function(k){var P=gl.PT[k];if(!P)return;var seen=[],list=[];
  P.pr.forEach(function(q){if(seen.indexOf(q.p)<0)seen.push(q.p)});
  seen.forEach(function(p){var n=p.n,a=p.a,away=dd(a,n-1)>dd(a,0);
   if((k==='arteries')!==away){for(var i=0,j=n-1;i<j;i++,j--)for(var c=0;c<3;c++){var tm=a[i*3+c];a[i*3+c]=a[j*3+c];a[j*3+c]=tm}
    p.cum=[0];for(i=1;i<n;i++){var dx=a[i*3]-a[i*3-3],dy=a[i*3+1]-a[i*3-2],dz=a[i*3+2]-a[i*3-1];p.cum.push(p.cum[i-1]+Math.sqrt(dx*dx+dy*dy+dz*dz))}}
   if(p.L>.3)for(var s=.12;s<p.L-.05;s+=.34)list.push({p:p,d:s})});
  var geo=new THREE.ConeGeometry(.0065,.021,6),mt=new THREE.MeshBasicMaterial({color:k==='arteries'?0xb3001e:0x1534c8,transparent:true,opacity:.95,depthWrite:false});
  var im=new THREE.InstancedMesh(geo,mt,list.length);im.frustumCulled=false;gl.root.add(im);ARW[k]={im:im,list:list}})}
var _q=new THREE.Quaternion(),_m=new THREE.Matrix4(),_p=new THREE.Vector3(),_d=new THREE.Vector3(),_u=new THREE.Vector3(0,1,0),_s=new THREE.Vector3(1,1,1);
function la(ts){requestAnimationFrame(la);if(!M3||!gl||!on3())return;if(!ARW)initArrows();if(!ARW)return;
 var t=RM?0:ts/1000,act=P3()[1];
 ['arteries','veins'].forEach(function(k){var A=ARW[k];if(!A)return;A.im.visible=gl.G[k].g.visible;var sp=k==='arteries'?.035+.012*act:.025+.008*act;
  A.list.forEach(function(it,i){var p=it.p,d=(it.d+t*sp)%p.L,j=1;while(j<p.n-1&&p.cum[j]<d)j++;var f=(d-p.cum[j-1])/((p.cum[j]-p.cum[j-1])||1),a=p.a,A0=(j-1)*3,B0=j*3;
   _p.set(a[A0]+(a[B0]-a[A0])*f,a[A0+1]+(a[B0+1]-a[A0+1])*f,a[A0+2]+(a[B0+2]-a[A0+2])*f);_d.set(a[B0]-a[A0],a[B0+1]-a[A0+1],a[B0+2]-a[A0+2]).normalize();
   _q.setFromUnitVectors(_u,_d);_m.compose(_p,_q,_s);A.im.setMatrixAt(i,_m)});A.im.instanceMatrix.needsUpdate=true})}
requestAnimationFrame(la);
requestAnimationFrame(l3);setMode(true);
update();iupdate();
if(RM)frame(0);else requestAnimationFrame(loop);
})();
