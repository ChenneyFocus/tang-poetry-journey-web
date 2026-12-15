let tabStamp=0,layoutKey='',lastFocus,libraryState,resizeTimer,idleTimer;
const duo={
2:[['太阳靠着山，一点一点不见了。','把一个圆圆的拳头慢慢藏到另一只手后面。'],['黄河弯了个弯，跑到海里去了。','大人伸出手掌，孩子用指头在掌心画弯弯的河。'],['还想再看远一点。','把小手搭在眉毛上，一起看向远处。'],['往上，再高一层！','两只手掌轮流叠高，最后一个“楼”字留给孩子。']],
11:[['月光洒到了床前。','把手心摊开，好像接住了一小片月光。'],['白白的，像一层霜。','指尖轻轻划过手背，读“霜”时慢一点。'],['抬起头，看月亮。','和孩子一起抬头，用双手围出圆月。'],['低下头，想起家。','把两只小手合在胸前，轻轻抱一抱。']],
18:[['春天暖暖的，一觉睡到天亮。','闭眼假装睡觉，听到“晓”再慢慢睁开。'],['小鸟在这边唱，又在那边唱。','换两个方向轻轻学鸟叫，让孩子跟着转头。'],['昨晚有风，窗上有小雨点。','嘴里轻轻吹风，指尖在桌面敲出细雨声。'],['一片花瓣，慢慢落下来了。','张开手指，从肩膀旁边飘落在膝盖上。']],
20:[['远远的山，安静了。','用手掌画一排山峰，声音慢慢变轻。'],['弯弯的小路，也静悄悄。','两根手指交替走几步，读到“灭”时停住。'],['只有一条小船，上面坐着一位老爷爷。','双手拢成一条小船，再把双手扣到头顶当斗笠。'],['雪花落下来，他还在等小鱼。','食指当钓竿，另一只手扮雪花，安静等一会儿。']],
89:[['雨停了，山里好清凉。','手指轻敲三下再停住。'],['天快黑了，秋天到了。','双臂环抱，感受傍晚的凉。'],['月光从松枝间照进来。','手指当松针，透过手指的缝隙看画里的光。'],['清清的水从石头上流过去。','一只手握拳，另一只手沿着拳头滑下。'],['竹林里传来了人声。','向着画中的竹林侧耳听。'],['莲叶一动，小船出来了。','双手合拢，又慢慢分开。'],['春天的花尽管去休息吧。','用手掌轻轻盖住一朵想象中的花。'],['山里真好，再坐一会儿吧。','念完最后一句，留几秒钟安静看画。']]
};
// Store data only. A long trail of detached maps would keep all their canvases
// and event handlers alive on a phone.
const readerTrail=[];
let readingTicket=0,historyReturn=false;
let readerReady=false,restoring=false,readGraph,studySpot,notifyQueued=false;
function transientPanel(){return ['shelf','routes','settings'].includes(panel)}
function rememberReader(trigger=document.activeElement){
 if(!readerReady||restoring||!p||transientPanel())return;
 readerTrail.push({
  id:p.id,pos,queue,routeName,curScene,curPlace,loop,panel,spot:studySpot,
  graph:panel==='atlas'?readGraph():null,scroll:inner.scrollTop,tabs:$('tabs').scrollLeft,
  focus:panel?[...drawer.querySelectorAll('button,input')].indexOf(trigger):trigger?.id
 });
 if(readerTrail.length>100)readerTrail.shift()
}
// A reading branch is distinct from the previous/next order of an anthology.
function relatedReading(items,label,id){
 if(restoring||root.classList.contains('loading'))return;
 rememberReader();
 const saved=readerTrail.at(-1);
 if(saved&&!readerEmbedded){
  const ticket=++readingTicket;
  try{
   history.replaceState({...history.state,returnTicket:ticket},'',location.href);
   history.pushState({fromTicket:ticket},'','#poem-'+id);
   saved.ticket=ticket;
  }catch{} // A file viewer can disallow history changes.
 }
 resetList();openSelection(items,label,id)
}
function sourceIndex(){
 for(let i=readerTrail.length-1;i>=0;i--){
  const s=readerTrail[i];
  if(s.graph)return -1;
  if(s.id!==p.id)return i
 }
 return -1
}
function lastGraph(){
 for(let i=readerTrail.length-1;i>=0;i--)if(readerTrail[i].graph)return i;
 return -1
}
function syncReader(){
 if(!readerReady||restoring||notifyQueued)return;
 notifyQueued=true;
 queueMicrotask(()=>{
  notifyQueued=false;
  if(!readerReady||restoring||!p||root.classList.contains('loading'))return;
  const id=panel==='atlas'?readGraph().id:p.id;
  const at=sourceIndex(),source=$('sourceReturn');
  source.hidden=panel!==''||at<0;
  if(!source.hidden){
   const prev=byId(readerTrail[at].id);
   source.title=source.ariaLabel='返回《'+prev.title+'》';
   source.textContent='‹ 回到《'+(prev.title.length>7?prev.title.slice(0,6)+'…':prev.title)+'》'
  }
  $('atlasReturn').hidden=panel!==''||lastGraph()<0;
  readerMessage('poetry-state',{id,panel,canBack:readerTrail.length>0||transientPanel()})
 })
}
async function restoreReader(at=readerTrail.length-1){
 if(restoring||at<0)return;
 const s=readerTrail[at];
 if(!s)return;
 if(!readerEmbedded&&s.ticket&&history.state?.fromTicket===s.ticket&&at===readerTrail.length-1){
  history.back();return
 }
 restoring=true;
 try{
  pause();dismiss();
  queue=s.queue;routeName=s.routeName;curScene=s.curScene;curPlace=s.curPlace;setLoop(s.loop);
  if(p.id!==s.id||root.classList.contains('loading'))await openPoem(s.id);
  if(p.id!==s.id)return;
  readerTrail.splice(at);
  $('prev').disabled=$('next').disabled=queue.length<2;
  seek(s.pos);lineCenter(false);
  if(s.graph)graphPage(s.graph.id,s.graph.key,s.graph);
  else if(s.panel)study(s.panel,s.spot);
  if(s.panel){
   inner.scrollTop=s.scroll;$('tabs').scrollLeft=s.tabs;
   drawer.querySelectorAll('button,input')[s.focus]?.focus({preventScroll:true})
  }else $(s.focus)?.focus({preventScroll:true})
 }finally{restoring=false;syncReader()}
}
function readerBack(){
 if(transientPanel())dismiss();
 else if(readerTrail.length)restoreReader();
 else if(readerEmbedded)exitReader();
 else dismiss()
}
on('sourceReturn',()=>restoreReader(sourceIndex()));
on('atlasReturn',()=>restoreReader(lastGraph()));
if(readerEmbedded){
 root.classList.add('inReader');
 window.addEventListener('message',event=>{
  if(event.source!==parent||event.origin!==readerOrigin)return;
  if(event.data?.type==='poetry-back')readerBack()
  else if(event.data?.type==='poetry-pause')pause()
 })
}
function openPanel(name,title,style=''){
 if(name!==panel&&!['shelf','routes','settings'].includes(name))rememberReader();
 readGraph=null;
 if(!panel)lastFocus=document.activeElement;clearTimeout(timer);$('message').classList.remove('on');
 q('main').inert=true;panel=name;drawer.inert=false;drawer.className='open '+style;$('veil').classList.add('open');txt('panelName',title);
 $('tabs').replaceChildren();inner.replaceChildren();inner.scrollTop=0;tabStamp++;
 $('close').focus({preventScroll:true});syncReader()
}
function dismiss(){
 if(!panel)return;
 q('main').inert=false;tabStamp++;drawer.inert=true;drawer.classList.remove('open');$('veil').classList.remove('open');panel='';
 if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});inner.replaceChildren();
 $('tabs').replaceChildren();readGraph=null;syncReader()
}
function closeDrawer(){
 if(panel==='atlas')rememberReader();
 else if(!transientPanel()){
  // Close all tabs for this poem together, without losing an earlier map.
  let i=readerTrail.length-1;
  while(i>=0&&readerTrail[i].panel&&!readerTrail[i].graph&&readerTrail[i].id===p.id)i--;
  if(i>=0&&!readerTrail[i].panel&&readerTrail[i].id===p.id)readerTrail.splice(i);
  else rememberReader()
 }
 dismiss()
}
on('close',closeDrawer);on('veil',closeDrawer);
function ref(href,name){let a=tag('a','',name);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a}
function navTabs(choices,chosen,handle){
 const area=$('tabs');area.replaceChildren();
 for(let [key,value] of Object.entries(choices)){
  const b=button(value,()=>handle(key),key===chosen?'on':'');b.setAttribute('aria-pressed',key===chosen);area.append(b)
 }
}
function openSelection(items,label,n=items[0]?.id,resume=false){
 if(!items.length)return;
 queue=items;routeName=label;dismiss();root.classList.remove('pure');$('pure').querySelector('span').textContent='入画';
 if(stage.mode)world();openPoem(n,resume);
}
function resetList(){queue=all;routeName=curScene=curPlace=''}
function readfrom(i){rememberReader();dismiss();if(playing)pause();seek(starts[i]);start()}
function updateGuide(){
 let part=$('cue');if(!part)return;
 part.replaceChildren();
 let entry=duo[p.id]?.[index];
 part.append(tag('small','context','第 '+(index+1)+' 句　／　共 '+p.lines.length+' 句'),tag('h3','',p.lines[index]),tag('small','',p.py[index].join('　')));
 if(entry)part.append(tag('p','excerpt',entry[0]),tag('p','',entry[1]));
 else{
   const rhythm=p.py[index].length;
   let mark=rhythm===5?[2,3]:rhythm===7?[2,2,3]:[Math.floor(rhythm/2),Math.ceil(rhythm/2)];
   let a=0;let meter=mark.map(t=>{let w=p.lines[index].slice(a,a+t);a+=t;return w}).join('　/　');
   part.append(tag('p','excerpt',meter),tag('p','',cueGesture(p.lines[index],index)));
 }
 const row=tag('div');
 const left=button('上一句',()=>seek(starts[index-1]),'pill'),right=button('下一句',()=>seek(starts[index+1]),'pill');
 left.disabled=index===0;right.disabled=index===p.lines.length-1;row.append(left,button('从这句读',()=>readfrom(index),'action'),right);part.append(row)
}
function study(which='meaning',spot){
 if(!p)return;
 if(which==='atlas')return graphPage(p.id);
 if(playing&&which!=='guide')pause();
 openPanel(which,which==='person'?p.author:which==='guide'?'亲子共读':which==='detail'?'画中寻迹':'诗笺');
 studySpot=spot;
 let opts={meaning:'诗眼',notes:'逐句',crit:'对读',guide:'共读',person:'诗人',atlas:'图谱'};
 if(which==='detail')opts={detail:spot[2],...opts};
 navTabs(opts,which,t=>study(t,spot));
 if(which==='person'){
  if(readerEmbedded)inner.append(button('人物关系 · 从'+p.author+'读开去　→',
    ()=>readerMessage('poetry-people',{id:p.id}),'action readerPeople'));
  const profile=window.PoetPage?.render(p.author,{open:true,face:true,context:p.lines.join('')});
  if(profile){
   const card=add('div');card.innerHTML=profile;
   const records=[...(window.POET_ENCOUNTERS||[]),...(window.POETS?.links||[])].filter(e=>e.a===p.author||e.b===p.author);
   if(records.length){
    add('h3','人物与诗缘');
    for(const e of records){
     const d=add('details','','peerStory');
     if(e===records[0]&&e.textOnly)d.open=true;
     d.append(tag('summary','',e.a+' · '+e.b+'　'+e.label),tag('p','',e.story),tag('small','','据 '+e.source));
     if(e.url&&/^https?:/.test(e.url))d.append(ref(e.url,'查阅文献 ↗'));
     const ids=e.poems.map(byId).filter(Boolean);
     for(const x of ids)if(x.id!==p.id)d.append(button(x.author+'《'+x.title+'》',()=>relatedReading(ids,e.label,x.id),'pill'));
    }
   }
   const original=add('details','','peerStory');
   original.append(tag('summary','','选本小传 · 原文'),tag('p','',book.authors[p.author]));
  }else{add('small','题署与小传 · 古籍摘录或编者简记','context');add('p',book.authors[p.author],'excerpt')}
  const other=all.filter(x=>x.author===p.author&&x!==p&&p.author!=='佚名');
  if(other.length){
   add('h3','同一支笔下的唐诗');add('small','另收录 '+other.length+' 首，点选进入同作者选集。');
   const links=add('div','','also');
   for(let a of other)links.append(button(a.title,()=>relatedReading(all.filter(x=>x.author===p.author),p.author,a.id),'pill'))
  }
  add('small','古籍记述与现代研究或有出入。').append('　',ref('https://github.com/chinese-poetry/chinese-poetry/blob/master/全唐诗/authors.tang.json','查阅底本'));
  return
 }
 add('small','唐 · '+p.author+'　　'+p.genre,'context');add('h3','《'+p.title+'》');
 if(which==='detail'){
  add('p',p.lines[spot[4]],'excerpt');add('h3',spot[2]);add('p',spot[3]);
  if(p.id===2)add('small','地理延伸　').append(ref('https://www.mct.gov.cn/whzx/qgwhxxlb/sx/202411/t20241114_956277.htm','山西黄河文化与鹳雀楼'));
  if(p.id===20)add('small','延伸阅读　').append(ref('https://www.yzcity.gov.cn/cnyz/lwh/200509/2c63fe31dd924fb9abdce14353d745d1.shtml','永州与《江雪》'));
  if(p.id===11||p.id===18)add('small','诗歌流传　').append(ref('https://newsroom.fudan.edu.cn/_s3/2023/0828/c31a136030/page.psp','唐诗名篇在历史上的演进'));
  inner.append(button('从这里播放',()=>readfrom(spot[4]),'action'));return
 }
 if(which==='guide'){
  add('p',p.tip,'excerpt');add('div').id='cue';updateGuide();
  if(p.motifs.length){add('h3','画面里的意象');add('p',p.motifs.slice(0,10).join('　·　'))}
  const nearby=all.filter(a=>a!==p&&a.places.includes(p.places[0])&&a.scenes.includes(p.scenes[0]));
  if(nearby.length){add('h3','同境再读');for(let a of nearby.slice(0,4))inner.append(button(a.title,()=>relatedReading([p,...nearby],p.places[0],a.id),'pill'))}
  return
 }
 
 showStudy(which)
}
on('author',()=>study('person'));on('guide',()=>study('guide'));on('meaning',()=>study('meaning'));
function thumbnail(p){
 const box=tag('div','mini'),img=new Image(),r=scene(p.id);
 box.dataset.folio=number(p.id);img.alt=p.title+' · '+p.tip;img.className='hero';img.decoding='async';
 img.style.objectPosition=r.focalUV.map(v=>v*100+'%').join(' ');
 img.src=r.url;box.append(img);return box
}
const curated=[2,18,20,11,89,6,4,7,46,40,68,313,17,24,95,127,141,190,192,228,251,250,298,293];
const first=curated.map(byId),normalize=s=>s.replace(/[《》、，。！；？·\s]/g,'');
function shelve(fav=false,wantFocus=false){
 pause();openPanel('shelf',fav?'藏诗':'诗词长廊','browse');
 
 function menu(){
  navTabs({selected:'精读推荐',all:'原卷顺序',current:'当前选集',favorites:'我的收藏'},view,t=>{view=t;page=0;menu();paint()})
 }
 const last=!fav&&!wantFocus&&libraryState?.view!=='favorites'?libraryState:null;
 let view=fav?'favorites':last?.view||'selected',page=last?.page||0;
 menu();
 const filters=add('div','','filters'),find=tag('label','find'),input=tag('input');
 find.innerHTML='<i>'+icon('search')+'</i>';input.type='search';input.placeholder='搜诗题、作者或诗句';input.ariaLabel='搜索';find.append(input);filters.append(find);
 function select(name,options){
  const s=tag('select');s.ariaLabel=name;s.add(new Option('全部'+name,''));for(let key of options)s.add(new Option(key,key));s.onchange=()=>{page=0;paint()};filters.append(s);return s
 }
 const listOf=key=>[...new Set(all.flatMap(a=>a[key]))],s=select('情景',listOf('scenes')),where=select('场域',listOf('places')),form=select('体裁',Object.keys(short));
 if(last){input.value=last.search;s.value=last.scene;where.value=last.place;form.value=last.genre}
 let clear=button('重置',()=>{libraryState=null;s.value=where.value=input.value=form.value='';view='all';page=0;menu();paint()});filters.append(clear);
 let count=add('small'),grid=add('div','','grid'),pages=add('div','','paging'),found;
 function selectPoem(a){
   if(!a)return;curScene=s.value;curPlace=where.value;
   let name=[s.value,where.value,form.value].filter(Boolean).join(' · ')||(view==='current'?routeName:view==='favorites'?'收藏':view==='all'?'原卷顺序':'精读推荐');
   libraryState={view,page,search:input.value,scene:s.value,place:where.value,genre:form.value,scroll:inner.scrollTop};
   openSelection(found,name,a.id)
 }
 function paint(){
  let z=normalize(input.value),base=view==='favorites'?all.filter(x=>faves.has(x.id)):view==='current'?queue:view==='selected'?[...first,...all.filter(x=>!first.includes(x))]:all;
  found=base.filter(x=>(!z||normalize(x.title+x.author+x.lines.join('')).includes(z)||number(x.id)===z)&&(!s.value||x.scenes.includes(s.value))&&(!where.value||x.places.includes(where.value))&&(!form.value||x.genre===form.value));
  let limit=12,max=Math.ceil(found.length/limit);page=Math.max(0,Math.min(page,max-1));
  count.textContent=(view==='current'&&routeName?routeName+'　·　':'')+'共 '+found.length+' 首'+(found.length?'　　选中诗后，上一首和下一首在本组内切换。':'');
  grid.replaceChildren();pages.replaceChildren();
  for(let item of found.slice(page*limit,(page+1)*limit)){
   let b=button('',()=>selectPoem(item),'tile');b.title=item.title+' · '+item.author;
   const verse=item.lines[item.lens?.[1]?.[0]||0]||item.lines[0];
   b.append(thumbnail(item),tag('strong','',item.title),tag('span','verseCue',verse.replace(/[，。！？；]$/,'')),tag('small','',item.author+'　·　'+item.scenes[0]+'　·　'+item.places[0]));grid.append(b)
  }
  if(!found.length){pages.append(button(view==='favorites'?'还没有匹配的收藏，去诗库看看':'没有匹配的诗，清空筛选',()=>clear.click(),'pill'))}
  if(max>1){
   let prev=button('上一页',()=>{page--;paint()}),next=button('下一页',()=>{page++;paint()});
   prev.disabled=!page;next.disabled=page>=max-1;
   const jump=tag('select','jumpPage');jump.ariaLabel='直达画页';
   for(let i=0;i<max;i++)jump.add(new Option('第 '+(i+1)+' / '+max+' 页',i,false,i===page));
   jump.onchange=()=>{page=+jump.value;paint();pages.querySelector('select').focus({preventScroll:true})};
   pages.append(prev,jump,next)
  }
  inner.scrollTop=0
 }
 if(last)requestAnimationFrame(()=>{if(panel==='shelf')inner.scrollTop=last.scroll});
 input.oninput=e=>{if(!e.isComposing){page=0;paint()}};input.oncompositionend=()=>{page=0;paint()};
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();e.stopPropagation();selectPoem(found[0])}};paint();if(wantFocus)input.focus()
}
on('library',()=>shelve());on('search',()=>shelve(false,true));on('shelf',()=>shelve(true));on('read',()=>dismiss());
on('routes',()=>{
 pause();openPanel('routes','共读路线','browse');
 add('small','一起看一幅画，读一两句。选中路线后可以按顺序翻阅，也可以打开连续播放。');
 for(let g of book.routes){
  let b=button('',()=>{resetList();openSelection(g.ids.map(byId),g.name);toast(g.name+' · '+g.ids.length+' 首')},'route'),info=tag('div');
  info.append(tag('strong','',g.name+'　·　'+g.ids.length+' 首'),tag('small','',g.note),tag('em','',g.ids.map(i=>'《'+byId(i).title+'》').join(' ')));
  b.append(thumbnail(byId(g.ids[0])),info);inner.append(b)
 }
});

