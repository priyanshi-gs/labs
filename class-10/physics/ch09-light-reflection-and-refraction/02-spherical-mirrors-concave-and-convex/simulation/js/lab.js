(function () {
  'use strict';
  var objectDistance = document.getElementById('objectDistance'), focalLength = document.getElementById('focalLength');
  var trialObject = document.getElementById('trialObject'), trialFocal = document.getElementById('trialFocal');
  var mirrorType = 'concave', trialMirrorType = 'concave', trials = [];
  var fmt = function (n) { return Number.isFinite(n) ? (Math.round(n * 100) / 100).toString() : String.fromCharCode(8734); };
  var show = function (id, value) { document.getElementById(id).textContent = value; };
  function calculate(type, U, F) {
    var u = -U, f = type === 'concave' ? -F : F;
    var v = Math.abs(u - f) < 1e-9 ? Infinity : f * u / (u - f);
    var m = Number.isFinite(v) ? -v / u : Infinity;
    return { u:u, f:f, v:v, m:m, type:!Number.isFinite(v)?'At infinity':v<0?'Real':'Virtual', orientation:!Number.isFinite(m)?'Highly enlarged':m<0?'Inverted':'Upright', size:!Number.isFinite(m)?'Highly enlarged':Math.abs(m)>1.01?'Enlarged':Math.abs(m)<.99?'Diminished':'Same size' };
  }
  function initView(id) {
    var canvas=document.getElementById(id), renderer;
    try { renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:true,alpha:true}); }
    catch(error) { return initFallback(canvas); }
    var scene=new THREE.Scene(); scene.background=new THREE.Color(0xf3f6fa);
    var camera=new THREE.PerspectiveCamera(36,1,.1,100); camera.position.set(-2.8,1.2,10); camera.lookAt(0,0,0);
    scene.add(new THREE.HemisphereLight(0xffffff,0x7c8ba0,2));
    var key=new THREE.DirectionalLight(0xffffff,2); key.position.set(-4,6,8); scene.add(key);
    var fill=new THREE.DirectionalLight(0x8bbcff,.8); fill.position.set(5,2,-4); scene.add(fill);
    var group=new THREE.Group(); scene.add(group);
    var state={yaw:-.12,pitch:.08,zoom:1},drag=null;
    function label(text,color,size) {
      var c=document.createElement('canvas'); c.width=512;c.height=96;var x=c.getContext('2d');
      x.font='700 '+(size||34)+'px system-ui';x.fillStyle=color;x.textAlign='center';x.textBaseline='middle';x.fillText(text,256,48);
      var map=new THREE.CanvasTexture(c);var sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:map,transparent:true,depthTest:false}));sprite.scale.set(1.6,.3,1);group.add(sprite);return sprite;
    }
    function tube(points,color,radius,dash) {
      if(points.length<2)return;
      var curve=new THREE.CatmullRomCurve3(points), material=new THREE.MeshStandardMaterial({color:color,emissive:color,emissiveIntensity:.12});
      if(dash){var samples=curve.getPoints(48);for(var i=0;i<samples.length-1;i+=4){var piece=new THREE.CatmullRomCurve3([samples[i],samples[Math.min(i+2,samples.length-1)]]);group.add(new THREE.Mesh(new THREE.TubeGeometry(piece,2,radius,8,false),material));}return;}
      var mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(16,points.length*8),radius,8,false),material);group.add(mesh);return mesh;
    }
    function arrow(from,to,color,radius) {
      var dir=new THREE.Vector3().subVectors(to,from),length=dir.length();if(length<.001)return;
      var shaftLength=Math.max(.01,length-.16),shaft=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,shaftLength,12),new THREE.MeshStandardMaterial({color:color,emissive:color,emissiveIntensity:.12}));
      shaft.position.copy(from).add(to).multiplyScalar(.5);shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.clone().normalize());group.add(shaft);
      var head=new THREE.Mesh(new THREE.ConeGeometry(radius*2.7,.2,16),shaft.material);head.position.copy(to);head.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());group.add(head);
    }
    function candle(height,waxColor,opacity) {
      var inverted=height<0;height=Math.abs(height);
      var item=new THREE.Group(),transparent=opacity<1;
      var wax=new THREE.MeshPhysicalMaterial({color:waxColor,roughness:.28,clearcoat:.12,transparent:transparent,opacity:opacity,depthWrite:!transparent});
      var profile=[new THREE.Vector2(0,0),new THREE.Vector2(.067,0),new THREE.Vector2(.079,.018),new THREE.Vector2(.081,height*.12),new THREE.Vector2(.078,height*.78),new THREE.Vector2(.08,height*.9),new THREE.Vector2(.084,height*.97),new THREE.Vector2(.077,height),new THREE.Vector2(.058,height+.012),new THREE.Vector2(.025,height+.004),new THREE.Vector2(0,height-.006)];
      item.add(new THREE.Mesh(new THREE.LatheGeometry(profile,32),wax));
      var pool=new THREE.Mesh(new THREE.TorusGeometry(.064,.012,8,32),wax);pool.rotation.x=Math.PI/2;pool.position.y=height-.012;item.add(pool);
      var dripAngles=[.25,2.35,4.45];
      dripAngles.forEach(function(a,index){var length=Math.min([.12,.085,.15][index],height*[.36,.27,.4][index]),drop=new THREE.Mesh(new THREE.SphereGeometry(.022,14,10),wax);drop.scale.set(.8,Math.max(1,length/.044),.8);drop.position.set(Math.cos(a)*.071,height-length*.48,Math.sin(a)*.071);item.add(drop);});
      var wick=new THREE.Mesh(new THREE.CylinderGeometry(.006,.008,.055,10),new THREE.MeshStandardMaterial({color:0x30251d,roughness:.9}));wick.position.y=height+.018;item.add(wick);
      var flameOuterMat=new THREE.MeshBasicMaterial({color:0xff7b19,transparent:transparent,opacity:opacity,depthWrite:false});
      var flameOuter=new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0,0),new THREE.Vector2(.035,.025),new THREE.Vector2(.047,.075),new THREE.Vector2(.039,.13),new THREE.Vector2(.024,.19),new THREE.Vector2(.009,.24),new THREE.Vector2(0,.27)],20),flameOuterMat);flameOuter.position.y=height+.035;item.add(flameOuter);
      var flameInnerMat=new THREE.MeshBasicMaterial({color:0xffe77a,transparent:true,opacity:opacity*.92,depthWrite:false});
      var flameInner=new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0,0),new THREE.Vector2(.022,.025),new THREE.Vector2(.026,.065),new THREE.Vector2(.015,.11),new THREE.Vector2(0,.15)],16),flameInnerMat);flameInner.position.set(0,height+.045,.006);item.add(flameInner);
      var glow=new THREE.PointLight(0xffa13a,opacity*.65,1.1,2);glow.position.set(0,height+.16,.06);item.add(glow);
      if(inverted)item.rotation.x=Math.PI;
      return item;
    }
    function mirrorSurface(type,radius,aperture,depth) {
      var rows=28,cols=18,positions=[],indices=[];
      for(var iy=0;iy<=rows;iy++)for(var iz=0;iz<=cols;iz++){
        var y=-aperture+2*aperture*iy/rows,z=-depth+2*depth*iz/cols,radial=y*y+z*z;
        var root=Math.sqrt(Math.max(.01,radius*radius-radial));
        var x=type==='concave'?radius-root:-radius+root;
        positions.push(x,y,z);
      }
      for(var yy=0;yy<rows;yy++)for(var zz=0;zz<cols;zz++){
        var a=yy*(cols+1)+zz,b=a+cols+1;indices.push(a,b,a+1,b,b+1,a+1);
      }
      var geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();
      var material=new THREE.MeshPhysicalMaterial({color:0xb7ddff,metalness:.04,roughness:.12,transmission:.78,thickness:.24,ior:1.48,clearcoat:.9,clearcoatRoughness:.12,side:THREE.DoubleSide});group.add(new THREE.Mesh(geo,material));
    }
    function render(){var rect=canvas.parentNode.getBoundingClientRect(),w=Math.max(1,rect.width),h=Math.max(1,rect.height);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();camera.position.set(12.5*Math.sin(state.yaw)*Math.cos(state.pitch),12.5*Math.sin(state.pitch),12.5*Math.cos(state.yaw)*Math.cos(state.pitch));camera.position.multiplyScalar(1/state.zoom);camera.lookAt(0,0,0);renderer.render(scene,camera);}
    function update(type,data){while(group.children.length){var child=group.children[0];group.remove(child);child.traverse(function(o){if(o.geometry)o.geometry.dispose();if(o.material){var materials=Array.isArray(o.material)?o.material:[o.material];materials.forEach(function(m){if(m.map)m.map.dispose();m.dispose();});}});}
      var maxDistance=Math.max(Math.abs(data.u),Number.isFinite(data.v)?Math.abs(data.v):Math.abs(data.u),2*Math.abs(data.f),10),s=3/maxDistance;
      var U=-data.u*s,F=data.f*s,V=Number.isFinite(data.v)?data.v*s:0,objHeight=Math.min(.68,Math.max(.18,Math.abs(2*F)*.5)),imgHeight=Number.isFinite(data.m)?Math.max(.12,Math.min(1.5,objHeight*Math.abs(data.m))):1.25;
      var R=Math.max(.3,2*Math.abs(F)),aperture=.82,depth=Math.min(.58,R*.48),axisZ=0,pole=new THREE.Vector3(0,0,axisZ),objectX=-U,imageX=V;
      mirrorSurface(type,R,aperture,depth);
      tube([new THREE.Vector3(-4.4,0,axisZ),new THREE.Vector3(4.4,0,axisZ)],0x718096,.008,false);
      // Principal-axis markers F and C, with text labels placed beside the axis.
      [[F,'F'],[2*F,'C']].forEach(function(p){if(Math.abs(p[0])<4.15){var tick=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.18,10),new THREE.MeshBasicMaterial({color:0x002147}));tick.position.set(-p[0],0,axisZ);group.add(tick);var t=label(p[1],'#002147',30);t.position.set(-p[0],-.23,.12);}});
      var objTip=new THREE.Vector3(objectX,objHeight,axisZ),imageY=data.m<0?-imgHeight:imgHeight;
      var objectCandle=candle(objHeight,0xffe8b0,1);objectCandle.position.set(objectX,0,axisZ);group.add(objectCandle);var objectLabel=label('OBJECT','#b10e30',28);objectLabel.position.set(objectX,objHeight+.4,.12);
      if(Number.isFinite(data.v)){var imageCandle=candle(imageY,0xc8f1d8,data.type==='Virtual' ? .52 : 1);imageCandle.position.set(imageX,0,axisZ);group.add(imageCandle);var il=label(data.type==='Real'?'REAL IMAGE':'VIRTUAL IMAGE','#087344',26);il.position.set(imageX,imageY+(imageY>0 ? .42 : -.42),.12);}
      var hitY=Math.max(-aperture*.82,Math.min(aperture*.82,objHeight)),sag=Math.sqrt(Math.max(.01,R*R-hitY*hitY)),hitX=type==='concave'?R-sag:-R+sag,hit=new THREE.Vector3(hitX,hitY,axisZ);
      var incomingEnd=new THREE.Vector3(objectX,hitY,axisZ);arrow(incomingEnd,hit,0xe6a514,.018);
      if(Number.isFinite(data.v)){
        var imagePoint=new THREE.Vector3(imageX,imageY,axisZ),den=imageX-hitX||.001,slope=(imageY-hitY)/den;
        if(data.type==='Real') arrow(hit,imagePoint,0xe6a514,.018);
        else {var outgoingEnd=new THREE.Vector3(-4.2,hitY+slope*(-4.2-hitX),axisZ);arrow(hit,outgoingEnd,0xe6a514,.018);tube([hit,imagePoint],0xe6a514,.012,true);}
        arrow(objTip,pole,0x8454bb,.014);
        var secondEnd=data.type==='Real'?imagePoint:new THREE.Vector3(-4.1,(imageY/(imageX||.001))*(-4.1),axisZ);
        tube([pole,secondEnd],0x8454bb,.012,data.type==='Virtual');
      }
      var normal=label('POLE','#63758b',25);normal.position.set(.12,-.24,.12);var title=label(type==='concave'?'CONCAVE MIRROR':'CONVEX MIRROR','#1f74d6',30);title.position.set(type==='concave'?R:-R,aperture+.3,.12);
      render();
    }
    canvas.addEventListener('pointerdown',function(e){drag={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);});
    canvas.addEventListener('pointermove',function(e){if(!drag||drag.id!==e.pointerId)return;state.yaw-=(e.clientX-drag.x)*.008;state.pitch=Math.max(-1.1,Math.min(1.1,state.pitch+(e.clientY-drag.y)*.008));drag.x=e.clientX;drag.y=e.clientY;render();});
    canvas.addEventListener('pointerup',function(){drag=null;});canvas.addEventListener('pointercancel',function(){drag=null;});
    canvas.addEventListener('wheel',function(e){e.preventDefault();state.zoom=Math.max(.65,Math.min(1.8,state.zoom+(e.deltaY>0?-.08:.08)));render();},{passive:false});
    canvas.parentNode.querySelectorAll('[data-view]').forEach(function(b){b.addEventListener('click',function(){if(b.dataset.view==='reset'){state.yaw=-.12;state.pitch=.08;state.zoom=1;}else state.zoom=Math.max(.65,Math.min(1.8,state.zoom+(b.dataset.view==='in'?.12:-.12)));render();});});
    window.addEventListener('resize',render);var observer=new ResizeObserver(render);observer.observe(canvas.parentNode);
    return {update:update,render:render};
  }
  function initFallback(canvas){var ctx=canvas.getContext('2d'),last={type:'concave',data:calculate('concave',30,15)};function render(){var r=canvas.parentNode.getBoundingClientRect(),w=Math.max(1,r.width),h=Math.max(1,r.height),d=Math.min(devicePixelRatio||1,2);canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);ctx.fillStyle='#f3f6fa';ctx.fillRect(0,0,w,h);var x=w*.66,y=h*.68,s=Math.min((x-30)/Math.max(30,-last.data.u),(w-x-30)/30,7),ox=x+last.data.u*s,v=last.data.v,ix=x+(Number.isFinite(v)?v*s:0),oh=Math.min(75,h*.16),ih=Math.min(100,oh*Math.abs(last.data.m)||80);ctx.strokeStyle='#718096';ctx.beginPath();ctx.moveTo(20,y);ctx.lineTo(w-20,y);ctx.stroke();ctx.strokeStyle='#1f74d6';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(x,y-100);ctx.quadraticCurveTo(x+(last.type==='concave'?22:-22),y,x,y+100);ctx.stroke();function arr(ax,ay,bx,by,c){ctx.strokeStyle=c;ctx.fillStyle=c;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();var a=Math.atan2(by-ay,bx-ax);ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(bx-9*Math.cos(a-.5),by-9*Math.sin(a-.5));ctx.lineTo(bx-9*Math.cos(a+.5),by-9*Math.sin(a+.5));ctx.fill();}arr(ox,y,ox,y-oh,'#dc143c');if(Number.isFinite(v))arr(ix,y,ix,y-(last.data.m<0?-ih:ih),'#13875b');ctx.fillStyle='#946300';ctx.font='bold 14px system-ui';ctx.fillText('u='+fmt(last.data.u)+' cm   v='+fmt(v)+' cm',16,28);ctx.font='bold 12px system-ui';ctx.fillStyle='#b10e30';ctx.fillText('OBJECT',ox-20,y+22);ctx.fillStyle='#087344';if(Number.isFinite(v))ctx.fillText(last.data.type+' IMAGE',ix-35,y+22);}
    var note=document.createElement('p');note.className='caption';note.textContent='WebGL unavailable; showing a 2D ray diagram.';canvas.parentNode.appendChild(note);window.addEventListener('resize',render);var observer=new ResizeObserver(render);observer.observe(canvas.parentNode);return{update:function(t,d){last={type:t,data:d};render();},render:render};}
  var explore=initView('model'),investigate=initView('investigation');
  function update(){var U=Number(objectDistance.value),F=Number(focalLength.value),d=calculate(mirrorType,U,F);show('objectOut',U+' cm');show('focalOut',F+' cm');show('imageDistance',fmt(d.v)+' cm');show('magnification',fmt(d.m));show('imageType',d.type);show('imageNature',d.orientation+' · '+d.size);show('caption',(mirrorType==='concave'?'Concave':'Convex')+' mirror · ideal paraxial calculation · u = '+fmt(d.u)+' cm, f = '+fmt(d.f)+' cm, v = '+fmt(d.v)+' cm');if(explore)explore.update(mirrorType,d);
    var tu=Number(trialObject.value),tf=Number(trialFocal.value),td=calculate(trialMirrorType,tu,tf);show('trialObjectOut',tu+' cm');show('trialFocalOut',tf+' cm');show('investigationCaption',(trialMirrorType==='concave'?'Concave':'Convex')+' mirror · selected settings · calculated v = '+fmt(td.v)+' cm');if(investigate)investigate.update(trialMirrorType,td);}
  function setType(type,trial){if(trial)trialMirrorType=type;else mirrorType=type;document.querySelectorAll(trial?'[data-trial-mirror]':'[data-mirror]').forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute(trial?'data-trial-mirror':'data-mirror')===type));});update();}
  document.querySelectorAll('[data-mirror]').forEach(function(b){b.addEventListener('click',function(){setType(b.dataset.mirror,false);});});document.querySelectorAll('[data-trial-mirror]').forEach(function(b){b.addEventListener('click',function(){setType(b.dataset.trialMirror,true);});});
  [objectDistance,focalLength,trialObject,trialFocal].forEach(function(el){el.addEventListener('input',update);});
  function renderTrials(){var body=document.getElementById('trials');body.textContent='';if(!trials.length){var row=body.insertRow(),cell=row.insertCell();cell.colSpan=6;cell.textContent='No readings yet';return;}trials.forEach(function(t,index){var row=body.insertRow();[String(index+1),t.mirror,fmt(t.U),fmt(t.F),fmt(t.v),fmt(t.m)].forEach(function(value){row.insertCell().textContent=value;});});}
  document.getElementById('record').addEventListener('click',function(){var U=Number(trialObject.value),F=Number(trialFocal.value),d=calculate(trialMirrorType,U,F);trials.push({mirror:trialMirrorType,U:U,F:F,v:d.v,m:d.m});renderTrials();show('feedback','Trial recorded. Values are calculated model results, not physical measurements.');});document.getElementById('clear').addEventListener('click',function(){trials=[];renderTrials();show('feedback','Readings cleared. Set values and record a new trial.');});
  document.querySelectorAll('[data-page]').forEach(function(b){b.addEventListener('click',function(){document.querySelectorAll('[data-page]').forEach(function(t){t.setAttribute('aria-selected',String(t===b));});document.querySelectorAll('.lab').forEach(function(p){p.hidden=p.id!==b.dataset.page;});requestAnimationFrame(function(){if(b.dataset.page==='explore'&&explore)explore.render();if(b.dataset.page==='investigate'&&investigate)investigate.render();});});});
  window.addEventListener('resize',update);update();
}());
