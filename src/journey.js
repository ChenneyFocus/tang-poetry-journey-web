'use strict';
(()=>{
const $=id=>document.getElementById(id), all=s=>[...document.querySelectorAll(s)];
const icons={
  people:'M16 22v-3c0-5-13-5-13 0v3M9.5 12a4 4 0 1 1 0-8 4 4 0 1 1 0 8M16 4a4 4 0 0 1 0 8m2 3q4 1 4 5v1',
  mute:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',
  sound:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14',
  share:'M6 12l11-7M6 12l11 7M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17',
  position:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v5m0 12v5M1 12h5m12 0h5M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  plus:'M12 5v14M5 12h14',minus:'M5 12h14',back:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',x:'M5 5l14 14M19 5 5 19',
  trail:'M5 5h14q3 0 3 3h-4m-10 9H2q0 4 3 4h10q3 0 3-4V8q0-3 2-3M5 17V8q0-3 3-3m1 4h5m-5 4h5M6 21q3 0 3-4',
  graph:'M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M6 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m16-2a2 2 0 1 1-4 0 2 2 0 1 1 4 0M8 20a2 2 0 1 1-4 0 2 2 0 1 1 4 0m14-1a2 2 0 1 1-4 0 2 2 0 1 1 4 0M6 8l3 2m5 0 4-4M7 18l3-4m4 0 4 4',
  book:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1',
  stamp:'M4 18h16v-4l-6-3c0-2 2-4 2-6a4 4 0 0 0-8 0c0 2 2 4 2 6l-6 3zM4 21h16M4 15h16',
  done:'M4 12l5 5L21 5',arrow:'M2 12h19m-6-6 6 6-6 6',
  play:'M7 4v16l13-8z',stop:'M6 6h12v12H6z',
  save:'M12 3v12m-5-5 5 5 5-5M3 15v6h18v-6',
  wave:'M2 9v6m5-9v12m5-16v20m5-16v12m5-9v6',
  temple:'M12 1v3M3 6q3 2 9-3 6 5 9 3L19 9H5zM2 12q4 1 6-3m8 0q2 4 6 3l-2 2H4l-2-2m4 2v6m4-6v6m4-6v6m4-6v6M3 20h18M1 23h22',
  boat:'M1 15q10 2 22-2l-4 5H5zM11 2v13M9 4l-6 9 6-1zM13 3q5 1 6 8l-6 1zM1 21q3-2 6 0t6 0 6 0h4',
  river:'M1 11l5-6 3 3 5-6 8 9M2 15q3-3 7 0t7 0 6 0M2 20q3-3 7 0t7 0 6 0',
  hills:'M1 19Q7 15 12 3q4 10 11 16M6 19l6-10 3 6 2-3 5 7M3 12l3-5 2 3M2 22h20'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>';
all('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const cn='〇一二三四五六七八九十',A=window.JourneyAudio, routes=window.JOURNEYS;
const fmt=n=>String(n).padStart(2,'0');
const date=d=>d.getFullYear()+'-'+fmt(d.getMonth()+1)+'-'+fmt(d.getDate());
const storageKey='tang-poetry.route.v1';
let record={done:{},days:{},last:'libai-1'},persist=true;
try{const saved=JSON.parse(localStorage.getItem(storageKey));if(saved?.done&&saved?.days)record=saved}catch{persist=false}
record.mastery=record.mastery||{};
function save(){try{localStorage.setItem(storageKey,JSON.stringify(record))}catch{persist=false}}
let rid=0,idx=0,mode='',toastTimer,tour=0,terrain=null,era=0,reading=false,posterURL='',prevFocus;
const route=()=>routes[rid],stop=()=>route().stops[idx],poem=()=>book.poems[stop().poem-1];
const key=(i=idx,r=route())=>r.id+'-'+(i+1);
const passed=(i=idx,r=route())=>!!record.done[key(i,r)];
const completed=(r=route())=>r.stops.map((_,i)=>i).filter(i=>passed(i,r));
function parse(s){const [id,n]=s.replace('#','').split('-');const r=routes.findIndex(v=>v.id===id);return routes[r]?.stops[+n-1]?[r,+n-1]:null}
function msg(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2600)}
function setMusic(){
 $('sound').innerHTML=icon(A.enabled?'sound':'mute');
 $('sound').setAttribute('aria-label',A.enabled?'关闭音乐':'开启音乐');
 $('sound').setAttribute('aria-pressed',A.enabled);
 for(const frame of all('iframe.poemFrame')){
  frame.contentWindow?.postMessage({type:'poetry-score-state',enabled:A.enabled},location.protocol==='file:'?'*':location.origin)
 }
}
$('sound').onclick=()=>{A.enable(!A.enabled);setMusic();msg(A.enabled?'琴音已开 · 江山入梦':'琴音已关')};
// The embedded reader can ask about, or switch, the same score as the map.
addEventListener('message',e=>{
 if(e.origin!==(location.protocol==='file:'?'null':location.origin)||!e.source||e.source!==$('readerFrame')?.contentWindow)return;
 if(e.data?.type==='poetry-score-toggle')A.enable(!A.enabled);
 else if(e.data?.type!=='poetry-score-query')return;
 setMusic()
});
let motionCard=null,clearStage,leaving=false,guardTimer=0;
const narration=new Audio();
narration.preload='none';A.follow(narration);
let guideTimer=0,guiding=false;
function haltStory(){
 clearTimeout(guideTimer);guiding=false;
 if($('eraVoice'))$('eraVoice').textContent='听河史';
 narration.onended=narration.onerror=narration.ontimeupdate=null;
 if($('spoken'))$('spoken').hidden=true;narration.pause();
 if($('storyAudio'))$('storyAudio').innerHTML=icon('sound')+'听故事';
 if($('fly'))$('fly').innerHTML='漫游'+icon('play');
 if($('narrative'))$('narrative').hidden=true;
 if($('eraVoice'))$('eraVoice').hidden=false;
 if($('riverNote'))$('riverNote').hidden=false
}
function tellStory(advance){
 stopRead();haltStory();
 const code=String(poem().id).padStart(3,'0');
 narration.src='assets/sounds/journey-'+code+'.mp3?v=41';
 guiding=!!advance;
 if(advance){
  $('fly').innerHTML='停止'+icon('stop');
  $('narrative').hidden=false;
  $('narrative').textContent=stop().story;
  if($('eraVoice'))$('eraVoice').hidden=true;
  if($('riverNote'))$('riverNote').hidden=true
 }else if($('storyAudio'))$('storyAudio').innerHTML=icon('stop')+'停止';
 const s=stop(),h=HERITAGE[s.poem],p=poem(),caption=advance?$('narrative'):$('spoken');
 const parts=[(s.poem===40?'按晚年说，约759年':s.year)+'，'+s.place+'。'+p.author+'，《'+p.title+'》。',h.prelude,s.story,h.detail,s.insight,h.afterword].flatMap(t=>t.match(/[^。！？；]+[。！？；]?/g)||[t]);
 const cues=window.RECITALS?.['journey-'+code]?.starts||[];
 if(caption){
  caption.hidden=false;caption.textContent=parts[0];
  narration.ontimeupdate=()=>{
   if(!narration.duration)return;
   let i=0;
   while(i<parts.length-1&&narration.currentTime+.08>=cues[i+1])i++;
   if(caption.textContent!==parts[i])caption.textContent=parts[i]
  }
 }
 let failed=false;
 const fail=()=>{
  if(failed||!narration.onerror)return;failed=true;
  if(advance)guideTimer=setTimeout(advance,8500);
  else {haltStory();msg('旁白无法播放，可直接阅读故事')}
 };
 narration.onended=advance||haltStory;narration.onerror=fail;
 const start=narration.play();if(start)start.catch(fail)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){haltStory();$('player')?.click()}});
window.addEventListener('pagehide',haltStory);
const quote=()=>{const p=poem(),j=p.id===101?2:Math.floor(p.lens[1][0]/2)*2;return p.lines.slice(j,j+2).join('')};
// One browser-history entry protects the live stack, even under file://.
function protect(){
 clearTimeout(guardTimer);
 try{if(!history.state?.poetry)history.pushState({poetry:true},'',location.href)}catch{}
}
function release(){
 clearTimeout(guardTimer);
 guardTimer=setTimeout(()=>{if(!mode&&!Explorer.active&&history.state?.poetry){leaving=true;history.back()}},40)
}
function stepBack(){
 if(Explorer.active)Explorer.back();
 else if(mode){if(!$('back').hidden)$('back').click();else close()}
 else $('player')?.click()
}
addEventListener('popstate',()=>{
 if((leaving||mode||Explorer.active)&&location.hash!=='#'+key()){
  try{history.replaceState(null,'','#'+key())}catch{}
 }
 if(leaving){leaving=false;if(mode||Explorer.active)protect();return}
 if(Explorer.active||mode){
  stepBack();
  if(Explorer.active||mode)protect()
 }
});
function openReader(view='',person){
 stopRead();haltStory();protect();
 const home=[rid,idx],inside=mode==='lesson',scroll=$('content').scrollTop;
 const previous=$('back').hidden?null:$('back').onclick;
 const travel=(road,i,resume)=>{
  select(road,i,true);lesson(()=>{
   select(...home,true);
   if(inside){lesson(previous);$('content').scrollTop=scroll}else close(true);
   protect();resume()
  })
 };
 Explorer.open({id:poem().id,station:key(),view,person,label:mode?'返回关卡':'返回地图',onExit:release,travel})
}
$('network').onclick=()=>openReader('people');
$('graph').onclick=()=>openReader('atlas'); $('library').onclick=()=>openReader();
$('routes').innerHTML=routes.map((r,i)=>'<button data-route="'+i+'">'+icon(['boat','river','temple'][i])+r.name+'</button>').join('');
all('[data-route]').forEach((el,i)=>el.onclick=()=>{
 const first=routes[i].stops.findIndex((_,j)=>!passed(j,routes[i]));
 select(i,i===rid?idx:Math.max(0,first),true)
});
// The illustration, river traces and point anchors use the same geographic frame.
let projected=[];
let baseW,baseH,baseX,baseY,zoom=1,dx=0,dy=0,pointers=new Map(),dragged=false,dragStart, blockClick=false;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function fit(){
 sizeText();
 const view=ScrollMap.fit({rid,route:route(),intro:$('intro').getBoundingClientRect()});
 ({baseW,baseH,baseX,baseY,projected}=view);
 window.paintTerrain?.($('shanshui'),view,rid);
 renderMap();
 $('world').style.width=baseW+'px';$('world').style.height=baseH+'px';
 zoom=1;dx=dy=0;position()
}
function position(){
 const w=$('game').clientWidth,h=$('game').clientHeight;
 let x=baseX+dx-(zoom-1)*(w/2-baseX),y=baseY+dy-(zoom-1)*(h/2-baseY);
 const X=clamp(x,w-baseW*zoom,0),Y=clamp(y,h-baseH*zoom-(w<=760||h>w*1.08?180:20),w<=760||h>w*1.08?70:12);
 dx+=X-x;dy+=Y-y;
 $('world').style.transform='translate3d('+X+'px,'+Y+'px,0) scale('+zoom+')';
 $('world').style.setProperty('--reset',1/zoom);
 $('zoomIn').disabled=zoom>=3.6; $('zoomOut').disabled=zoom<=1; ScrollMap.align?.(projected,zoom)
}
function scaleMap(z,x=innerWidth/2,y=innerHeight/2){
 const target=clamp(z,1,3.6), ratio=target/zoom;
 dx=(dx+innerWidth/2-x)*ratio-innerWidth/2+x;
 dy=(dy+innerHeight/2-y)*ratio-innerHeight/2+y;
 zoom=target;position()
}
const map=$('landscape');
function touch(){const [a,b]=pointers.values();return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])]:a}
map.onpointerdown=e=>{
 if(e.button!==0)return;
 if(!pointers.size){dragged=false;blockClick=false}
 pointers.set(e.pointerId,[e.clientX,e.clientY]);dragStart=touch();
 if(!e.target.closest('button'))map.setPointerCapture(e.pointerId)
};
map.onpointermove=e=>{
 if(!pointers.has(e.pointerId))return;
 pointers.set(e.pointerId,[e.clientX,e.clientY]);const pt=touch();
 if(!dragged&&pointers.size===1&&Math.hypot(pt[0]-dragStart[0],pt[1]-dragStart[1])<5)return;
 dragged=blockClick=true;
 if(!map.hasPointerCapture(e.pointerId))map.setPointerCapture(e.pointerId);
 dx+=pt[0]-dragStart[0];dy+=pt[1]-dragStart[1];
 if(pt[2]&&dragStart[2])scaleMap(zoom*pt[2]/dragStart[2],pt[0],pt[1]);else position();
 dragStart=pt
};
map.onpointerup=map.onpointercancel=e=>{pointers.delete(e.pointerId);dragStart=touch()};
map.addEventListener('wheel',e=>{e.preventDefault();scaleMap(zoom*Math.exp(-e.deltaY*.002),e.clientX,e.clientY)},{passive:false});
$('zoomIn').onclick=()=>scaleMap(zoom*1.3);$('zoomOut').onclick=()=>scaleMap(zoom/1.3);$('locate').onclick=fit;
function renderMap(){
 const pts=projected,r=route();
 $('paths').innerHTML=pts.slice(1).map((_,i)=>ScrollMap.path(pts,i,rid,passed,idx)).join('');
 $('places').innerHTML=pts.map(([x,y],i)=>{
  const active=i===idx,done=passed(i),s=r.stops[i];
  return '<button class="pin '+(active?'active ':'')+(done?'passed':'')+'" style="left:'+x+'%;top:'+y+'%" aria-label="第'+cn[i+1]+'关 '+s.place+' '+book.poems[s.poem-1].title+'" aria-pressed="'+active+'" data-i="'+i+'"><span class="token">'+(done?icon('done'):active?icon(['boat','river','temple'][rid]):cn[i+1])+'</span><span class="place">'+s.place+'</span></button>'
 }).join('');
 all('.pin').forEach((b,i)=>b.onclick=e=>{if(blockClick&&e.detail)return;if(i===idx)lesson();else select(rid,i,false)});
 ScrollMap.align?.(projected,zoom);
}
function sizeText(){
 for (const el of [$('intro').querySelector('h2'),$('live'),$('intro').querySelector('.meta')]){
  if(!el)continue;
  el.style.fontSize='';
  let size=parseFloat(getComputedStyle(el).fontSize);
  while(el.scrollWidth>el.clientWidth+1&&size>(el.tagName==='H2'?13:10))el.style.fontSize=--size+'px'
 }
}
function preview(){
 const s=stop(),p=poem(),done=passed();
 $('intro').innerHTML='<div class="meta"><b>第'+cn[idx+1]+'关</b><span>'+s.year+'</span><span>'+(rid===1?p.author:s.place)+'</span></div>'+
 '<h2 class="'+(p.title.length>6?'long':'')+'">'+p.title+'</h2><div id="live" class="couplet">'+quote()+'</div>'+
 '<div class="row"><button class="primary" id="enter">'+(done?'重温诗境':'入关寻诗')+icon('arrow')+'</button><button id="listen" aria-label="朗读">'+icon('wave')+'听诗</button></div>'+
 '<div class="progress">'+route().stops.map((_,i)=>'<i class="'+(passed(i)?'got':i===idx?'here':'')+'"></i>').join('')+'<span>'+completed().length+' / '+route().stops.length+'</span></div>';
 $('enter').onclick=lesson;$('listen').onclick=read;
 const art=PoetryArt.get(p.id),face=document.querySelector('.portrait');
 face.style.backgroundImage='url('+art.cast+')';face.dataset.identity=art.identity;
 face.title=art.identity+' · '+HERITAGE[p.id].phase;
 $('game').style.setProperty('--portrait',art.slot*50+'%');
 $('game').dataset.light=art.light;
 sizeText();
}
function select(r,i,reset=false,quiet=false){
 if(!routes[r]?.stops[i])return;
 stopRead();if(!quiet)A.cue('select');
 rid=r;idx=i;record.last=key();save();
 try{if(!history.state?.poetry)history.replaceState(null,'','#'+key());else history.replaceState({poetry:true},'','#'+key())}catch{}
 all('[data-route]').forEach((el,k)=>el.setAttribute('aria-pressed',k===rid));
 $('game').dataset.road=route().id;
 $('keyText').textContent=rid===1?'金线 · 黄河干流':'绛线 · 编年示意';
 $('relief').querySelector('span').textContent=rid===1?'3D 黄河变迁':'3D 山河';
 preview();if(reset)fit();else renderMap()
}

