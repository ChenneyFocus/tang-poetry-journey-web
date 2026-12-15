// Scene effects are procedural. Art remains at its own aspect ratio.
window.mountSeason=(el,art)=>{
 const g=el.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion:reduce)'),scene=el.parentNode;
 let w,h,frame,last=0,dead=false,burst=[];
 const resize=()=>{
  w=scene.clientWidth;h=scene.clientHeight;
  const ratio=Math.min(devicePixelRatio,2);
  el.width=w*ratio;el.height=h*ratio;
  g.setTransform(ratio,0,0,ratio,0,0);
  scene.style.setProperty('--framing',Math.max(w/h,1.5)>1.5?'wide':'tall')
 };
 const obs=new ResizeObserver(resize);obs.observe(scene);resize();
 const mode=art.action,swirl=['leaves','maple','peony','willow'].includes(mode);
 const stars=['moon','lantern'].includes(mode),water=['spray','rapids','sail'].includes(mode);
 function dust(x,y){
  for(let i=0;i<16;i++)burst.push({x,y,born:performance.now(),vx:Math.random()*1.8-.9,vy:-Math.random()*1.6})
 }
 const tap=e=>{if(!reduce.matches){const b=el.getBoundingClientRect();dust(e.clientX-b.left,e.clientY-b.top)}};
 scene.addEventListener('pointerdown',tap);
 const particles=Array.from({length:mode==='rain'?130:water?52:28},()=>[Math.random(),Math.random(),.3+.7*Math.random()]);
 function show(t){
  if(dead)return;
  frame=requestAnimationFrame(show);
  if(t-last<34||reduce.matches||document.hidden||document.getElementById('explore'))return;
  last=t;g.clearRect(0,0,w,h);
  g.fillStyle=art.color;g.strokeStyle=art.color;const time=t/1000;
  for(const [u,v,k] of particles){
   g.globalAlpha=.35+.35*Math.sin(v*31+time*1.7);
   const y=(v*h+time*21*k)%(h+10)-5,x=(u*w+time*19*k+Math.sin(v*38+time)*9)%(w+20)-10;
   if(mode==='rain'){
    const a=(u*w+time*k*120)%w,b=(v*h+time*k*410)%h;
    g.beginPath();g.moveTo(a,b);g.lineTo(a-5,b+14);g.lineWidth=k;g.stroke()
   }else if(water){
    const a=(u*w+time*10*k)%w,b=h*(.57+.4*v)+Math.sin(time*2+v*51)*2;
    g.fillRect(a,b,9*k,1.4*k);
    if(mode==='spray'||mode==='rapids')g.fillRect(x,(v*h+time*160*k)%h,1.2,6*k)
   }else if(swirl){
    g.save();g.translate(x,y);g.rotate(3*u+time*.65);
    g.beginPath();g.ellipse(0,0,5*k,2*k,0,0,Math.PI*2);g.fill();g.restore()
   }else if(mode==='sand')g.fillRect((u*w+time*95*k)%w,y,8*k,k);
   else if(stars||mode==='snow'){
    g.beginPath();g.arc(x,stars?h-y:y,2.2*k,0,Math.PI*2);g.fill()
   }
  }
  if(['geese','sail','sand'].includes(mode)){
   g.globalAlpha=.8;g.strokeStyle='#162d32';g.lineWidth=1.45;
   for(let i=-3;i<=3;i++){
    const x=w+15-(time*22)%(w+110)+Math.abs(i)*18,y=h*.24+i*7+Math.sin(time+i)*3,m=Math.sin(time*4+i)*4;
    g.beginPath();g.moveTo(x-6,y+m);g.quadraticCurveTo(x-2,y-2,x,y);g.quadraticCurveTo(x+3,y-2,x+7,y+m);g.stroke()
   }
  }
  burst=burst.filter(b=>t-b.born<760);
  for(const b of burst){
   const u=(t-b.born)/760;g.globalAlpha=1-u;
   g.fillRect(b.x+u*b.vx*66,b.y+u*b.vy*62+46*u*u,3,2)
  }
 }
 frame=requestAnimationFrame(show);
 return ()=>{dead=true;cancelAnimationFrame(frame);obs.disconnect();scene.removeEventListener('pointerdown',tap)}
};
