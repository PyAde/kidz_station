/* Damped spring tracking, gentle idle movement, open shell cursor tracking and shortest reset. */
(() => {
 let canvas=document.querySelector('#gundam-3d'),renderer;
 try{renderer=RX78.createRenderer(canvas);}catch(error){console.warn('3D fallback:',error.message);const next=canvas.cloneNode(true);canvas.replaceWith(next);canvas=next;}
 if(!renderer){const ctx=canvas.getContext('2d');renderer={gpu:false,draw:(y,p,pose)=>RX78.draw(ctx,canvas.clientWidth,canvas.clientHeight,y,p,pose)};}
 const toggle=document.querySelector('#motion'),label=document.querySelector('#motion-label');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let enabled=!reduced.matches,frame=0,last=0,lastDraw=-Infinity,lastInput=0,visible=true;
 let yaw=0,pitch=0,vy=0,vp=0,targetY=0,targetP=0,roll=0,drag=null;
 const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
 function draw(time=0){const idle=enabled&&!drag&&time-lastInput>1500;const lift=idle?.018*Math.sin(time*.0013):0;renderer.draw(yaw,pitch,{roll,lift});}
 function tick(time){frame=0;if(!visible||document.hidden||!enabled)return;
  const dt=Math.min(.05,last?(time-last)/1000:1/60);last=time;
  {const idle=!drag&&time-lastInput>1500,iy=idle?.008*Math.sin(time*.0008):0,ip=idle?.006*Math.sin(time*.0011):0;const steps=Math.ceil(dt/.008),h=dt/steps;for(let i=0;i<steps;i++){vy+=((targetY+iy-yaw)*90-vy*19)*h;vp+=((targetP+ip-pitch)*80-vp*18)*h;yaw+=vy*h;pitch+=vp*h;}}
  const desired=clamp(-vy*.025,-.026,.026);roll+=(desired-roll)*(1-Math.exp(-dt*5));
  if(renderer.gpu||time-lastDraw>66){draw(time);lastDraw=time;}
  frame=requestAnimationFrame(tick);
 }
 function schedule(){if(enabled&&visible&&!document.hidden&&!frame)frame=requestAnimationFrame(tick);}
 function home(){targetY=yaw+wrap(-yaw);targetP=0;lastInput=performance.now();if(!enabled){yaw=pitch=roll=vy=vp=0;draw();}else schedule();}
 function state(){toggle.setAttribute('aria-pressed',String(enabled));label.textContent=enabled?'Jeda gerakan':'Aktifkan gerakan';document.body.classList.toggle('is-paused',!enabled);if(!enabled){cancelAnimationFrame(frame);frame=0;last=0;drag=null;vy=vp=0;draw();}else{last=0;schedule();}}
 function resize(){const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,renderer.gpu?2:1,renderer.gpu?2:520/Math.max(1,r.width));canvas.width=Math.max(1,Math.round(r.width*dpr));canvas.height=Math.max(1,Math.round(r.height*dpr));draw();}
 document.addEventListener('pointermove',e=>{if(!enabled||drag||e.pointerType==='touch')return;const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left-b.width/2)/Math.max(240,innerWidth*.42),y=(e.clientY-b.top-b.height/2)/Math.max(240,innerHeight*.42);targetY=yaw+wrap(clamp(x,-1,1)*.40-yaw);targetP=clamp(y,-1,1)*.16;lastInput=performance.now();schedule();},{passive:true});
 canvas.addEventListener('pointerdown',e=>{if(!enabled)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,startY:yaw,startP:pitch};canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';lastInput=performance.now();});
 canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;targetY=drag.startY+(e.clientX-drag.x)*.008;targetP=clamp(drag.startP+(e.clientY-drag.y)*.004,-1.05,.85);lastInput=performance.now();schedule();});
 const release=e=>{if(!drag||drag.id!==e.pointerId)return;drag=null;canvas.style.cursor='grab';if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);lastInput=performance.now();};
 canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);
 canvas.addEventListener('keydown',e=>{const moves={ArrowLeft:[-.16,0],ArrowRight:[.16,0],ArrowUp:[0,-.08],ArrowDown:[0,.08]};if(e.key==='Home'){e.preventDefault();home();return;}if(moves[e.key]&&enabled){e.preventDefault();targetY+=moves[e.key][0];targetP=clamp(targetP+moves[e.key][1],-1.05,.85);lastInput=performance.now();schedule();}});
 toggle.addEventListener('click',()=>{enabled=!enabled;state();});reduced.addEventListener('change',e=>{enabled=!e.matches;state();});
 document.documentElement.addEventListener('pointerleave',()=>{if(!drag)home();});window.addEventListener('blur',()=>{drag=null;home();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;last=0;targetY=yaw;targetP=pitch;}else schedule();});
 if(typeof IntersectionObserver!=='undefined')new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible){last=0;schedule();}else{cancelAnimationFrame(frame);frame=0;last=0;}},{threshold:.05}).observe(canvas);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(frame);frame=0;});
 canvas.addEventListener('webglcontextrestored',()=>{renderer=RX78.createRenderer(canvas);resize();schedule();});
 const links=()=>{const mobile=matchMedia('(max-width:650px)').matches,prefix='https://www.figma.com/proto/C8iHjVcNehTlfPjPugqAW9/Kids_Station?node-id=';document.querySelectorAll('[data-destination="catalog"], .catalog').forEach(a=>a.href=prefix+(mobile?'143-4347':'143-2531'));};
 new ResizeObserver(resize).observe(canvas);window.addEventListener('resize',links);resize();links();state();
})();
