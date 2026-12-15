// The map, a lesson, a verse graph and its social graph are separate layers.
// Keep live frames mounted, including under file:// where frame DOM is inaccessible.
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const historical=window.POETS.links,bio={...window.POETS.people},names=Object.keys(bio),extra=window.POET_ENCOUNTERS,links=[...historical,...extra];
 const byText=Object.keys(book.authors).filter(x=>!bio[x]);
 for(const n of byText){
  const paragraphs=book.authors[n].match(/[^。！？]+[。！？]?/g)||[book.authors[n]];
  bio[n]={role:n==='佚名'?'选本题署':'选本小传',intro:window.POET_PROFILES[n]?.intro||paragraphs.slice(0,3).join('')}
 }
 // Build only textual parallels where we have no documented interpersonal edge.
 // Use explicit verse offsets from the local graph. Never infer a meeting from a shared word.
 const parallels=new Map(),keys=new Map(),verses=new Map();
 for(const [id,k,offsets] of book.graph.edges){
  const t=book.graph.nodes[k].type;
  if(!['诗中词','情景','场域','体裁'].includes(t))continue;
  if(!keys.has(id))keys.set(id,new Map());
  if(!verses.has(k))verses.set(k,new Map());
  keys.get(id).set(k,offsets);verses.get(k).set(id,offsets)
 }
 function bindTexts(id){
  if(parallels.has(id))return parallels.get(id);
  const a=book.poems[id-1],candidates=[];
  for(const [k,lines] of keys.get(id)){
   const {label,type,count}=book.graph.nodes[k];
   for(const [num,otherLines] of verses.get(k)){
    const b=book.poems[num-1];
    if(b.author===a.author)continue;
    const term=type==='诗中词',score=(term?300+Math.min(label.length,3)*28:type==='情景'?150:type==='场域'?100:0)
      +(names.includes(b.author)?15:0)-Math.log(1+count)*5;
    const labelText=term?'同写「'+label+'」':'同属'+type+'「'+label+'」';
    const example=(p,indices)=>p.author+'《'+p.title+'》中有“'+p.lines[indices[0]??p.lens[1][0]].replace(/[，。！？；]$/,'')+'”。';
    candidates.push({score,a:a.author,b:b.author,kind:term?'同词':'对读',label:labelText,
      story:example(a,lines)+example(b,otherLines)+(term?'看看同一个词在两处分别写了什么，又让你读出了怎样的心情？':'把两首诗连起来读，看看它们在哪一句转向了不同的心情。'),
      source:'本地选本 · '+type+'索引，仅供作品对读，不据此推断两人相识。',poems:[id,num],textOnly:true})
   }
  }
  const group=[],authors=new Set();
  for(const item of candidates.sort((x,y)=>y.score-x.score)){
   if(authors.has(item.b))continue;
   group.push(item);authors.add(item.b);links.push(item);
   if(group.length===4)break
  }
  parallels.set(id,group);return group
 }
 const other=(link,n)=>link.a===n?link.b:link.a;
 const poemURL=id=>(book.depth[id]?'assets/art/':'assets/landscapes/')+String(id).padStart(3,'0')+(book.depth[id]?'.png':'.webp');
 function relatedVolumes(person){
  const sets=[['署名作品',book.poems.filter(p=>p.author===person)],['诗题提到的人',book.poems.filter(p=>p.author!==person&&p.title.includes(person))]];
  return sets.map(([name,works])=>!works.length?'':'<details class="socialWorks"><summary>'+person+' · '+name+'　'+works.length+' 首</summary><div>'+works.map(p=>'<button data-read="'+p.id+'"><img loading="lazy" alt="" src="'+poemURL(p.id)+'"><span><b>'+p.title+'</b>'+p.author+' · '+p.lines[0].replace(/[，。]$/,'')+'</span></button>').join('')+'</div></details>').join('')
 }
 const linksOf=n=>historical.filter(e=>e.a===n||e.b===n);
 const poem=id=>book.poems[+id-1];
 const photo=name=>PoetPage.portrait(name,'likeness')||'<i class="likeness monogram">'+name.slice(0,1)+'</i>';
 const episodes=JOURNEYS.flatMap((r,road)=>r.stops.map((s,station)=>({...s,road,station})));
 function itinerary(person){
  const events=episodes.filter(e=>e.people.some(n=>n.split('（')[0]===person));
  if(!events.length)return '';
  return '<div class="actorTrail"><h4>'+person+'在诗路上 · '+events.length+' 站</h4>'+events.map(e=>{
   const p=poem(e.poem),art=PoetryArt.get(p.id);
   const pic='<span class="stopPic" style="background-image:url('+art.scene+');background-position:'+(art.cell%2?99:1)+'% '+(art.cell>1?99:1)+'%"></span>';
   return '<details data-scene="'+p.id+'"><summary>'+pic+'<span><small>'+e.year+' · '+e.place+'</small><b>'+p.title+'</b></span></summary><p>'+e.story+'</p><div class="bookPass"><button data-read="'+p.id+'">诗文细读 ›</button><button data-arrive="'+e.road+','+e.station+'">去此站闯关 ›</button></div></details>'
  }).join('')+'</div>'
 }
 const awardKey='tang-poetry.social.v1';
 let bookMark={};
 try{bookMark=JSON.parse(localStorage.getItem(awardKey))||{}}catch{}
 const tokens=()=>Object.keys(bookMark).length;
 let stack=[];
 const held=[];
 function clearHeld(){
  for(const root of held)root.remove();
  held.length=0
 }
 // Keep a parent diagram alive when an event launches a playable station.
 // Its iframe may be local and opaque. Detaching it would reload the whole graph.
 function suspend(){
  quiet();
  const root=$('explore'),items=stack,context=ctx,previousFocus=focus,active=document.activeElement;
  const savedIds=[root,...root.querySelectorAll('[id]')].map(el=>[el,el.id]);
  for(const [el] of savedIds)el.removeAttribute('id');
  held.push(root);root.hidden=true;root.inert=true;stack=[];
  $('shade').inert=false;$('game').inert=!$('shade').hidden;
  return ()=>{
   if(!root.isConnected||root!==held.at(-1))return;
   held.pop();stack=items;ctx=context;focus=previousFocus;
   for(const [el,name] of savedIds)el.id=name;
   root.inert=false;root.hidden=false;
   $('game').inert=$('shade').inert=true;
   toolbar();if(active?.isConnected)active.focus({preventScroll:true})
  }
 }
 const current=()=>stack[stack.length-1];
 let ctx,focus,audio;
 function quiet(){
  window.JourneyAudio.duck('reader',false);
  if(audio){audio.onended=audio.onerror=null;audio.pause();audio=null}
  const playing=current()?.el.querySelector('#hearLink');if(playing)playing.textContent='听故事';
  const frame=current()?.frame;
  if(frame)frame.contentWindow?.postMessage({type:'poetry-pause'},'*')
 }
 function finish(){
  if(!stack.length)return;
  quiet();stack.length=0;$('explore').remove();
  $('game').inert=!$('shade').hidden;$('shade').inert=false;
  if(focus?.isConnected)focus.focus({preventScroll:true});
  ctx.onExit()
 }
 function pop(){
  if(stack.length<2){finish();return}
  quiet();const old=stack.pop();old.el.remove();
  const prev=current();prev.el.hidden=false;
  if(prev.frame)prev.frame.id='readerFrame';
  else for(const [node,name] of prev.ids||[])node.id=name;
  if(prev.active?.isConnected)prev.active.focus({preventScroll:true});
  toolbar()
 }
 function back(){
  const layer=current();
  if(!layer)return;
  if(layer.frame&&layer.canBack)layer.frame.contentWindow.postMessage({type:'poetry-back'},'*');
  else if(layer.trail?.length){
   quiet();layer.state=layer.trail.pop();draw(layer,true);
  }else pop()
 }
 function toolbar(){
  const v=current(),reader=!!v.frame;
  const root=$('explore');
  root.classList.toggle('hasReader',reader);
  root.dataset.view=reader?(v.panel||'poem'):'people';
  $('expStep').hidden=!(v.canBack||v.trail?.length||stack.length>1);
  $('expStep').textContent=v.canBack||v.trail?.length?'‹ 上一步':stack.at(-2)?.frame?(stack.at(-2).panel==='atlas'?'‹ 回图谱':'‹ 回诗文'):'‹ 回人物';
  const labels={atlas:'诗词图谱',shelf:'诗词长廊',settings:'阅读设置',person:'诗人生平',routes:'共读路线',guide:'诗词共读',postcard:'分享诗笺',meaning:'诗文细读',notes:'逐句细读',detail:'诗中意象',crit:'诗词对读'};
  $('expTitle').textContent=reader?(labels[v.panel]||'诗文朗读'):'人物关系';
  root.classList.toggle('hasStep',!$('expStep').hidden);
  $('expGo').textContent=reader?'人物关系':'诗词图谱';
  $('expGo').onclick=()=>{
   const prev=stack.at(-2);
   if(reader&&prev?.state?.id===v.id||!reader&&prev?.frame&&prev.id===v.state.id&&prev.panel==='atlas'){pop();return}
   if(reader)social(v.id);else readerLayer(v.state.id,'atlas')
  };
  $('expStep').onclick=back
 }
 function push(layer){
  quiet();
  const prev=current();
  if(prev){
   prev.active=document.activeElement;prev.el.hidden=true;
   if(prev.frame)prev.frame.removeAttribute('id');
   else{
    prev.ids=[...prev.el.querySelectorAll('[id]')].map(node=>[node,node.id]);
    for(const [node] of prev.ids)node.removeAttribute('id')
   }
  }
  stack.push(layer);
  $('layers').append(layer.el);toolbar();$('expClose').focus({preventScroll:true});
 }
 function readerLayer(id,panel=''){
  if(!poem(id))return;
  const frame=document.createElement('iframe');frame.allow='autoplay; fullscreen; web-share; clipboard-write';
  frame.title='大唐诗路 · 诗文朗读与图谱';frame.className='poemFrame';
  frame.src='library.html?v=42&embed=1&from='+encodeURIComponent(ctx.station)+'#poem-'+id+(panel?'-'+panel:'');
  push({el:frame,frame,id,panel});frame.id='readerFrame'
 }
 function social(id,person){
  const p=poem(id),related=historical.find(e=>e.poems.includes(+id));
  const center=bio[person]?person:bio[p.author]?p.author:related?.a||'李白';
  if(byText.includes(center)&&p.author!==center)id=book.poems.find(x=>x.author===center).id;
  const el=document.createElement('div');el.className='society';
  const layer={el,trail:[],state:{id:+id,center,kind:'全部',page:0,selected:null,origin:!bio[p.author]&&!person?p.author:''}};
  push(layer);draw(layer)
 }
 function save(layer){
  layer.state.scroll=layer.el.scrollTop;
  layer.state.life=!!layer.el.querySelector('.lifeRecord[open]');
  layer.state.expanded=[...layer.el.querySelectorAll('.socialWorks')].map(e=>e.open);
  layer.state.shown=[...layer.el.querySelectorAll('[data-scene][open]')].map(n=>n.dataset.scene);
  layer.state.side=layer.el.querySelector('.evidence')?.scrollTop||0;
  layer.trail.push({...layer.state});
  if(layer.trail.length>100)layer.trail.shift()
 }
 function draw(layer,restore=false){
  const s=layer.state,n=s.center,el=layer.el;
  const query=q=>el.querySelector(q),bind=(q,fn)=>el.querySelectorAll(q).forEach(b=>b.onclick=()=>fn(b));
  const textOnly=byText.includes(n);
  const edges=(textOnly?bindTexts(s.id):linksOf(n)).sort((a,b)=>Number(b.poems.includes(s.id))-Number(a.poems.includes(s.id)));
  const filters=['全部',...new Set(edges.map(e=>e.kind))];
  const more=extra.filter(e=>e.a===n||e.b===n).sort((a,b)=>Number(b.poems.includes(s.id))-Number(a.poems.includes(s.id)));
  const extended=s.kind==='诗缘'&&more.length>0;
  const list=extended?more:edges.filter(e=>s.kind==='全部'||e.kind===s.kind);
  const modes=more.length?'<button class="newPeers" data-more aria-pressed="'+extended+'">诗缘 '+more.length+'</button>':'';
  const pages=Math.ceil(list.length/6)||1;
  const ring=list.slice(s.page*6,s.page*6+6);
  if(!ring.includes(links[s.selected]))s.selected=links.indexOf(ring[0]);
  const link=links[s.selected],friend=link?other(link,n):'';
  const layout={1:[0],2:[180,0],3:[-90,30,150],4:[-140,-40,40,140],5:[-90,-18,54,126,198],6:[-120,-60,0,60,120,180]};
  const triangles=[];
  const nodes=ring.map((e,i)=>{
   const a=layout[ring.length][i]*Math.PI/180;
   return {x:50+38*Math.cos(a),y:50+36*Math.sin(a),name:other(e,n),e,k:links.indexOf(e)}
  });
  let wires='',buttons='';
  nodes.forEach(({x,y,e,name,k},i)=>{
   for(const to of nodes.slice(i+1)){
    const cross=historical.find(r=>[name,to.name].includes(r.a)&&[name,to.name].includes(r.b));
    if(cross&&name!==to.name)triangles.push(cross);
    if(cross&&name!==to.name)wires+='<path class="crosswire" d="M'+x+' '+y+' Q'+((x+to.x)/2+(x-to.x)*.16)+' '+((y+to.y)/2+(x-to.x)*.22)+' '+to.x+' '+to.y+'"/>'
   }
   wires+='<path class="'+(e===link?'thread on':'thread')+'" d="M50 50 L'+x+' '+y+'"/>';
   buttons+='<button class="acquaintance" data-edge="'+k+'" aria-pressed="'+(e===link)+'" aria-label="'+name+'，'+e.label+'" style="left:'+x+'%;top:'+y+'%">'+photo(name)+'<b>'+name+'</b></button>'+
    '<button class="bond" data-edge="'+k+'" aria-pressed="'+(e===link)+'" style="left:'+(50+(x-50)*.51)+'%;top:'+(50+(y-50)*.53)+'%">'+e.kind+'</button>'
  });
  const bookLinks=(ids)=>[...new Set(ids)].filter(id=>poem(id)).map(id=>'<button class="sourcePoem" data-read="'+id+'"><img loading="lazy" src="'+poemURL(id)+'" alt=""><span>'+poem(id).author+' · '+poem(id).title+'<small>'+poem(id).lines[0]+'</small></span> ›</button>').join('');
  
  const trailNames=layer.trail.map(l=>l.center).filter((v,i,a)=>v!==a[i+1]).filter((v,i,a)=>i!==a.length-1||v!==n).slice(-3);
  let detail='';
  if(link){
   const award=bookMark[s.selected];
   detail='<article class="relationCard"><div class="connection"><small>'+link.kind+'</small><h3>'+link.a+' → '+link.b+'</h3>'+(link.textOnly&&!extended?'':'<button id="hearLink">听故事</button>')+'</div>'+
    '<strong>'+link.label+(award?'　✓ 已识人':'')+'</strong><p>'+link.story+'</p>'+
    '<div class="sourceText">据 '+link.source+(extended&&/^https?:/.test(link.url)?'　<a rel="noopener noreferrer" target="_blank" href="'+link.url+'">查阅出处 ↗</a>':'')+'</div>'+
    '<button id="followPerson">'+photo(friend)+'<span><b>'+friend+'　'+bio[friend].role+'</b>'+bio[friend].intro+'</span><em>›</em></button>'+
    (link.poems.length?'<h4>延伸阅读</h4>'+bookLinks(link.poems):'')+'</article>'
  }
  el.innerHTML='<div class="networkChart"><div class="peopleTools"><select id="pickPerson" aria-label="切换人物">'+[[names,'人物考据'],[byText,'诗文关联']].map(([set,title])=>'<optgroup label="'+title+'">'+set.map(x=>'<option '+(x===n?'selected':'')+'>'+x+'</option>').join('')+'</optgroup>').join('')+'</select><span>'+(extended?'诗缘补录 · '+more.length+' 则':textOnly?'作品对读 · '+ring.length+' 人':Object.keys(bio).length+' 题署 · '+(historical.length+extra.length)+' 缘')+'</span><button id="riddle">寻人帖 '+tokens()+'</button></div>'+
   (extended?'<small class="unlisted">家世、交游与诗题分列 · 并称不表示见过面</small>':textOnly?'<small class="unlisted">据作品连线 · 不代表历史交往</small>':'')+
   '<div class="filters">'+modes+filters.map(k=>'<button data-kind="'+k+'" aria-pressed="'+(s.kind===k)+'">'+k+'</button>').join('')+'</div>'+
   '<div class="orbit '+(ring.length<3?'couple':'')+'"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="50" cy="50" rx="38" ry="36"/><ellipse cx="50" cy="50" rx="45" ry="43"/>'+wires+'</svg>'+buttons+
   '<button class="acquaintance lead" aria-label="查看'+n+'生平">'+photo(n)+'<b>'+n+'</b></button></div>'+
   '<div class="networkHint">'+(pages>1?'<button data-shift="-1">‹</button>':'')+'<span>'+(trailNames.length?[...trailNames,n].join(' › '):'点头像读交往 · 点小传换人物')+(pages>1?'　'+(s.page+1)+' / '+pages:'')+'</span>'+(pages>1?'<button data-shift="1">›</button>':'')+'</div></div>'+
   '<div class="evidence"><div class="biography"><h3>'+n+'<small>'+bio[n].role+'</small></h3>'+(window.PoetPage?.render(n,{lead:textOnly?'':bio[n].intro,context:poem(s.id)?.lines?.join('')||''})||'<p>'+bio[n].intro+'</p>')+'</div>'+
   (more.length&&!extended?'<div class="encounterRail">'+more.map(e=>'<button data-extra="'+links.indexOf(e)+'">'+e.kind+' · '+other(e,n)+'　'+e.label+' ›</button>').join('')+'</div>':'')+detail+
   (triangles.length?'<div class="others"><h4>他们之间也有故事</h4>'+triangles.map(e=>'<button data-cross="'+links.indexOf(e)+'">'+e.a+' · '+e.b+'　'+e.label+' ›</button>').join('')+'</div>':'')+
   relatedVolumes(n)+itinerary(n)+'<div class="sourceText">头像为艺术想象。箭头表示叙述次序。虚线表示两位外围人物还另有联系。追慕与史事等连线不代表会面。</div></div>';
  const change=(values,scroll=false)=>{
   quiet();save(layer);Object.assign(s,values);draw(layer);
   if(scroll)query('.relationCard')?.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
  };
  const pivot=name=>{
   const match=linksOf(name).find(e=>e.poems.length);
   const relatedText=link?.poems.find(id=>poem(id).author===name);
   const id=relatedText||book.poems.find(p=>p.author===name)?.id||match?.poems[0]||s.id;
   change({center:name,selected:null,page:0,kind:'全部',origin:'',id})
  };
  query('#pickPerson').onchange=e=>pivot(e.target.value);
  bind('[data-more]',()=>change({kind:extended?'全部':'诗缘',page:0,selected:null}));
  bind('[data-extra]',b=>change({kind:'诗缘',page:0,selected:+b.dataset.extra},true));
  bind('[data-shift]',b=>change({page:(s.page+pages+Number(b.dataset.shift))%pages,selected:null}));
  bind('[data-kind]',b=>{if(b.dataset.kind!==s.kind)change({kind:b.dataset.kind,page:0,selected:null})});
  bind('[data-edge]',b=>{
   if(s.selected===+b.dataset.edge)query('.relationCard')?.scrollIntoView({block:'nearest'});
   else change({selected:+b.dataset.edge},true)
  });
  bind('.lead',()=>{
   const timeline=query('.biography .lifeRecord');
   if(timeline)timeline.open=true;
   query('.biography').scrollIntoView({block:'start',behavior:'instant'})
  });
  bind('#followPerson',()=>pivot(friend));
  bind('[data-read]',b=>readerLayer(+b.dataset.read,'meaning'));
  bind('[data-arrive]',b=>{
   const args=b.dataset.arrive.split(',').map(Number);
   const travel=ctx.travel;
   travel(...args,suspend())
  });
  bind('[data-cross]',b=>{
   const i=+b.dataset.cross,e=links[i];
   const id=e.poems.find(i=>poem(i).author===e.a)||e.poems[0]||s.id;
   const page=Math.floor(linksOf(e.a).sort((a,b)=>Number(b.poems.includes(id))-Number(a.poems.includes(id))).indexOf(e)/6);
   change({center:e.a,kind:'全部',page,selected:i,origin:'',id})
  });
  bind('#hearLink',b=>{
   if(audio){quiet();return}
   audio=new Audio('assets/sounds/link-'+s.selected+'.mp3?v=41');const song=audio;window.JourneyAudio.follow(song);
   b.textContent='停止';song.onended=quiet;
   const fail=()=>{if(song===audio){quiet();b.textContent='请读文字'}};
   song.onerror=fail;song.play()?.catch(fail)
  });
  query('#riddle').onclick=()=>{
   quiet();save(layer);
   const pool=historical.map((e,k)=>({e,k})).filter(({k})=>!bookMark[k]);
   const deck=pool.length?pool:historical.map((e,k)=>({e,k}));
   const {e,k}=deck[Math.floor(Math.random()*deck.length)];
   const wrong=names.filter(x=>x!==e.b&&x!==e.a&&!e.story.includes(x));
   const choices=[e.b,...wrong.sort(()=>Math.random()-.5).slice(0,2)].sort(()=>Math.random()-.5);
   el.innerHTML='<div class="riddleBox"><div class="riddleSheet"><span class="seal">寻人</span><h3>'+e.a+'的故事</h3><p>'+e.story.replaceAll(e.b,'〔　〕')+'</p><strong>线索中的另一人是谁？</strong><div class="candidates">'+choices.map(x=>'<button data-guess="'+x+'">'+photo(x)+x+'</button>').join('')+'</div><p id="clue" role="status"></p><button class="primary" id="solve">回人物谱</button></div></div>';
   query('#solve').onclick=back;toolbar();
   bind('[data-guess]',b=>{
    if(b.dataset.guess!==e.b){b.disabled=true;query('#clue').textContent='再想想。'+bio[e.b].role+'，这条关系属于「'+e.kind+'」。';return}
    el.querySelectorAll('[data-guess]').forEach(t=>t.disabled=true);
    b.classList.add('won');bookMark[k]=true;
    try{localStorage.setItem(awardKey,JSON.stringify(bookMark))}catch{}
    query('#clue').textContent='正是'+e.b+'！'+e.label+' · 已识 '+tokens()+' / '+historical.length+' 段因缘';
    query('#solve').textContent='看两人的关联';
    query('#solve').onclick=()=>{
     const id=e.poems.find(i=>poem(i).author===e.a)||e.poems[0]||s.id;
     const page=Math.floor(linksOf(e.a).sort((a,b)=>Number(b.poems.includes(id))-Number(a.poems.includes(id))).indexOf(e)/6);
     Object.assign(s,{center:e.a,selected:k,kind:'全部',origin:'',page,id});draw(layer)
    }
   })
  };
  if(restore){
   const life=query('.lifeRecord');if(life)life.open=!!s.life;
   el.querySelectorAll('.socialWorks').forEach((d,i)=>d.open=!!s.expanded?.[i])
  }
  if(restore)for(const entry of el.querySelectorAll('[data-scene]'))entry.open=!!s.shown?.includes(entry.dataset.scene);
  toolbar();el.scrollTop=restore?s.scroll||0:0;
  if(restore)query('.evidence').scrollTop=s.side||0
 }
 addEventListener('message',e=>{
  const v=current(),m=e.data;
  if(e.origin!==(location.protocol==='file:'?'null':location.origin)||!v?.frame||e.source!==v.frame.contentWindow||!m||typeof m!=='object')return;
  if(m.type==='poetry-voice'){window.JourneyAudio.duck('reader',m.audible===true);return}
  if(m.type==='poetry-state'&&poem(m.id)){
   Object.assign(v,{id:+m.id,panel:m.panel,canBack:!!m.canBack});toolbar()
  }else if(m.type==='poetry-exit')pop();
  else if(m.type==='poetry-people'&&poem(m.id))social(+m.id)
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden)quiet()});
 function open(options){
  if(current())return;
  ctx=options;focus=document.activeElement;
  $('game').inert=$('shade').inert=true;
  const root=document.createElement('div');root.id='explore';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','探索诗人与诗篇');
  root.innerHTML='<div class="expBar"><button id="expClose">‹ '+options.label+'</button><button id="expStep">上一步</button><strong id="expTitle"></strong><button id="expGo"></button></div><div id="layers"></div>';
  document.body.append(root);$('expClose').onclick=finish;
  if(options.view==='people')social(options.id,options.person);else readerLayer(options.id,options.view)
 }
 function navigate(action){
  const layer=current();
  if(!layer||!['gallery','atlas','postcard'].includes(action))return;
  if(!layer.frame){
   if(action!=='postcard')readerLayer(layer.state.id,action==='gallery'?'shelf':'atlas');
   return
  }
  layer.frame.contentWindow.postMessage({type:'poetry-command',action},location.protocol==='file:'?'*':location.origin)
 }
 window.Explorer={open,back,finish,navigate,clearHeld,get active(){return !!current()},get awards(){return tokens()}}
})();