function updateReading(){
 for(const el of [$('listen'),$('recite')])if(el){
  el.innerHTML=icon(reading?'stop':'wave')+(reading?'停止':'听诗');
  el.setAttribute('aria-label',reading?'停止朗读':'朗读')
 }
 all('.litLine').forEach(x=>x.classList.remove('litLine'));
 if(!reading&&$('live')){$('live').textContent=quote();sizeText()}
}
function stopRead(){A.stopRead();reading=false;updateReading()}
function read(){
 haltStory();if(reading){stopRead();return}
 const p=poem();
 const end=ok=>{reading=false;updateReading();if(!ok&&!document.hidden)msg('当前设备无法朗读，请在诗文细读中逐句赏读')};
 reading=A.read([p.title,p.author,...p.lines].join(' '),end,p.id,i=>{
  all('.litLine').forEach(x=>x.classList.remove('litLine'));
  const line=$('line'+i);
  if(line){
   line.classList.add('litLine');
   const box=$('content').getBoundingClientRect(),a=line.getBoundingClientRect();
   if(a.top<box.top||a.bottom>box.bottom-10)line.scrollIntoView({block:'center',behavior:'smooth'})
  }
  if($('live'))$('live').textContent=p.lines[i]
 });
 updateReading();if(!reading)end(false)
}
function cleanup(){
 haltStory();stopRead();if(terrain){terrain.destroy();terrain=null}
 if(clearStage){clearStage();clearStage=null}
 if(motionCard){motionCard.destroy();motionCard=null}
 if(posterURL){URL.revokeObjectURL(posterURL);posterURL=''}
}
function close(keepHeld=false){
 if(keepHeld!==true)Explorer.clearHeld();
 cleanup();mode='';release();$('shade').hidden=true;$('game').inert=false;
 $('content').innerHTML='';$('actions').innerHTML='';
 if(prevFocus?.isConnected)prevFocus.focus({preventScroll:true})
}
function panel(id,title,html,actions='',back=null){
 if(tour)$('player')?.click();
 if(!mode)prevFocus=document.activeElement;
 cleanup();mode=id;protect();
 $('sheet').className=id;$('caption').textContent=title;
 $('content').innerHTML=html;$('actions').innerHTML=actions;
 $('back').hidden=!back;$('back').onclick=back;
 $('shade').hidden=false;$('game').inert=true;
 $('content').scrollTop=0;$('close').focus({preventScroll:true})
}
$('close').onclick=close;
$('shade').onclick=e=>{if(e.target===$('shade'))close()};
function btn(id,text,symbol='',cls='primary'){
 return '<button class="'+cls+'" id="'+id+'">'+text+(symbol?icon(symbol):'')+'</button>'
}
function lesson(backTo=null){
 const p=poem(),s=stop(),h=HERITAGE[p.id],art=PoetryArt.get(p.id);
 A.cue('start');
 const hero='<div class="scene"><div class="shot" style="background-image:url('+art.scene+');background-position:'+(art.cell%2?99:1)+'% '+(art.cell>1?99:1)+'%"></div><canvas id="weather"></canvas>'+
 '<span>'+s.place+'　·　'+s.year+'</span><h3>'+p.title+'</h3><span>'+p.author+'　/　'+h.phase+'</span>'+
 '<button id="vista">'+art.vista+'　⤢</button></div>';
 const roles=s.people.map(name=>{
  const k=name.split('（')[0];
  return POETS.people[k]?'<button data-cast="'+k+'">'+name+' ›</button>':'<b>'+name+'</b>'
 }).join('');
 const games={chain:'诗路排序',seek:'诗中寻字',pairs:'意象配对',fill:'补全诗笺',sort:'分景入画'};
 panel('lesson',route().name+' · 第'+cn[idx+1]+'关',hero+
  '<div class="text"><div class="event"><h4>'+s.title+'</h4><button id="storyAudio">'+icon('sound')+'听故事</button></div>'+
  '<p id="spoken" hidden></p><p class="prelude">'+h.prelude+'</p><p>'+s.story+'</p>'+
  '<div class="cast"><small>人物</small>'+roles+btn('persons','人物关系','people','')+'</div>'+
  '<div class="verse"><button id="recite">'+icon('wave')+'听诗</button><div>'+p.lines.map((v,i)=>'<span id="line'+i+'">'+v+'</span>'+((i%2===1||/[。！？]$/.test(v))?'<br>':'')).join('')+'</div></div>'+
  '<h4>'+h.artifact+' · '+h.role+'</h4><p>'+h.detail+'</p><small>参读　'+h.source+'</small>'+
  '<h4>读懂这首诗</h4><p>'+s.insight+'</p><div class="explain"><strong>诗眼 · '+p.lens[0]+'</strong><p>'+p.lens[2]+'</p></div>'+
  '<div class="links">'+btn('deep','拼音与细读','book','')+btn('relations','诗词图谱','graph','')+'</div>'+
  '<p class="afterword">'+h.afterword+'</p></div>',
  btn('geo','山河定位','layers','minor')+btn('practice',(record.mastery[key()]?'✓ ':'')+games[h.task.kind],'','minor')+btn('ask','答题闯关','arrow'),typeof backTo==='function'?backTo:null);
 clearStage=window.mountSeason?.($('weather'),art);
 $('vista').onclick=()=>{
  const scene=$('vista').parentNode;
  const open=scene.classList.toggle('enlarged');
  $('vista').textContent=open?'收起画卷':art.vista+'　⤢';
  if(open)$('content').scrollTop=0
 };
 $('storyAudio').onclick=()=>narration.paused?tellStory():haltStory();$('recite').onclick=read;
 const resume=()=>{
  const y=$('content').scrollTop,old=[rid,idx];
  return ()=>{if(rid!==old[0]||idx!==old[1])select(...old,true);lesson(backTo);$('content').scrollTop=y}
 };
 $('ask').onclick=()=>quiz(resume());
 $('practice').onclick=()=>practice(resume());
 $('deep').onclick=()=>openReader('meaning');$('relations').onclick=()=>openReader('atlas');
 $('persons').onclick=()=>openReader('people');
 all('[data-cast]').forEach(b=>b.onclick=()=>openReader('people',b.dataset.cast));
 $('geo').onclick=()=>relief(resume())
}
function practice(previous=lesson){
 panel('practice',stop().place+' · 研习','<div id="practiceBoard"></div><div id="feedback"></div>',btn('again','重读诗文','back','minor')+btn('tryQuiz','换答题','arrow'),previous);
 $('again').onclick=previous;$('tryQuiz').onclick=()=>quiz(previous);
 mountChallenge($('practiceBoard'),poem(),stop(),()=>{record.mastery[key()]=true;reward(true,previous)})
}
function quiz(previous=lesson){
 const s=stop();
 panel('quiz',stop().place+' · 闯关',
 '<div class="text"><div class="quizQuote">'+quote().replace(/([，。！？”；])(?=.)/,'$1<br>')+'</div><h3>'+s.question+'</h3>'+
 s.options.map((x,i)=>'<button class="choice" data-choice="'+i+'"><b>'+'甲乙丙'[i]+'</b>'+x+'</button>').join('')+
 '<div id="feedback" aria-live="polite"></div></div>',btn('again','返回诗文','back','minor'),previous);
 $('again').onclick=previous;
 all('.choice').forEach((b,i)=>b.onclick=()=>{
  if(i!==s.answer){
   A.cue('wrong');b.classList.add('error');b.disabled=true;
   $('feedback').textContent='再想一想。'+poem().tip;
   $('feedback').scrollIntoView({block:'nearest'});return
  }
  b.classList.add('correct');all('.choice').forEach(el=>el.disabled=true);
  reward(false,previous)
 })
}
function reward(trained,previous,review=false){
  const s=stop(),today=date(new Date()),first=!record.days[today];
  record.done[key()]=record.done[key()]||today;
  if(first)record.days[today]=[];
  if(!record.days[today].includes(key()))record.days[today].push(key());
  if(!review){save();renderMap();preview();A.cue(first?'stamp':'success')}
  const complete=completed().length===route().stops.length;
  $('feedback').innerHTML='<div class="success"><b class="seal">通关</b><strong>'+(complete?route().name+'已集齐':first?'今日打卡成功':'答对了')+'</strong></div><p>'+(trained?HERITAGE[s.poem].task.result||s.why:s.why)+'</p>'+
    '<p class="handover">'+HERITAGE[s.poem].afterword+'</p>'+(!trained&&!record.mastery[key()]?btn('bonus','再试一场 · 研习','play',''):'')+'<small>'+(persist?'累计打卡 '+Object.keys(record.days).length+' 天　·　已集 '+Object.keys(record.done).length+' / 22 枚印章':'本次浏览无法保存，请允许本地存储')+'</small>';
  $('actions').innerHTML=btn('post','分享诗笺','share','minor')+btn('next',complete?'查看足迹':'前往下一关','arrow');
  if($('bonus'))$('bonus').onclick=()=>practice(previous);
  $('post').onclick=()=>share(()=>{
   panel('quiz',s.place+' · 通关','<div class="text"><div id="feedback"></div></div>','',previous);
   reward(trained,previous,true)
  });
  $('next').onclick=()=>{
   if(complete){journal();return}
   let i=(idx+1)%route().stops.length;
   while(passed(i))i=(i+1)%route().stops.length;
   close();select(rid,i,true)
  };
  $('content').scrollTop=$('content').scrollHeight
}
function timeline(){
 const r=route();
 panel('timeline',r.name+' · '+(rid===1?'沿河读诗':'创作年表'),
  '<div class="text"><p>'+r.summary+'</p><div class="steps">'+r.stops.map((s,i)=>{
   const p=book.poems[s.poem-1];
   return '<button class="'+(passed(i)?'pass ':'')+(i===idx?'present':'')+'" data-step="'+i+'"><b>'+(passed(i)?icon('done'):cn[i+1])+'</b><span><small>'+s.year+'　·　'+s.place+'　·　'+p.author+'</small><strong>'+p.title+'</strong><em>'+s.title+'</em></span>'+icon('right')+'</button>'
  }).join('')+'</div></div>',
  btn('liveMap',rid===1?'河道变迁':'3D 山河','layers','minor')+btn('travel','逐站游历','play'));
 all('[data-step]').forEach((b,i)=>b.onclick=()=>{select(rid,i,true);lesson(timeline)});
 $('liveMap').onclick=()=>relief(timeline);$('travel').onclick=autoTour
}
function autoTour(){
 close();fit();let i=0;
 const finish=()=>{clearTimeout(tour);tour=0;$('player')?.remove();$('game').classList.remove('touring');all('.witness').forEach(n=>n.classList.remove('witness'))};
 const next=()=>{
  if(i>=route().stops.length){finish();msg('全程已览 · 选择地名入关');return}
  select(rid,i++,false);
  $('game').classList.add('touring');
  all('.pin').slice(0,i-1).forEach(el=>el.classList.add('witness'));
  all('.leg').slice(0,i-1).forEach(el=>el.classList.add('witness'));
  if(!$('player')){
   const b=document.createElement('button');b.id='player';$('game').append(b);
   b.onclick=finish
  }
  $('player').innerHTML=icon('stop')+'停止游历　'+i+' / '+route().stops.length;
  tour=setTimeout(next,4000)
 };
 next()
}
$('game').addEventListener('pointerdown',e=>{if(tour&&!e.target.closest('#player'))$('player')?.click()},true);
$('trail').onclick=timeline;
function journal(){
 const today=new Date(),d=new Date(),days=Object.keys(record.days).sort().reverse();
 let streak=0;
 if(!record.days[date(d)])d.setDate(d.getDate()-1);
 while(record.days[date(d)]){streak++;d.setDate(d.getDate()-1)}
 const calendar=Array.from({length:7},(_,i)=>{
  const day=new Date(today);day.setDate(today.getDate()+i-6);
  return '<div class="'+(record.days[date(day)]?'marked':'')+'"><small>'+(i===6?'今天':'周'+'日一二三四五六'[day.getDay()])+'</small><b>'+day.getDate()+'</b></div>'
 }).join('');
 panel('journal','我的足迹','<div class="text"><div class="totals">'+[[Object.keys(record.done).length,'枚印章'],[days.length,'天打卡'],[streak,'天连续']].map(([n,u])=>'<div><b>'+n+'</b>'+u+'</div>').join('')+'</div>'+
 '<div class="calendar">'+calendar+'</div><p>'+(record.days[date(today)]?'今日已打卡 · 读过 '+record.days[date(today)].length+' 关':'完成答题或研习，即可打卡。')+'</p>'+
 routes.map((r,j)=>'<h4>'+r.name+'　<small>'+completed(r).length+' / '+r.stops.length+'</small></h4><div class="stamps">'+r.stops.map((s,i)=>'<button data-log="'+j+','+i+'" class="'+(passed(i,r)?'earned':'')+'">'+s.place+'</button>').join('')+'</div>').join('')+
 '<p class="journalExtra">研习 '+Object.keys(record.mastery).length+' / 22　·　识人 '+Explorer.awards+' / '+POETS.links.length+'</p><h4>打卡记录</h4>'+(days.length?days.map(day=>'<div class="history"><small>'+day+'</small>'+record.days[day].map(k=>{const [r,i]=parse(k);return '《'+book.poems[routes[r].stops[i].poem-1].title+'》'}).join('、')+'</div>').join(''):'<p>等你留下第一枚印章。</p>')+
 '<p class="fine">'+(persist?'学习记录保存在本机当前浏览器，清除网站数据后会丢失。':'当前浏览器未允许保存，记录仅在本次打开时有效。')+'</p></div>',
 btn('return','继续游历','arrow','minor')+btn('logShare','生成诗笺','share'));
 all('[data-log]').forEach(b=>b.onclick=()=>{const [r,i]=b.dataset.log.split(',').map(Number);select(r,i,true);lesson(journal)});
 $('return').onclick=close;$('logShare').onclick=()=>share(journal)
}
$('log').onclick=journal;
function relief(fromLesson=false){
 const r=route(),river=rid===1;
 panel('relief',r.name+' · 3D 山河',
 '<div id="terrain"></div><div id="geonote">'+(river?'<div id="eras">'+r.eras.map((e,i)=>'<button data-era="'+i+'">'+e.year+'</button>').join('')+'</div><button id="eraVoice">听河史</button><p id="riverNote"></p>':'')+
 '<p id="narrative" hidden></p><div id="geoInfo"></div><small>地形 Mapzen / USGS / NOAA · 水系 Natural Earth<br>点地形读高程，右上切图层。金线黄河，青线长江。山势夸张，绛线按篇章串读。</small></div>',
 btn('resetGeo','全程','map','minor')+btn('fly','漫游','play','minor')+btn('geoGo','入关','arrow'),typeof fromLesson==='function'?fromLesson:null);
 function info(){
  const s=stop(),nature=['曲名借景','地望有异说','支流意象','登楼望河','华山北麓','送别地示意','宴饮地一说'];
  $('geoInfo').innerHTML='<strong>'+s.place+' · '+(river?nature[idx]:poem().title)+'</strong><small>东经 '+s.lon.toFixed(2)+'°　北纬 '+s.lat.toFixed(2)+'°</small>';
  if(river){
   all('#eras button[data-era]').forEach((b,i)=>b.setAttribute('aria-pressed',i===era));
   $('riverNote').textContent=r.eras[era].story
  }
 }
 info();
 terrain=window.createTerrain($('terrain'),i=>{haltStory();select(rid,i,true);info();terrain.focus(i)},haltStory);
 const show=()=>{terrain.show(r,idx,completed(),era);info()};
 show();if(fromLesson&&fromLesson!==timeline&&fromLesson!==domain)terrain.focus(idx);
 all('#eras button[data-era]').forEach((b,i)=>b.onclick=()=>{haltStory();era=i;show()});
 if(river)$('eraVoice').onclick=()=>{
  if(!narration.paused&&!guiding){haltStory();return}
  haltStory();stopRead();terrain.reset();
  function period(i){
   if(!terrain||i>=r.eras.length){haltStory();return}
   era=i;show();$('eraVoice').textContent='停止';
   narration.src='assets/sounds/era-'+era+'.mp3?v=41';
   narration.onended=()=>period(i+1);
   const fail=()=>{if(narration.onerror){haltStory();msg('可点击年代，逐期阅读河道变迁')}};
   narration.onerror=fail;
   narration.play()?.catch(fail)
  }
  period(era)
 };
 $('geoGo').onclick=()=>lesson(()=>relief(fromLesson));$('resetGeo').onclick=()=>{haltStory();terrain.reset()};
 $('fly').onclick=()=>{
  if(guiding){haltStory();return}
  let i=idx;
  function visit(){
   if(!terrain)return;
   if(i>=r.stops.length){haltStory();terrain.reset();msg('本卷游历已结束');return}
   select(rid,i,true);info();terrain.focus(i);i++;
   tellStory(visit)
  }
  visit()
 }
}
$('relief').onclick=()=>relief();
function domain(){
 panel('domain','唐代疆域 · 天宝元年',
 '<div id="scrollMap"><img src="assets/journey/742-labeled.svg" alt="天宝元年唐十五道与两京位置示意"></div><div class="text"><p>天宝元年（742），朱印标出长安与洛阳，虚线分示十五道。放大舆图，沿青点找找诗人游历的地方。水系只供定位。</p><small>底图 Shibo77（CC0），据 Yug 原作。标注版 CC BY-SA 3.0。首页为地形与读诗站点，古地名采用近似位置。</small></div>',
 btn('magnify','放大舆图','plus','minor')+btn('to3D','3D 山河','layers'));
 // Some hosts register .svg as image/svg rather than image/svg+xml.
 const image=$('scrollMap').querySelector('img');
 image.onerror=async()=>{
  image.onerror=null;
  try{
   const response=await fetch('assets/journey/742-labeled.svg');
   if(!response.ok)throw Error('No map');
   const raw=await response.arrayBuffer();
   if(!image.isConnected)return;
   const handle=URL.createObjectURL(new Blob([raw],{type:'image/svg+xml'}));
   image.src=handle;
   try{await image.decode()}finally{URL.revokeObjectURL(handle)}
  }catch{if(image.isConnected)msg('疆域图未能读取，请检查资源或服务器设置')}
 };
 $('magnify').onclick=()=>{
  const b=$('scrollMap'),large=b.classList.toggle('large');
  $('magnify').innerHTML=(large?'缩小舆图':'放大舆图')+icon(large?'minus':'plus');
  b.scrollLeft=(b.scrollWidth-b.clientWidth)*.66;b.scrollTop=(b.scrollHeight-b.clientHeight)*.53
 };
 $('scrollMap').ondblclick=()=>$('magnify').click();
 $('to3D').onclick=()=>relief(domain)
}
$('domain').onclick=domain;
async function share(previous=null){
 panel('share','分享诗笺','<div id="motion" hidden></div><div id="poster">正在落墨…</div><div class="cardSwitch"><button id="switchFormat" hidden>看动态</button><button id="saveClip" hidden>导出短片</button><small id="saveHint">长按可保存图片</small></div>',btn('download','保存图片','save','minor')+btn('send','分享','share'),previous);
 const holder=$('poster');
 $('download').disabled=$('send').disabled=true;
 try{
  await document.fonts?.ready;
  const params={route:route(),index:idx,poem:poem(),done:passed(),days:Object.keys(record.days).length,date:date(new Date()).replaceAll('-','.')};
  const blob=await window.makePoster(params);
  if(!holder.isConnected)return;
  posterURL=URL.createObjectURL(blob);
  holder.innerHTML='<img src="'+posterURL+'" alt="大唐诗路 · '+poem().title+'分享卡">';
  const name='大唐诗路-'+poem().title+'.png';
  $('download').disabled=$('send').disabled=false;
  $('download').onclick=()=>{const a=document.createElement('a');a.href=posterURL;a.download=name;document.body.append(a);a.click();a.remove()};
  startCard(holder,params).catch(()=>{if(holder.isConnected)$('saveHint').textContent='当前设备可保存静态诗笺'});
  const shareText='大唐诗路 · '+stop().place+'｜'+poem().author+'《'+poem().title+'》 '+quote();
  const url=location.protocol.startsWith('http')?location.href:'';
  $('send').textContent=navigator.share?'分享给好友':'复制文案';
  $('send').onclick=async()=>{
   try{
    if(navigator.share){
     const files=[new File([blob],name,{type:blob.type})];
     if(navigator.canShare?.({files}))await navigator.share({files,title:'大唐诗路',text:shareText});
     else await navigator.share({title:'大唐诗路',text:shareText,...(url?{url}:{})})
    }else{
     await navigator.clipboard.writeText(shareText+(url?' '+url:''));msg('文案已复制')
    }
   }catch(e){if(e.name!=='AbortError')msg('可长按保存诗笺后分享')}
  }
 }catch(e){if(holder.isConnected)holder.textContent='诗笺生成失败，请检查本地画面是否完整。';console.error(e)}
}
async function startCard(holder,params){
 const hero=$('motion'),card=await mountMotionCard(hero,params);
 if(!holder.isConnected){card.destroy();return}
 motionCard=card;
 const toggle=$('switchFormat'),video=$('saveClip'),hint=$('saveHint');
 function display(animated){
  holder.hidden=animated;hero.hidden=!animated;
  if(card.paused===animated)card.togglePause();
  toggle.textContent=animated?'看静图':'看动态';
  hint.textContent=animated?'轻触播放 / 暂停':'长按可保存图片'
 }
 toggle.hidden=false;toggle.onclick=()=>display(!holder.hidden);
 hero.onclick=()=>{card.togglePause();hint.textContent=card.paused?'轻触继续播放':'轻触暂停'};
 display(!matchMedia('(prefers-reduced-motion: reduce)').matches);
 video.hidden=!card.canExport;
 video.onclick=async()=>{
  const status=video.dataset.busy;
  if(status){card.cancelExport();return}
  display(true);video.dataset.busy='yes';toggle.disabled=true;video.textContent='取消导出';
  hero.style.pointerEvents='none';
  try{
   const blob=await card.exportVideo(t=>{hint.textContent='制作中 '+Math.round(t*100)+'%'});
   if(!holder.isConnected)return;
   const handle=URL.createObjectURL(blob),a=document.createElement('a');
   a.href=handle;a.download='大唐诗路-'+params.poem.title+(blob.type.includes('mp4')?'.mp4':'.webm');
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(handle),30000);
   hint.textContent='已生成 8 秒短片'
  }catch(e){hint.textContent=e.name==='AbortError'?'已取消':'未能导出，可保存图片'}
  finally{video.dataset.busy='';toggle.disabled=false;video.textContent='导出短片';hero.style.pointerEvents=''}
 }
}
$('share').onclick=()=>share();
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){stepBack();return}
 if(Explorer.active)return;
 if(!mode&&['ArrowLeft','ArrowRight'].includes(e.key)){
  $('player')?.click();select(rid,(idx+(e.key==='ArrowLeft'?-1:1)+route().stops.length)%route().stops.length,true)
 }
 if(mode&&e.key==='Tab'){
  const focusable=all('#sheet button:not(:disabled)').filter(el=>el.offsetWidth),first=focusable[0],last=focusable[focusable.length-1];
  if((e.shiftKey&&document.activeElement===first)||(!e.shiftKey&&document.activeElement===last)){e.preventDefault();(e.shiftKey?last:first).focus()}
 }
});
function enter(){
 const [r,i]=parse(location.hash)||parse(record.last)||[0,0];
 if(mode)close();select(r,i,true,true)
}
window.addEventListener('hashchange',()=>{
 if(history.state?.poetry||mode||Explorer.active)return;
 if(location.hash==='#'+key())return;
 enter()
});
window.addEventListener('resize',fit);
window.addEventListener('pageshow',e=>{if(e.persisted)enter()});
enter();document.fonts?.ready.then(fit)
})();
