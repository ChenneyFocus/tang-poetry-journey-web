'use strict';
const $=id=>document.getElementById(id),all=book.poems,short={'五言绝句':'五绝','七言绝句':'七绝','五言律诗':'五律','七言律诗':'七律','五言古诗':'五古','七言古诗':'七古','乐府':'乐府'};
const icons={
 spark:'M10 2l2 7 6 2-6 2-2 8-2-8-6-2 6-2zM19 1v6m-3-3h6m-3 12v6m-3-3h6',
 music:'M10 16V5l11-3v12M10 17c0 4-7 5-7 2s7-5 7-2m11-2c0 4-7 5-7 2s7-5 7-2M10 9l11-3',
 voice:'M2 10v4m5-9v14m5-17v20m5-16v12m5-8v4',
 tune:'M2 6h3m5 0h12M2 12h11m5 0h4M2 18h4m5 0h11M10 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M11 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 skip:'M3 5h15M3 12h15M3 19h10M17 16l5 3-5 3z',
 arrow:'M4 12h16M14 6l6 6-6 6',

 phonetic:'M4 9q9-4 9 3v8M13 14q-10-1-10 3c0 4 6 4 10 0m4-6 2 7 2-7m-9-8L6 5',
 search:'M17 17l5 5M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0',
 book:'M12 6Q7 2 2 4v15q5-2 10 1 5-3 10-1V4q-5-2-10 2v14',
 wind:'M2 8h10a3 3 0 1 0-3-3M4 12h15a3 3 0 1 0-3-3M2 16h10a3 3 0 1 1-3 3',
 picture:'M4 3h16q2 0 2 2v14q0 2-2 2H4q-2 0-2-2V5q0-2 2-2M2 17l6-6 5 5 3-3 6 6M17 8a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 0 1 3.2 0',
 expand:'M4 10V4h6M4 4l6 6m4 4 6 6m0-6v6h-6',
 bookmark:'M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z',
 tone:'M4 12h3l5-5v10l-5-4H4zM16 9q3 3 0 6m3-9q6 6 0 12',
 scroll:'M6 4h13q3 0 3 4h-4M8 4Q5 4 5 7v9M9 8h5M9 12h5M18 7v10a3 3 0 0 1-3 3H5q-3 0-3-4h10q0 4 3 4',
 leaf:'M20 3Q18 5 12 5C2 5 1 17 9 19c10 3 13-8 11-16zM3 22l11-11',
 prev:'M5 5v14M19 5 9 12l10 7z',next:'M19 5v14M5 5l10 7-10 7z',play:'M6 4v16l14-8z',pause:'M6 4h3v16H6zm9 0h3v16h-3z',
 loop:'M17 2l4 4-4 4M21 6H7q-4 0-4 5m4 11-4-4 4-4M3 18h14q4 0 4-5',
 mute:'M3 9h4l5-5v16l-5-5H3zM16 10l5 5m0-5-5 5',
 screen:'M9 3H3v6m12-6h6v6M9 21H3v-6m12 6h6v-6',exit:'M3 9h6V3m6 0v6h6m0 6h-6v6M9 21v-6H3',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19',
 hill:'M1 19 9 4l5 9 3-5 6 11H1M6 10l3 2 3-2',down:'M5 9l7 7 7-7',close:'M5 5l14 14M19 5 5 19',reset:'M3 4v6h6M3.3 10a9 9 0 1 1 1 7'
};
function icon(k){return '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="'+(['prev','next','play','pause'].includes(k)?'currentColor':'none')+'"><path d="'+icons[k]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i));
function setIcon(id,k){$(id).innerHTML='<i>'+icon(k)+'</i>'}