function world(){
 const y=!stage.mode;
 stage.setMode(+y);root.classList.toggle('cloud',y);check('world',y);$('world').querySelector('span').textContent=y?'原景':'金砂';
 if(y)toast('拖动转景 · 双指或滚轮缩放 · 双击复位')
}
on('atlas',()=>graphPage(p?.id||2));on('world',world);
function pure(){
 const y=root.classList.toggle('pure');$('pure').querySelector('span').textContent=y?'返卷':'入画';check('pure',y);interact()
}
on('pure',pure);
function interact(){
 root.classList.remove('idle');clearTimeout(idleTimer);
 if(root.classList.contains('pure')&&playing)idleTimer=setTimeout(()=>root.classList.add('idle'),3300)
}
function settings(){
 openPanel('settings','阅读设置');
 const line=(label,name,fn)=>{
  let row=add('div','','split');row.append(tag('span','',label),button(name,()=>{fn();settings()}))
 };
 line('逐字拼音',$('lines').classList.contains('phon')?'显示':'关闭',togglePy);
 line('动态视角与粒子',stage.active?'开启':'静止',()=>{stage.motion(!stage.active);root.classList.toggle('still',!stage.active)});
 line('播放方式',['读完暂停','单首循环','选集连播'][loop],()=>$('loop').click());
 line('当前选集',(routeName||'全部')+' · '+queue.length+' 首　重置',()=>{resetList();$('prev').disabled=$('next').disabled=false});
 add('h3','赏读手记');add('p','空格播放，左右键换诗，上下键切句。P 开关拼音，K 看图谱，G 看金砂，I 入画，F 全屏，/ 搜索。播放时的琴音按五声音阶实时合成。朗读使用系统普通话语音，多音字可能存在偏差。');
 add('small','宽幅新画与程序山水均为意境创作。'+(stage.gl?'当前使用 WebGL 2。':'当前使用兼容画布。'));
 add('h3','本卷出处');add('small','唐诗、小传参校 ').append(ref('https://github.com/chinese-poetry/chinese-poetry','chinese-poetry'),'。细读为编者赏读，点图谱可核对诗句、编选分组和词频。')
}
async function full(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{pure();toast('当前浏览器限制全屏，已切换为入画视图')}
}
on('fs',full);
document.addEventListener('fullscreenchange',()=>{setIcon('fs',document.fullscreenElement?'exit':'screen');$('fs').ariaLabel=document.fullscreenElement?'退出全屏':'全屏'});
document.addEventListener('pointermove',e=>{
 if(panel)return;interact();
 if(e.pointerType==='touch'&&!e.buttons)return;
 if(e.target.closest('#reading,footer,header,button'))return;
 stage.pointer(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1)
},{passive:true});
document.addEventListener('pointerdown',interact);
document.addEventListener('pointerup',e=>{if(e.pointerType==='touch')stage.pointer(0,0)});
document.addEventListener('pointerleave',()=>stage.pointer(0,0));
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
 if(e.key==='Escape'){
  if(readerEmbedded){e.preventDefault();readerBack()}
  else if(panel)closeDrawer();else if(root.classList.contains('pure'))pure();else if(stage.mode)world();else if(readerTrail.length)restoreReader();
  return
 }
 if(panel||!p||e.target.matches('input')&&e.key.startsWith('Arrow'))return;
 if(e.key===' '&&e.target.matches('button:focus-visible')&&e.target!==$('play'))return;
 const f={' ':toggle,arrowleft:()=>change(-1),arrowright:()=>change(1),arrowdown:()=>seek(starts[Math.min(index+1,p.lines.length-1)]),arrowup:()=>seek(starts[Math.max(0,index-1)]),k:()=>graphPage(p.id),p:togglePy,f:full,i:pure,g:world,'/':()=>shelve(false,true)}[e.key.toLowerCase()];
 if(f){e.preventDefault();f();interact()}
});
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{
 document.querySelectorAll('.verse').forEach(b=>{
 if(b.children.length>9)b.style.setProperty('--cell','min('+((innerWidth<760?77:39)/b.children.length)+'vw, '+(47/b.children.length)+'svh)')
 });lineCenter(false)},160)});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function enterPage(){
 readerReady=false;readerTrail.length=0;
 let id=Number(location.hash.match(/poem-(\d+)/)?.[1]||2);
 const dest=location.hash.split('-')[2];
 resetList();dismiss();openPoem(byId(id)?id:2).then(()=>{
  if(!p)return;
  if(dest==='atlas')graphPage(p.id);else if(dest==='meaning')study('meaning');
  readerReady=true;syncReader()
 })
}
if(!readerEmbedded){
 window.addEventListener('popstate',e=>{
  if(!e.state?.returnTicket)return;
  const at=readerTrail.findIndex(s=>s.ticket===e.state.returnTicket);
  if(at<0||location.hash!=='#poem-'+readerTrail[at].id)return;
  historyReturn=location.hash;restoreReader(at)
 });
 window.addEventListener('hashchange',()=>{
  if(historyReturn===location.hash){historyReturn=false;return}
  historyReturn=false;enterPage()
 })
}
for(let id of ['voice','music','loop'])check(id,false);
root.classList.toggle('still',!stage.active);enterPage();
const gesture=[
 ['风|吹|凉|寒|冷','把手放在脸颊旁，轻轻吹一口气。读到“$”时让手也动起来。'],
 ['叶|花|桃|柳|草|莲|荷|竹|树|梅','轻声念到“$”，让一只手从合拢的小芽，慢慢舒展成叶子。'],
 ['月|星|日|明|光|照','读到“$”，把两只手围成一个圆，轻轻举到眼前。'],
 ['江|河|溪|水|海|泉|波|湖|舟|流|船|帆|潮','让手心上下起伏，像小船经过水面。把“$”字舒展开来读。'],
 ['声|鸣|啼|笛|钟|鼓|听|歌|曲|琴','听到“$”，把一只手拢在耳后。再等一小会儿，听一听周围的声音。'],
 ['雨|雪|霜|露|落','听到“$”，让指尖从高处慢慢落下，在膝上点两下。'],
 ['燕|雁|鸟|飞|鹤|莺|鸥|鸿|鹭|鹃','双手交叠，两边手指当翅膀，念到“$”时轻轻扇动。'],
 ['山|高|峰|云|天|楼|台|上|登|岭|远','读到“$”，双手轻轻举高，视线跟着手指往远处走。'],
 ['归|家|思|母|亲|忆|乡|抱','在“$”字后停一拍，和身边的人轻轻靠一靠。'],
 ['客|来|行|去|别|路|回|送|马|游|步','用两根手指在掌上走一走，读到“$”先停一停。'],
 ['红|青|碧|绿|白|黄|蓝|紫|朱','把“$”字念得亮一点，一起在身边找同样的颜色。']
];
function cueGesture(s,i){
 for(let [r,h] of gesture){const ch=s.match(new RegExp(r))?.[0];if(ch)return h.replace('$',ch)}
 return [ '大人念上半句，孩子轻轻接住最后一个“$”字。','把“$”读慢一点。再用平常说话的声音把这句念一遍。','先在掌心打两下拍子，停下来，把末尾的“$”字读长。','让孩子靠在肩头，念完“$”以后安静一小会儿。'][i%4].replace('$',s.at(-2))
}
