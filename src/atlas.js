'use strict';
// Edges are indexed both ways. ids are one-based, verse offsets are zero-based.
const nodes=book.graph.nodes,forward=new Map(),reverse=new Map();
for(const [n,k,ls] of book.graph.edges){
 if(!forward.has(n))forward.set(n,new Map());
 if(!reverse.has(k))reverse.set(k,new Map());
 // A poem may contribute several verse hits to one key. Keep a single
 // work in the list, preserving each distinct verse index in book order.
 const lines=[...new Set([...(forward.get(n).get(k)||[]),...ls])].sort((a,b)=>a-b);
 forward.get(n).set(k,lines);reverse.get(k).set(n,lines)
}
const kinds=['诗中词','对读','题署','场域','情景','体裁','路线'];
const typeName=k=>k==='诗中词'?'正文用词':k==='题署'?'选本题署':k==='体裁'?'选本体裁':'编选'+k;
function splitMark(el,s,w){
 if(!w||!s.includes(w)){el.append(s);return}
 let words=s.split(w);el.append(words.shift());
 for(let part of words)el.append(tag('mark','',w),part)
}
const labelFor=a=>a.title.length>16?a.title.slice(0,15)+'…':a.title;
function pairings(a){
 return book.guide.pairs.filter(([x,,y])=>x===a.id||y===a.id).map(([x,w,y,v,note])=>x===a.id?[w,y,v,note]:[v,x,w,note])
}
async function jump(n,i=0,trigger){
 rememberReader(trigger);dismiss();resetList();
 $('prev').disabled=$('next').disabled=false;
 if(p?.id!==n)await openPoem(n);else pause();
 if(p?.id===n)seek(starts[i])
}
function ranked(a){
 const m=forward.get(a.id),fav=pairings(a).map(x=>x[0]);
 return [...m.keys()].sort((x,y)=>score(y)-score(x));
 function score(k){
  const {label:l,count:c,type:t}=nodes[k];
  return (fav.includes(l)?200:0)+(t!=='诗中词'?0:(l.length>1?37:0)+(c>1?22:-10)-Math.log(c)*2-m.get(k)[0]*.16)
 }
}
// Measure the space left by the actual (sometimes wrapped) controls. Older
// WebViews have no container query units and used to collapse the entire orbit.
function fitOrbit(){
 const side=inner.querySelector('.graphside');
 if(!side||!side.clientWidth)return;
 const [tabs,orbit,footer]=side.children;
 const stacked=getComputedStyle(side.parentNode).display==='block';
 const verticalTabs=getComputedStyle(side).display==='grid';
 const height=stacked?480:verticalTabs?side.clientHeight:side.clientHeight-tabs.offsetHeight-footer.offsetHeight-6;
 const width=verticalTabs?side.clientWidth-tabs.offsetWidth:side.clientWidth*.94;
 const diameter=Math.floor(Math.min(width,height));
 orbit.style.setProperty('--unit',diameter/100+'px');
 orbit.classList.toggle('compact',diameter<364);
 orbit.classList.toggle('tiny',diameter<275)
}
if(window.ResizeObserver)new ResizeObserver(fitOrbit).observe(inner);
else window.addEventListener('resize',fitOrbit);