const root=document.body, stage=createTheatre($('land'),$('air')), byId=n=>all[n-1], q=s=>document.querySelector(s), inner=$('inside'), drawer=$('drawer');
const readerEmbedded=parent!==window && new URLSearchParams(location.search).get('embed')==='1';
// Chromium exposes file:// in location but serializes MessageEvent.origin as null.
const readerOrigin=location.protocol==='file:'?'null':location.origin;
function readerMessage(type,details={}){
 if(readerEmbedded)parent.postMessage({type,...details},readerOrigin==='null'?'*':readerOrigin)
}
function exitReader(){pause();readerMessage('poetry-exit')}
const tag=(name,cls='',s='')=>{let el=document.createElement(name);if(cls)el.className=cls;if(s)el.textContent=s;return el};
const add=(name,s,cls='')=>{const el=tag(name,cls,s);inner.append(el);return el};
const button=(s,fn,cls='')=>{let b=tag('button',cls,s);b.onclick=fn;return b};
const txt=(id,s)=>$(id).textContent=s,check=(id,y)=>$(id).setAttribute('aria-pressed',!!y),on=(id,f)=>$(id).onclick=f;
const number=n=>String(n).padStart(3,'0'),fmt=t=>[Math.floor(t/60),Math.floor(t%60)].map(n=>('0'+n).slice(-2)).join(':');
let timer;
function clearToast(){clearTimeout(timer);$('message').classList.remove('on');txt('message','')}
function toast(s){txt('message',s);$('message').classList.add('on');clearTimeout(timer);timer=setTimeout(()=>$('message').classList.remove('on'),2400)}
const embedded={};
function scene(id){return PoemPaint.scene(id)}
function decodeScene(r){return PoemPaint.image(r)}
let queue=all,p=null,index=0,syllable=-1,playing=false,pos=0,starts=[],duration=0,fps,prevT,rate=1,loop=0,voice=true,music=false;
let curScene='',curPlace='',routeName='',panel='',loading=0,activeArt=null,sequence=0;
const storeKey='tang-poetry.library.faves';
let faves=new Set();try{faves=new Set(JSON.parse(localStorage.getItem(storeKey)||'[]'))}catch{}
function favoriteUI(){
 const y=faves.has(p.id);check('fav',y);$('fav').querySelector('span').textContent=y?'已藏':'收藏';$('fav').ariaLabel=y?'取消收藏':'收藏这首诗'
}
on('fav',()=>{if(faves.has(p.id))faves.delete(p.id);else faves.add(p.id);favoriteUI();
 try{localStorage.setItem(storeKey,JSON.stringify([...faves]))}catch{toast('仅在本次阅读中保留收藏')}
});
const slots={
 2:[[.79,.38,'鹳雀楼','山西永济的鹳雀楼临近黄河。登楼的视线先停在山脊，再顺着河道向远方伸展。',3],[.554,.64,'黄河','诗人从楼上看见一段河流，顺着水势，心里已经望到了大海。',1]],
 11:[[.664,.194,'明月','同一轮月亮，在开头是一片落在床前的光，到第三句才成为仰头所见的明月。',2],[.707,.792,'地上霜','“疑”字很轻。朦胧中觉得像霜，地上铺着的其实是月光。',1]],
 18:[[.74,.47,'啼鸟','“处处”把窗前的一声鸟鸣，写成了四面八方的春天。',1],[.64,.667,'落花','这场雨已经过去。听到今晨的鸟，才想到昨夜可能吹落了多少花。',3]],
 20:[[.719,.563,'蓑笠翁','蓑衣挡雨雪，斗笠遮住头脸。在极静的天地里，只有老人还在垂钓。',2],[.574,.34,'千山','先是群山，再是小路。一个“绝”，一个“灭”，让看不见的鸟和人也进入了诗里。',0]],
 89:[[.72,.107,'松间月','先向上看，月光穿过松针。下一句低下头，清泉从石上流过。',2],[.692,.69,'清泉','“照”是光，“流”是水。读到这一联时，眼睛和耳朵一起醒来。',3]]
};
let hot=[];
function mark(){
 hot=[];$('markers').replaceChildren();
 for(let a of slots[p.id]||[]){
  let [x,y,label,reason,line]=a;
  let b=button('',()=>{seek(starts[line]);study('detail',a)},'spot'+(x>.72?' rev':''));
  b.append(tag('b'),tag('span','',label));b.ariaLabel='细读'+label;
  $('markers').append(b);hot.push([b,x,y])
 }
}
function projectPins(project){
 const w=$('air').clientWidth,h=$('air').clientHeight;
 for(const [b,x,y] of hot){
  let [u,v]=project(x,y);
  b.style.left=Math.max(.425*w,Math.min(w-20,w*u))+'px';b.style.top=Math.max($('home').offsetHeight+32,Math.min(h*.775,h*v))+'px'
 }
}
function lineCenter(smooth=true){
 let v=$('lines'),b=v.children[index];if(!b)return;
 const dest=b.offsetTop-v.clientHeight*.5+b.offsetHeight*.5;
 const near=Math.abs(dest-v.scrollTop)<v.clientHeight*1.6;
 v.scrollTo({top:dest,behavior:near&&smooth&&stage.active?'smooth':'instant'})
}
function type(){
 const stamps=track?.ticks[index];
 let word=p.lines[index],i=stamps?stamps.reduce((n,t,k)=>pos>=t?k:n,-1):Math.min(word.length-2,Math.floor((pos-starts[index])/(starts[index+1]-starts[index])*(word.length-.5)));
 if(syllable===i)return;
 $('lines').querySelector('.lit')?.classList.remove('lit');syllable=i;
 if(i>=0&&playing)$('lines').children[index].children[i]?.classList.add('lit')
}
function drawLine(i,scroll=true){
 const list=$('lines');
 list.querySelector('.current')?.classList.remove('current');list.querySelector('[aria-current]')?.removeAttribute('aria-current');
 list.querySelector('.lit')?.classList.remove('lit');index=i;syllable=-1;
 let l=list.children[i];l.classList.add('current');l.setAttribute('aria-current','true');txt('shortLine',p.lines[i]);
 if(stage.id===p.id)stage.cue(i,curScene,curPlace);
 lineCenter(scroll);if(playing)lineAudio();
 if(panel==='guide')updateGuide();
}
function populate(){
 const genres=Object.keys(short),ord=genres.indexOf(p.genre);
 txt('chapter','卷'+['一','二','三','四','五','六','七'][ord]);txt('form',p.genre);txt('number',number(p.id)+' / 320');
 let h=$('title');h.textContent=p.title;h.className=p.title.length>18?'huge':p.title.length>10?'wide':p.title.length>5?'med':'';
 $('author').replaceChildren('唐',tag('b'),p.author);txt('shortTitle','《'+p.title+'》　'+p.author);document.title=p.title+' · '+p.author+' ｜ 大唐诗路';
 const lines=$('lines');lines.replaceChildren();lines.classList.toggle('seven',p.lines.some(t=>t.length>6));
 lines.classList.toggle('long',p.lines.length>4);
 starts=[0];duration=0;
 p.lines.forEach((s,i)=>{
  const b=button('',()=>seek(starts[i]),'verse');b.setAttribute('aria-label',s+'，第'+(i+1)+'句');
  const symbols=Array.from(s);
  if(symbols.length>9)b.style.setProperty('--cell','min('+((innerWidth<760?77:39)/symbols.length)+'vw, '+(47/symbols.length)+'svh)');
  symbols.forEach((char,j)=>{
   let cell=tag('span',j===symbols.length-1?'glyph tail':'glyph');cell.append(tag('small','',p.py[i][j]||''),document.createTextNode(char));b.append(cell)
  });
  lines.append(b);duration+=Math.max(2.8,(s.length-1)*.54+1.3);starts.push(duration)
 });
 track=window.RECITALS?.[number(p.id)];
 if(track&&track.starts.length===p.lines.length){
  duration=track.duration;starts=[...track.starts,duration]
 }else track=null;
 updateVoice();
 const stop=$('stops');stop.replaceChildren();
 if(p.lines.length<=24)for(let t of starts.slice(1,-1)){
  let x=tag('b');x.style.left=t/duration*100+'%';stop.append(x)
 }
 $('prev').disabled=$('next').disabled=queue.length<2;
 favoriteUI();drawLine(0,false);progress();requestAnimationFrame(()=>lineCenter(false));
}
async function openPoem(n,resume=false){
 if(!byId(n))return;
 const id=++loading;pause();clearToast();root.classList.add('loading');
 try{
  const [r]=await Promise.all([scene(n),new Promise(ok=>setTimeout(ok,!p||!stage.active?0:180))]);
  if(id!==loading)return;
  activeArt=r;
  const ok=await stage.show(r,byId(n),projectPins);
  if(!ok||id!==loading)return;
  p=byId(n);pos=0;mark();root.classList.toggle('scrollArt',!r.hero);
  populate();stage.paint();root.classList.remove('loading');
  if(!readerEmbedded)try{history.replaceState(history.state,'','#poem-'+n)}catch{}
  syncReader();
  if(resume)start()
 }catch(err){root.classList.remove('loading');toast('画卷未能打开，请检查 assets 目录');console.error(err)}
}
function change(by,force=false){
 if(!p||!queue.length)return;const liveGuide=panel==='guide';
 if(!force&&queue.length>1)rememberReader();
 dismiss();
 const k=queue.findIndex(x=>x.id===p.id);
 openPoem(queue[(k+by+queue.length)%queue.length].id,playing||force).then(()=>{if(liveGuide&&!panel)study('guide')})
}
on('home',()=>{
 if(readerEmbedded)return exitReader();
 const from=new URLSearchParams(location.search).get('from')||'';
 location.href='index.html'+(/^(libai|river|dufu)-[1-8]$/.test(from)?'#'+from:'')
});
on('prev',()=>change(-1));on('next',()=>change(1));
function togglePy(){
 const y=$('lines').classList.toggle('phon');check('pinyin',y);
 if(stage.active)$('lines').animate([{opacity:.32,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:340});
 lineCenter(false)
}
on('pinyin',togglePy);
let ac,bus,notes;
function audioStart(){
 try{
  ac=ac||new (window.AudioContext||window.webkitAudioContext)();
  if(!bus){bus=ac.createGain();bus.gain.value=.19;bus.connect(ac.destination)}
  if(ac.state==='suspended')ac.resume()
 }catch{toast('当前浏览器不支持琴音');music=false}
}
function pluck(freq,delay,volume){
 if(!ac||!music)return;
 let t=ac.currentTime+delay;
 for(let [f,pow,decay] of [[1,.47,3.5],[2,.19,2.1],[3,.085,1.45],[4.015,.043,.7],[6.02,.02,.45]]){
  const osc=ac.createOscillator(),gain=ac.createGain();osc.frequency.setValueAtTime(freq*f*1.004,t);osc.frequency.exponentialRampToValueAtTime(freq*f,t+.21);
  gain.gain.setValueAtTime(.00001,t);gain.gain.linearRampToValueAtTime(pow*volume,t+.013);gain.gain.exponentialRampToValueAtTime(.00001,t+decay);
  osc.connect(gain).connect(bus);osc.start(t);osc.stop(t+decay+.1);
 }
}
function chord(){
 if(!ac||!music)return;
 const scale=[130.81,146.83,164.81,196,220,261.63,293.66,329.63,392,440];
 let k=(p.id+index*3)%5;
 pluck(scale[k],0,.74);pluck(scale[k+3],.22,.60);
 if(playing)notes=setTimeout(()=>pluck(scale[k+5],0,.38),1400/rate)
}
// The same element survives seeking, toggles, and playlist changes in mobile WebViews.
const recital=document.createElement('audio');
recital.preload='none';
recital.setAttribute('playsinline','');
recital.setAttribute('webkit-playsinline','');
recital.setAttribute('aria-hidden','true');
document.body.append(recital);
let mapScore=false;
if(readerEmbedded){
 // Only real, audible playback lowers the score. Quiet reading leaves it alone.
 let sounding=false;
 const sendVoice=()=>{
  const audible=playing&&voice&&!recital.paused&&!recital.ended&&!recital.error&&!recital.muted;
  if(sounding!==audible)readerMessage('poetry-voice',{audible:sounding=audible})
 };
 for(const event of ['playing','pause','ended','error','emptied','volumechange'])recital.addEventListener(event,sendVoice);
 addEventListener('message',e=>{
  if(e.origin!==readerOrigin||e.source!==parent||e.data?.type!=='poetry-score-state')return;
  mapScore=e.data.enabled===true;
  check('music',mapScore);
  $('music').title=$('music').ariaLabel=mapScore?'关闭琴音 · 江山入梦':'开启琴音 · 江山入梦'
 });
 document.addEventListener('DOMContentLoaded',()=>readerMessage('poetry-score-query'),{once:true})
}
let track=null,sessionId=0,queuedTime=null,bufferHint;
function bufferState(waiting){
 clearTimeout(bufferHint);
 $('play').removeAttribute('aria-busy');
 if(waiting)bufferHint=setTimeout(()=>{
  if(playing&&voice&&recital.readyState<3)$('play').setAttribute('aria-busy','true')
 },480)
}
recital.addEventListener('waiting',()=>bufferState(true));
recital.addEventListener('playing',()=>bufferState(false));
function updateVoice(){
 check('voice',voice);
 const name=track?track.voice+' · '+track.scene:'普通话朗读';
 $('voice').title=name;$('voice').ariaLabel=name+(voice?'，关闭朗读':'，开启朗读');
 $('voice').querySelector('i').innerHTML=icon(voice?'voice':'mute');
 $('voice').querySelector('span').textContent=voice?'朗读':'静读'
}
function stopMedia(){
 ++sessionId;
 recital.onloadedmetadata=recital.onended=recital.onerror=recital.onpause=null;
 queuedTime=null;bufferState(false);recital.pause()
}
function placeNeedle(){
 if(queuedTime===null||!recital.readyState)return;
 const t=queuedTime;
 if(Math.abs(recital.currentTime-t)>.012)recital.currentTime=Math.min(t,Number.isFinite(recital.duration)?recital.duration:t);
 queuedTime=null
}
function stream(){
 clearToast();bufferState(true);
 const key=number(p.id),session=++sessionId;
 const current=()=>sessionId===session&&playing&&voice;
 function failed(e){
  if(!current())return;
  pause();
  toast(e?.name==='NotAllowedError'?'浏览器限制了声音，请轻点播放重试':'录音未能加载，请检查网络后再试')
 }
 if(!track){failed();return}
 try{
  if(recital.dataset.key!==key||recital.error){
   recital.dataset.key=key;
   recital.src='assets/sounds/'+key+'.mp3?v=41';
  }
  queuedTime=pos;
  recital.preservesPitch=true;
  recital.defaultPlaybackRate=recital.playbackRate=rate;
  recital.onloadedmetadata=()=>{if(current()){recital.playbackRate=rate;placeNeedle()}};
  recital.onerror=()=>{if(recital.error)failed()};
  recital.onended=()=>{if(current()&&recital.ended)finishReading()};
  recital.onpause=()=>{if(current()&&recital.paused&&!recital.ended&&!recital.error)pause()};
  placeNeedle();
  // Keep play() in the original click for iOS. Never start a simulated clock on failure.
  recital.play()?.catch(failed)
 }catch(e){failed(e)}
}
function lineAudio(){clearTimeout(notes);if(music)chord()}
on('voice',()=>{
 if(voice){
  voice=false;stopMedia();prevT=performance.now();
  toast((music||mapScore)?'关闭朗读 · 保留琴音':'已切到静读')
 }else{
  voice=true;if(playing)stream();else start();
  if(playing&&track)toast(track.voice+' · '+track.scene)
 }
 updateVoice()
});
const compactScore=matchMedia('(max-width:760px), (max-width:1024px) and (max-height:550px), (max-aspect-ratio:4/5) and (max-width:1024px)');
compactScore.addEventListener('change',()=>{
 if(!readerEmbedded&&compactScore.matches&&music)$('music').click()
});
on('music',()=>{
 if(readerEmbedded)return readerMessage('poetry-score-toggle');
 if(compactScore.matches&&!music)return;
 music=!music;
 if(music){audioStart();if(bus){bus.gain.setTargetAtTime(.19,ac.currentTime,.01);chord()}}
 else if(bus)bus.gain.setTargetAtTime(0,ac.currentTime,.05);
 check('music',music)
});
function progress(){
 if(!p)return;
 const value=pos/duration;txt('now',fmt(pos/rate));txt('total',fmt(duration/rate));
 $('advance').style.width=value*100+'%';$('scrub').value=Math.round(value*10000);$('scrub').ariaValueText='第'+(index+1)+'句，共'+p.lines.length+'句';
 type()
}
function lineAt(t){
 let k=0;
 while(k+1<p.lines.length&&starts[k+1]<=t)k++;
 return k
}
function tick(t){
 if(!playing)return;
 if(voice){
  if(queuedTime===null&&!recital.seeking)pos=Math.min(duration,recital.currentTime)
 }else{
  pos+=Math.max(0,Math.min(.22,(t-prevT)/1000))*rate;
  if(pos>=duration){finishReading();return}
 }
 prevT=t;
 if((pos<starts[index]&&index>0)||(pos>=starts[index+1]&&index<p.lines.length-1))drawLine(lineAt(pos));
 progress();fps=requestAnimationFrame(tick)
}
function publishPlayback(){
 root.classList.toggle('playing',playing);
 setIcon('play',playing?'pause':'play');$('play').ariaLabel=playing?'暂停':'播放';
 window.dispatchEvent(new CustomEvent('tang-playback',{detail:{playing}}))
}
function finishReading(){
 pause();
 if(loop===1){seek(0);start()}
 else if(loop===2)change(1,true);
 else seek(duration)
}
function start(){
 if(!p||playing||document.hidden||root.classList.contains('loading'))return;
 if(pos>=duration-.01)seek(0);
 playing=true;interact();syllable=-1;publishPlayback();prevT=performance.now();
 if(voice)stream();
 if(!playing)return;
 if(music){audioStart();if(bus)bus.gain.setTargetAtTime(.19,ac.currentTime,.02)}
 lineCenter();lineAudio();fps=requestAnimationFrame(tick)
}
function pause(){
 playing=false;stopMedia();clearTimeout(notes);
 if(bus)bus.gain.setTargetAtTime(0,ac.currentTime,.03);
 root.classList.remove('idle');clearTimeout(idleTimer);cancelAnimationFrame(fps);
 $('lines').querySelector('.lit')?.classList.remove('lit');publishPlayback()
}
window.addEventListener('pagehide',pause);
function toggle(){if(playing)pause();else start()}
function seek(to){
 if(!p||!Number.isFinite(to))return;
 pos=Math.min(duration,Math.max(0,to));prevT=performance.now();
 if(playing&&voice){queuedTime=pos;placeNeedle()}
 drawLine(lineAt(pos));progress()
}
on('play',toggle);$('scrub').oninput=e=>seek(e.target.value*duration/10000);
on('speed',()=>{
 let rates=[.75,1,1.25,1.5];rate=rates[(rates.indexOf(rate)+1)%rates.length];
 txt('speed',(rate===1?'1.0':rate)+'×');recital.defaultPlaybackRate=recital.playbackRate=rate;
 progress()
});
function setLoop(value){
 loop=value;check('loop',loop!==0);setIcon('loop',loop===2?'skip':'loop');
 if(loop===1)$('loop').append(tag('small','','1'))
}
on('loop',()=>{setLoop((loop+1)%3);toast(['读完暂停','单首循环','依次播放当前选集'][loop])});

