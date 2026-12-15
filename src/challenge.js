// Stand-alone practice board. Only the host decides whether to record the result.
(() => {
  'use strict';
  const captions = {
    chain:['诗路排序','依次点选字卡'],
    seek:['诗中寻字','直接点字，顺序不限'],
    pairs:['意象配对','左右各选一个词'],
    fill:['补全诗笺','点选空位，再选下方字卡'],
    sort:['分景入画','点下方画框，收好上方的字卡']
  };
  function element(parent,tag,cls,text) {
    const n=document.createElement(tag);
    if(cls)n.className='tt-'+cls;
    if(text!==undefined)n.textContent=text;
    parent.append(n);
    return n;
  }
  function button(parent,cls,text,click){
    const b=element(parent,'button',cls,text);
    b.type='button';
    b.addEventListener('click',()=>click(b));
    return b;
  }
  function shuffle(list) {
    const a=[...list];
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    if(a.length>1&&a.every((v,i)=>v===list[i]))a.push(a.shift());
    return a;
  }
  function press(b,active=true){b.setAttribute('aria-pressed',String(active))}
  function keep(b) {
    b.disabled=true;
    b.classList.add('tt-kept');
    b.classList.remove('tt-miss');
    b.removeAttribute('aria-pressed');
    b.setAttribute('aria-label',(b.getAttribute('aria-label')||b.textContent)+'，已收录');
  }
  function focusFirst(container) {
    // Let the browser scroll a keyboard target into view without jumping on touch.
    const target=container.querySelector('button:not(:disabled)');
    if(target)target.focus();
  }
  const sounds=cue=>window.JourneyAudio?.cue?.(cue);
  const clean=s=>s.replace(/[，。！？；、]/g,'');
  const number='一二三四五六七八九十';

  function chain(ctx,t) {
    const {area,point,miss}=ctx;
    const shelf=element(area,'ol','sequence');
    const slots=t.words.map((_,i)=>{
      const slot=element(shelf,'li','slot');
      element(slot,'b',null,number[i]);return element(slot,'span',null,'…');
    });
    const tray=element(area,'div','tray');
    let index=0;
    for(const word of shuffle(t.words))button(tray,'tile',word,b=>{
      if(word!==t.words[index])return miss(b,'这块先留着，找找更早出现的词。');
      slots[index].textContent=word;
      slots[index].parentElement.classList.add('tt-full');
      keep(b);index++;
      point('已排到“'+word+'”。',tray);
    });
    return t.words.length;
  }

  function seek(ctx,t) {
    const {area,point,miss,poem}=ctx;
    area.classList.add('tt-glyphs');
    let count=0;
    for(const line of t.lines){
      const row=element(area,'div','glyph-row');
      const chars=Array.from(clean(poem.lines[line]));
      row.style.setProperty('--tt-length',chars.length);
      chars.forEach((c,i)=>{
        if(t.letters.includes(c))count++;
        const key=button(row,'glyph',c,b=>{
          if(!t.letters.includes(c))return miss(b,'再看一看这个字在句中的位置。');
          keep(b);point('找到“'+c+'”。',area);
        });
        key.setAttribute('aria-label','第'+(line+1)+'句，第'+(i+1)+'字，'+c);
      });
    }
    return count;
  }

  function pairs(ctx,t) {
    const {area,point,miss}=ctx;
    const table=element(area,'div','pairs');
    const left=element(table,'div','left');
    const right=element(table,'div','right');
    const ids=t.links.map((_,i)=>i), other=shuffle(ids);
    const selected=[null,null];
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 100 '+(100*ids.length));
    svg.setAttribute('preserveAspectRatio','none');
    svg.setAttribute('aria-hidden','true');
    table.append(svg);
    let matched=0;
    function link(id){
      const start=id*100+50,end=other.indexOf(id)*100+50;
      const line=document.createElementNS(svg.namespaceURI,'path');
      line.setAttribute('d','M0 '+start+' C45 '+start+' 55 '+end+' 100 '+end);
      line.setAttribute('pathLength','1');
      svg.append(line);
    }
    function choose(b,side,id) {
      const prev=selected[side];
      if(prev)press(prev.b,false);
      if(prev?.b===b){selected[side]=null;return}
      selected[side]={b,id};press(b);
      const pair=selected[1-side];
      if(!pair){
        if(ctx.keyboard())focusFirst(side?left:right);
        return;
      }
      if(pair.id!==id){
        selected[side]=null;press(b,false);
        return miss(b,'“'+pair.b.textContent+'”还在等另一半，再试一次。');
      }
      link(id);
      keep(b);keep(pair.b);
      matched++;
      for(const n of [b,pair.b]){
        n.dataset.mark=number[matched-1];
        n.setAttribute('aria-label',n.textContent+'，第'+matched+'组已连好');
      }
      selected.fill(null);
      point(t.links[id].join(' · ')+'，已相连。',left);
    }
    [left,right].forEach((col,side)=>{
      for(const i of side?other:ids)press(button(col,'tile',t.links[i][side],b=>choose(b,side,i)),false);
    });
    return ids.length;
  }

  function fill(ctx,t) {
    const {area,point,miss,poem}=ctx;
    const page=element(area,'div','page');
    const tray=element(area,'div','tray');
    let active=0;
    function select(i){
      active=i;
      blanks.forEach((b,j)=>{if(!b.disabled)press(b,j===active)});
    }
    const blanks=t.slots.map(([i,word],index)=>{
      const line=element(page,'div','fragment');
      const [before,after]=poem.lines[i].split(word);
      line.append(before);
      const slot=button(line,'gap','＿'.repeat(word.length),()=>{
        select(index);
        if(ctx.keyboard())focusFirst(tray);
      });
      slot.setAttribute('aria-label','第'+(index+1)+'处待填，'+before+'，空'+word.length+'字，'+after);
      line.append(after);
      return slot;
    });
    select(0);
    const bank=shuffle([...t.slots.map(slot=>slot[1]),...t.extras]);
    for(const word of bank)button(tray,'tile',word,b=>{
      if(!t.slots[active]||word!==t.slots[active][1])return miss(b,'这个空位还不合适，读一读前后几个字。');
      const slot=blanks[active];
      slot.textContent=word;
      slot.setAttribute('aria-label',word);
      keep(b);keep(slot);
      select(blanks.findIndex(n=>!n.disabled));
      point('填入“'+word+'”。',tray);
    });
    return blanks.length;
  }

  function sort(ctx,t) {
    const {area,point,miss}=ctx;
    const deck=shuffle(t.bins.flatMap(([_,words],i)=>words.map(word=>({word,i}))));
    const stack=element(area,'div','deck');
    stack.setAttribute('aria-live','polite');
    const bins=element(area,'div','bins');
    let cursor=0;
    function reveal(){
      stack.replaceChildren();
      element(stack,'strong',null,deck[cursor]?.word||'两景相映');
    }
    t.bins.forEach(([name],i)=>{
      const bin=button(bins,'bin',undefined,b=>{
        const current=deck[cursor];if(!current)return;
        if(current.i!==i)return miss(b,'换一幅画试试，留意前后的诗句。');
        element(b,'span','slip',current.word);
        cursor++;reveal();
        if(cursor===deck.length)Array.from(bins.children).forEach(n=>n.disabled=true);
        point('“'+current.word+'”归入'+name+'。',null);
      });
      element(bin,'b',null,name);
    });
    reveal();
    return deck.length;
  }

  window.mountChallenge=function(container,poem,stop,onWin){
    const task=window.HERITAGE?.[poem.id]?.task;
    if(!task||stop.poem!==poem.id)throw new Error('缺少匹配的诗路练习');
    container.replaceChildren();
    const board=element(container,'section');
    board.className='tang-task';
    board.dataset.kind=task.kind;
    board.setAttribute('aria-label',captions[task.kind][0]);
    let keyboard=false,finished=false;
    board.addEventListener('keydown',()=>keyboard=true);
    board.addEventListener('pointerdown',()=>keyboard=false);
    const heading=element(board,'div','top');
    element(heading,'strong',null,captions[task.kind][0]);
    const progress=element(heading,'span','count');
    const bar=element(board,'div','meter');
    bar.setAttribute('aria-hidden','true');
    element(board,'div','ask',task.prompt);
    element(board,'div','rule',captions[task.kind][1]);
    const area=element(board,'div','area');
    const message=element(board,'div','message');
    message.setAttribute('role','status');
    message.setAttribute('aria-live','polite');
    const foot=element(board,'div','tools');
    const hint=button(foot,'hint','看提示',()=>{
      clue.hidden=!clue.hidden;
      hint.setAttribute('aria-expanded',String(!clue.hidden));
      hint.textContent=clue.hidden?'看提示':'收起提示';
      if(!clue.hidden)clue.scrollIntoView({block:'nearest'});
    });
    const reset=button(foot,'reset','重新来过',()=>{start();if(keyboard)focusFirst(area)});
    const clue=element(board,'div','clue',task.hint);
    let score,total;
    function meter(){
      progress.textContent=score+' / '+total;
      Array.from(bar.children).forEach((part,i)=>part.classList.toggle('tt-ink',i<score));
    }
    function start(){
      if(finished)return;
      score=0;
      message.textContent='';message.removeAttribute('data-state');
      clue.hidden=true;hint.setAttribute('aria-expanded','false');hint.textContent='看提示';
      area.className='tt-area';area.replaceChildren();bar.replaceChildren();
      total=({chain,seek,pairs,fill,sort})[task.kind]({area,point,miss,poem,keyboard:()=>keyboard},task);
      for(let i=0;i<total;i++)element(bar,'span');
      meter();
    }
    function miss(control,reason){
      if(finished)return;
      message.dataset.state='retry';
      message.textContent=reason;
      if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        control.animate?.([{transform:'translateX(-3px)'},{transform:'translateX(3px)'},{transform:'translateX(0)'}],{duration:220});
      sounds('wrong');
    }
    function point(feedback,next){
      if(finished)return;
      score++;meter();
      message.dataset.state='correct';
      if(score<total){
        sounds('select');message.textContent=feedback;
        if(keyboard&&next)focusFirst(next);
        return;
      }
      finished=true;
      area.querySelectorAll('button').forEach(b=>b.disabled=true);
      hint.hidden=true;reset.hidden=true;clue.hidden=true;
      foot.hidden=true;
      board.classList.add('tt-complete');
      message.textContent='研习完成 · '+stop.place;
      if(keyboard){message.tabIndex=-1;message.focus()}
      onWin?.();
    }
    start();
  };
})();