function graphPage(origin,preferred,saved){
 pause();openPanel('atlas','诗词图谱','atlas');
 let id=origin,key=preferred,kind=saved?.kind??nodes[preferred]?.type??'',find=saved?.find||'',visible=10;
 const title=$('panelName');
 const bar=$('tabs'),back=button('‹ 回溯',readerBack,'back');
 const start=button('回到当前诗',()=>{
  while(readerTrail.at(-1)?.graph)readerTrail.pop();
  id=p?.id||origin;key=kind=find='';paint();inner.scrollTop=0
 });
 const census='全卷 '+all.length+' 首 · '+(all.length+Object.keys(nodes).length)+' 节点 · '+book.graph.edges.length.toLocaleString('en-US')+' 条关系';
 bar.append(back,start,tag('small','sizeinfo',census));
 const box=add('div','','mapGrid'),left=tag('section','graphside'),right=tag('section','edgeList');
 box.append(left,right);
 // The selected key uniquely determines the relation page within the lens.
 readGraph=()=>({id,key,kind,find,visible,edgeScroll:right.scrollTop});
 function focus(n,trigger){
  rememberReader(trigger);id=n;find=kind='';
  if(!forward.get(n).has(key))key='';
  paint();inner.scrollTop=0
 }
 function paint(rowLimit=10){
  back.disabled=!readerTrail.length;title.textContent='诗词图谱';
  const a=byId(id),ks=ranked(a),group=t=>ks.filter(k=>nodes[k].type===t);
  if(readerEmbedded){title.textContent=a.author+' · '+a.title;title.title=title.textContent}
  title.removeAttribute('data-short');
  const count=8,groups=kinds.slice(1).flatMap(t=>group(t).slice(0,1));
  const allKeys=kind?group(kind):[...group('诗中词').slice(0,count-groups.length),...groups];
  if(!kind)for(let k of ks)if(!allKeys.includes(k))allKeys.push(k);
  if(!allKeys.includes(key))key=allKeys[0];
  const total=Math.ceil(allKeys.length/count);
  const page=Math.floor(allKeys.indexOf(key)/count);
  const shown=allKeys.slice(page*count,(page+1)*count);
  left.replaceChildren();let menu=tag('div','lensTabs');
  for(let t of ['',...kinds]){
   if(t&&!group(t).length)continue;
   let b=button(t||'总览',()=>{
    kind=t;key=find='';paint();
    left.querySelector('.lensTabs [aria-pressed=true]').focus({preventScroll:true})
   });
   b.setAttribute('aria-pressed',kind===t);menu.append(b)
  }
  let orbit=tag('div','orbit'),center=button('',e=>jump(a.id,forward.get(id).get(key)[0]||0,e.currentTarget),'planet');
  center.title='打开《'+a.title+'》';center.setAttribute('aria-label',center.title);let miniature;
  miniature=thumbnail(a);
  center.append(miniature,tag('b','',a.title.length<=12?a.title:a.title.slice(0,10)+'…'),tag('span','',a.author+'　↗'));
  const svgNS='http://www.w3.org/2000/svg';
  let lines=document.createElementNS(svgNS,'svg');lines.setAttribute('viewBox','0 0 100 100');lines.setAttribute('aria-hidden','true');
  for(let radius of [21,30,39,45]){
   let ring=document.createElementNS(svgNS,'circle');
   ring.setAttribute('cx',50);ring.setAttribute('cy',50);ring.setAttribute('r',radius);lines.append(ring)
  }
  orbit.append(lines,center);
  shown.forEach((k,j)=>{
   let t=Math.PI*2*j/shown.length-Math.PI/2;
   const x=50+39*Math.cos(t),y=50+39*Math.sin(t),node=nodes[k];
   let edge=document.createElementNS(svgNS,'path');
   edge.setAttribute('d','M50 50 Q'+(50+23*Math.cos(t+.4))+' '+(50+23*Math.sin(t+.4))+' '+x+' '+y);
   if(k===key)edge.classList.add('flow');lines.append(edge);
   // Switching a relation must not recreate the canvas, lose keyboard focus,
   // or leave a stale selected path behind the new button.
   let b=button('',()=>{
    key=k;find='';
    orbit.querySelector('[aria-pressed=true]').setAttribute('aria-pressed','false');
    lines.querySelector('.flow').classList.remove('flow');
    b.setAttribute('aria-pressed','true');edge.classList.add('flow');
    showConnections();
    if(getComputedStyle(box).display==='block'){
     right.scrollIntoView({block:'start',behavior:stage.active?'smooth':'auto'});
     right.querySelector('.toOrbit').focus({preventScroll:true})
    }
   },'bead');
   b.style.left=x+'%';b.style.top=y+'%';b.dataset.kind=node.type;b.dataset.key=k;
   if(node.label.length>4)b.classList.add('long');
   b.setAttribute('aria-pressed',k===key);
   b.append(tag('b','',node.label),tag('span','',node.type+' · '+node.count));
   orbit.append(b)
  });
  const nav=tag('div','orbFoot');left.append(menu,orbit,nav);
  if(total>1){
   const rotate=by=>{
    key=allKeys[((page+by+total)%total)*count];find='';paint();
    left.querySelector(by>0?'.orbFoot button:last-child':'.orbFoot button:first-child').focus({preventScroll:true})
   };
   const previous=button('‹',()=>rotate(-1)),next=button('›',()=>rotate(1));
   previous.setAttribute('aria-label','上一组关系');next.setAttribute('aria-label','下一组关系');
   nav.append(previous,tag('span','',(page+1)+' / '+total+'　'+allKeys.length+' 项'),next)
  }else nav.append(tag('span','','点选关系查看诗句，点中心回到诗中'));
  fitOrbit();showConnections(rowLimit)
 }
 function showConnections(rowLimit=10){
  right.replaceChildren();
  const {label,type,count:num}=nodes[key],targets=reverse.get(key),isTerm=type==='诗中词';
  const sorted=[...new Set([id,...targets.keys()])];
  let entry=tag('div','keyInfo'),lead=tag('div','keyLine');
  const hits=isTerm?[...targets.values()].reduce((count,lines)=>count+lines.length,0):0;
  lead.append(tag('h3','',label),tag('small','context',typeName(type)+' · '+num+' 首'+(isTerm?' · '+hits+' 句':'')));
  lead.append(button('返回图谱 ↑',()=>{
   inner.scrollTo({top:0,behavior:stage.active?'smooth':'auto'});
   left.querySelector('.bead[aria-pressed=true]').focus({preventScroll:true})
  },'toOrbit'));
  entry.append(lead);
  const meta=nodes[key].why||(isTerm?'':type==='题署'&&label==='佚名'?'选本中署为佚名的作品，未必出自同一位作者。':'');
  if(meta)entry.append(tag('small','keyNote',meta));
  if(isTerm)lead.title='按正文检索，同一字词在不同诗中的含义可能不同。';
  let filter=tag('input','within');filter.type='search';filter.placeholder='搜诗句、作者、诗题';filter.setAttribute('aria-label','在此关系中搜诗句、作者或诗题');filter.value=find;
  let read=button('连读本组',e=>{
   if(!rows.length)return;
   rememberReader(e.currentTarget);resetList();setLoop(2);
   openSelection(rows.map(byId),label,rows[0],true)
  },'pill');
  const field=tag('div','combine');field.append(filter,read);
  let results=tag('div','connections'),rows;
  const fill=(limit=10)=>{
   results.replaceChildren();rows=sorted.filter(n=>{const o=byId(n);return normalize(o.title+o.author+o.lines.join('')).includes(normalize(find))});
   read.disabled=!rows.length;read.textContent='连读 '+rows.length+' 首';
   if(!rows.length)results.append(tag('small','','本组没有匹配的诗，试试其他词。'));
   let i=0;
   const more=(batch=10)=>{
    for(let n of rows.slice(i,i+batch)){
     const o=byId(n),row=tag('article','edgeRow'),ls=targets.get(n);
     const found=ls.length?ls:[o.lens[1][0]??0],active=n===id;
     row.dataset.poem=n;
     const open=e=>jump(n,found[0],e.currentTarget);
     const photo=button('',open,'edgeArt'),art=thumbnail(o),image=art.querySelector('img');
     if(image){image.loading='lazy';image.alt=''}
     photo.setAttribute('aria-label','赏读'+o.author+'《'+o.title+'》');photo.append(art);
     const head=tag('div','edgeTitle'),name=button('',open,'edgeName');
     name.title=o.author+'《'+o.title+'》';
     if(active)name.append(tag('span','sourceSeal','本诗'));
     name.append(tag('b','',o.title),tag('span','edgeAuthor',o.author));head.append(name);
     const actions=tag('div','edgeActions');
     if(readerEmbedded)actions.append(button('人物关系',()=>readerMessage('poetry-people',{id:n}),'edgePeople'));
     if(!active)actions.append(button('展开图谱 ↗',e=>focus(n,e.currentTarget),'pivot'));
     if(actions.childElementCount)head.append(actions);
     const verses=tag('div','edgeVerses');
     function verse(j,context=false){
      const b=button('',e=>jump(n,j,e.currentTarget),context?'companion':'evidence'),line=tag('span');
      splitMark(line,o.lines[j],isTerm&&!context?label:'');
      b.dataset.verse=j;
      b.setAttribute('aria-label',o.title+' 第'+(j+1)+'句 '+o.lines[j]);
      b.append(tag('em','',String(j+1).padStart(2,'0')),line);verses.append(b)
     }
     // For a single hit, restore its couplet. Keep the matched sentence
     // independently addressable and the adjoining context visually quieter.
     const first=found[0],pair=first%2?first-1:first+1;
     const withPair=found.length===1&&o.lines[pair]&&[first,pair].every(i=>o.lines[i].length<=9);
     if(withPair&&pair<first)verse(pair,true);
     found.forEach(j=>verse(j));
     if(withPair&&pair>first)verse(pair,true);
     row.append(photo,head,verses);
     results.append(row)
    }
    i+=batch;visible=i;syncReader();
    if(i<rows.length){let load=button('再看 '+Math.min(rows.length-i,10)+' 首',()=>{load.remove();more()},'action');results.append(load)}
   };more(limit);
  };
  filter.oninput=()=>{find=filter.value;fill()};
  right.append(entry,field,results);fill(rowLimit);right.scrollTop=0
 }
 paint(saved?.visible);right.scrollTop=saved?.edgeScroll||0
}
function showStudy(which){
 const [word,hits,note]=p.lens,ks=ranked(p),terms=ks.filter(k=>nodes[k].type==='诗中词');
 const segments=book.guide.chapters[p.id];
 function verse(i,mark){
  let item=button('',()=>jump(p.id,i),'evidence');let line=tag('span');splitMark(line,p.lines[i],mark);
  item.append(tag('em','',String(i+1).padStart(2,'0')),line);inner.append(item)
 }
 function pulse(){
  const line=add('div','','pulse');line.ariaLabel='每格跳到一句，金色标出诗眼';
  p.lines.forEach((s,i)=>{
   let b=button('',()=>jump(p.id,i),hits.includes(i)?'focus':'');b.title=(i+1)+'　'+s;b.ariaLabel=b.title;
   b.style.setProperty('--height',Math.min(43,7+(s.length-1)*4)+'px');line.append(b)
  })
 }
 if(which==='meaning'){
  add('small','诗眼　/　'+word+'　　·　　编者细读','context');hits.forEach(i=>verse(i,word));add('p',note,'excerpt');
  add('small',p.lines.length+' 句　·　'+p.py.flat().length+' 字　·　点节奏条定位原句');pulse();
  const glosses=book.guide.glosses[p.id];
  if(glosses){
   add('h3','字里行间');
   for(let [w,desc] of Object.entries(glosses)){
    let i=p.lines.findIndex(x=>x.includes(w)),row=add('div','','gloss');
    row.append(button(w,()=>jump(p.id,Math.max(i,0))),tag('p','',desc))
   }
  }
  const groups=segments||[];
  if(groups.length)add('h3','沿着诗意读');
  groups.forEach(([n,label,desc])=>{
   inner.append(button(label+'　·　第 '+n+' 句起　↗',()=>jump(p.id,n-1),'segment'));add('p',desc)
  });
  add('h3','放回全卷看');add('small','每项数字表示正文含此词的篇数。点选可核对出处。');
  const strip=add('div','','also');
  for(let k of terms.slice(0,8))strip.append(button(nodes[k].label+'　'+nodes[k].count,()=>graphPage(p.id,k),'pill'));
  inner.append(button('两首对读　→',()=>study('crit'),'action'));return
 }
 if(which==='notes'){
  add('small','按句读音与停顿建议　·　点击诗句定位，点击字词进入图谱');
  const freqs=new Map();
  p.lines.forEach(s=>{for(const ch of s.slice(0,-1))freqs.set(ch,(freqs.get(ch)||0)+1)});
  const repeats=[...freqs].filter(([,v])=>v>1).sort((a,b)=>b[1]-a[1]).slice(0,5);
  if(repeats.length)add('p','复现字　'+repeats.map(([w,n])=>w+' × '+n).join('　'),'recur');
  p.lines.forEach((s,i)=>{
   if(segments?.some(a=>a[0]===i+1))add('h3',segments.find(a=>a[0]===i+1)[1]);
   verse(i,word);const py=p.py[i];add('small',py.map((w,j)=>(j===2&&[5,7].includes(py.length)||j===4&&py.length===7?' / ':'')+w).join('　'));
   const tokens=terms.filter(k=>forward.get(p.id).get(k).includes(i)).slice(0,4);
   let row=add('div','','wordset');for(let k of tokens)row.append(button(nodes[k].label,()=>graphPage(p.id,k)));
   if(hits.includes(i))add('p',note);
   if(duo[p.id]?.[i])add('p',duo[p.id][i][0])
  });return
 }
 const pairs=pairings(p);
 function diptych(w,id,t,why,kind='编者对读'){
  const a=byId(id),box=add('div','','diptych');box.append(tag('small','context',kind));
  for(let [o,needle] of [[p,w],[a,t]]){
   let i=o.lines.findIndex(s=>s.includes(needle));if(i<0)i=0;
   const line=button('',()=>jump(o.id,i),'verseLink'),span=tag('span');
   splitMark(span,o.lines[i],needle);line.append(span,tag('small','',o.author+'《'+labelFor(o)+'》　↗'));box.append(line)
  }
  box.append(tag('p','',why));
  if(!why)box.append(button('读另一首的诗眼',()=>{let el=tag('p','excerpt',a.lens[2]);box.lastChild.replaceWith(el)},'pill'))
 }
 pairs.forEach(z=>diptych(...z));
 const seen=new Set([p.id,...pairs.map(a=>a[1])]);let amount=0;
 for(let k of terms){
  let n=[...reverse.get(k).keys()].find(n=>!seen.has(n)&&byId(n).author!==p.author);
  if(!n)continue;
  seen.add(n);diptych(nodes[k].label,n,nodes[k].label,'','正文共词　·　'+nodes[k].label+'　/　全卷 '+nodes[k].count+' 首');if(++amount===3)break
 }
 if(!amount&&!pairs.length){
  let other=all.find(a=>a!==p&&a.scenes.includes(p.scenes[0]));
  if(other)diptych(word,other.id,other.lens[0],'','共读情景　·　'+p.scenes[0])
 }
}
