'use strict';
/* Navigation, drawing and every click. */
const pages={plan:['',tr('Plan')],apply:['applications',tr('Applications')]};
// An article has an address of its own, but opens over the page that is there already.
function route(){
 let path='';
 try{path=decodeURIComponent(location.hash.slice(1))}catch{}
 const [page,id]=path.split('/'),from=view,over=page==='article'?live(id):page==='other'?'common':'';
 const under=over?beside()?'plan':view:page==='applications'?'apply':'plan';
 const same=over===pageId;
 const turn=beside()&&view==='plan'&&under==='plan'&&!same?beforeTurn():null;view=under;pageId=over;
 const place=[view,welcoming(),example].join(),old=shown&&shown!==place?leavingPage():null;
 shown=place;
 if(under!==from)window.scrollTo(0,0);
 if(over&&!beside())openSheet(same);
 render();
 if(!old)turnTo(turn);
 if(old)swoosh(old,under===from?0:under==='plan'?-1:1);
 if(over&&!same){if(beside()){if($('.floor').getBoundingClientRect().top<40)window.scrollTo({top:0,behavior:calm()?'auto':'smooth'})}else{sheet.scrollTop=0;sheet.focus()}}
 if(!over){if(!usable(sheet))list='';hideSheet()}
}
/* The page that is left slips away to one side while the next comes in from the other, and the line under the tabs follows. */
let shown='';
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function leavingPage(){
 const main=$('#main'),box=main.getBoundingClientRect();
 if(calm()||!main.firstElementChild)return null;
 const ghost=main.cloneNode(true);
 ghost.removeAttribute('id');ghost.className='ghost';ghost.inert=true;ghost.setAttribute('aria-hidden','true');
 ghost.style.cssText=`left:${box.left}px;top:${box.top}px;width:${box.width}px`;
 return {ghost,aside:main.querySelector('.strip')?.scrollLeft||0,line:$('.current i')?.getBoundingClientRect()};
}
function swoosh({ghost,aside,line},way){
 const main=$('#main'),root=document.documentElement,by=(x,y)=>`translate(${way*x}px,${way?0:y}px)`;
 document.querySelectorAll('.ghost').forEach(el=>el.remove());main.getAnimations().forEach(a=>a.cancel());
 root.classList.add('turning');document.body.append(ghost);
 const strip=ghost.querySelector('.strip');if(strip)strip.scrollLeft=aside;
 ghost.animate([{opacity:1,transform:'none'},{opacity:0,transform:by(-70,-8)}],{duration:120,easing:'ease-in',fill:'forwards'}).onfinish=()=>ghost.remove();
 main.animate([{opacity:0,transform:by(110,12)},{opacity:1,transform:'none'}],{duration:280,delay:90,easing:'cubic-bezier(.15,.75,.25,1)',fill:'backwards'}).onfinish=()=>root.classList.remove('turning');
 const now=$('.current i'),to=now?.getBoundingClientRect();
 if(line&&to&&line.left!==to.left)now.animate([{transform:`translateX(${line.left-to.left}px) scaleX(${line.width/to.width})`},{transform:'none'}],{duration:340,easing:'cubic-bezier(.3,.1,.2,1)'});
}
// The names give way to the article, and the rest of the plan steps back. Everything stays where it is and only fades.
const dimmed='.board :is(.item .t,.s .t),.land>g';
function beforeTurn(){
 if(calm()||!$('.floor'))return null;
 const ghost=$('.article')?.cloneNode(true);
 if(ghost){ghost.inert=true;ghost.setAttribute('aria-hidden','true');ghost.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'))}
 return {ghost,tall:$('.floor').offsetHeight,seen:[...document.querySelectorAll(dimmed)].map(el=>getComputedStyle(el).opacity),chosen:$('.item.chosen')?.dataset.order};
}
function turnTo(old){
 if(!old)return;
 const time={duration:300,easing:'cubic-bezier(.4,0,.2,1)'},quick={...time,duration:170},floor=$('.floor'),box=$('.article');
 const now=[...document.querySelectorAll(dimmed)];
 if(now.length===old.seen.length)now.forEach((el,n)=>{const to=getComputedStyle(el).opacity;if(to!==old.seen[n])el.animate({opacity:[old.seen[n],to]},time)});
 const names=document.querySelectorAll('.strip :is(.what,.s>:not(.t),h3)');
 if(old.ghost){
   old.ghost.classList.add('leaves');floor.append(old.ghost);
   old.ghost.animate({opacity:[1,0]},{...quick,fill:'forwards'}).onfinish=()=>old.ghost.remove();
 }else names.forEach(el=>el.animate([{opacity:1,visibility:'visible'},{opacity:0,visibility:'visible'}],quick));
 if(box){
   if(!old.ghost)box.animate({backgroundColor:['#fffdf900','#fffdf9']},quick);
   for(const el of box.children)el.animate({opacity:[0,1]},{...time,duration:240,delay:110,fill:'backwards'});
 }else names.forEach(el=>el.animate({opacity:[0,1]},{...time,duration:240,delay:90,fill:'backwards'}));
 // A row that is unfolded shows its names on the timeline while an article covers the ones beside it.
 if(!box||!old.ghost)document.querySelectorAll(box?'.unfolded>.r .app':'.unfolded>.unfold>div').forEach(el=>el.animate({opacity:[0,1]},time));
 const row=$('.item.chosen>.r');if(row&&old.chosen!==pageId)row.animate({backgroundColor:['#c08a2600','#c08a2612']},time);
 // The page grows and shrinks calmly too, so that the window does not lose its place.
 const tall=floor.offsetHeight;
 if(Math.abs(tall-old.tall)>2){floor.style.overflow='clip';floor.animate({height:[old.tall+'px',tall+'px']},time).onfinish=()=>{floor.style.overflow=''}}
}
document.addEventListener('click',e=>{const row=e.target.closest?.('.reading .item:not(.chosen)');if(row)goHome(row.dataset.order)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pageId&&beside()&&!topmost()&&!editing())closeSheet()});
const appear=el=>{if(el&&!calm())el.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:220,easing:'ease-out'})};
const arrive=async()=>{await flush();closePanel(false);route()};
const here=()=>decodeURIComponent(location.hash.slice(1));
function go(path){if(here()===path)route();else location.hash=path}
const swap=path=>{history.replaceState(null,'','#'+path);return arrive()};
window.addEventListener?.('hashchange',arrive);

/* The window over the page. One step back closes it, however many articles were read in it. */
let stepped=false,cameFrom='',list='';
function goHome(id){
 const path=id==='common'?'other':'article/'+id;
 if(pageId&&path!==here())return swap(path);
 if(!pageId){stepped=true;cameFrom=focusKey(document.activeElement)}
 go(path);
}
// Every window comes and goes in the same way, and the page underneath stays where it is when the wheel turns.
const holdStill=e=>{const box=topmost();if(box&&(e.target===box||box.contains(e.target)&&box.scrollHeight<=box.clientHeight))e.preventDefault()};
const timers=new Map();
function openWindow(box){
 clearTimeout(timers.get(box));box.classList.remove('leaving');
 if(!box.open){box.showModal();if($('#toast').classList.contains('visible'))placeToast();document.addEventListener('wheel',holdStill,{passive:false})}
}
function closeWindow(box,after){
 if(!usable(box))return;
 box.classList.add('leaving');
 if(box.contains($('#toast'))&&$('#toast').classList.contains('visible'))placeToast();
 timers.set(box,setTimeout(()=>{
   box.close();box.classList.remove('leaving');box.querySelector('.content').innerHTML='';
   if(!sheet.open&&!panel.open)document.removeEventListener('wheel',holdStill);
   after?.();
 },matchMedia('(prefers-reduced-motion:reduce)').matches?0:140));
}
function openSheet(same){
 if(!same)sheet.querySelector('.content').innerHTML='';
 openWindow(sheet);
}
function hideSheet(){
 stepped=false;
 closeWindow(sheet,()=>{if(list&&!pageId&&!panelId)return backToList();if(cameFrom)document.querySelector(cameFrom)?.focus({preventScroll:true});cameFrom=''});
}
async function closeSheet(){
 if(!pageId||!await flush())return;
 if(stepped)history.back();else await swap(view==='apply'?'applications':'');
}
// Pick up edits from the CLI or another tab when returning to the window.
window.addEventListener?.('focus',async()=>{
 if(finder.open||editing()||unsaved().length)return;
 try{const before=JSON.stringify(db);await reload();if(JSON.stringify(db)!==before)settle()}catch{}
});
// Everything that can be set is here, and nowhere else.
const settings=()=>`<details class="pickers right" data-fold="settings"><summary class="mini" title="${esc(tr('Settings'))}" aria-label="${esc(tr('Settings'))}">${icon('gear',18)}</summary><div>
 <h4><label for="language">${tr('Language')}</label></h4><select id="language">${Object.entries(languages).map(([k,l])=>opt(k,l.name,language)).join('')}</select>
 ${welcoming()?'':`<h4>${tr('Show in Plan')}</h4>${partTicks()}`}${example||welcoming()?'':`${calendarTicks()}<h4>${tr('The regular round')}</h4><p class="soft">${tr('Checks your dates, looks for new calls and asks how it went.')}</p><p class="with">${withLLM(tr('Do the regular round.'))}</p>`}<div class="links">${act(tr('Getting started'),'setup','','link')}${example?'':act(tr('See an example plan'),'example','','link')+(planned()?act(tr('What the LLM has done'),'recent','','link'):'')}</div></div></details>`;
async function speak(chosen){
 if(!await flush())return;
 try{localStorage.setItem('phd-language',chosen)}catch{}
 location.reload();
}
// The details of a task unfold under it, and the lines below glide along. Pressed again on the way, it turns.
function toggleTask(id){
 const open=!opened.has(id),row=()=>inTop(`.task[data-order="${CSS.escape(id)}"]`),time={duration:220,easing:'cubic-bezier(.3,.1,.2,1)',fill:open?'none':'forwards'};
 open?opened.add(id):opened.delete(id);
 if(open)render();
 const box=row()?.querySelector('.more');
 if(!box||calm())return render();
 const shut={height:'0px',paddingBottom:'0px',opacity:0},full={height:box.offsetHeight+'px',paddingBottom:getComputedStyle(box).paddingBottom,opacity:1};
 box.style.overflow='hidden';
 row().querySelector('.arrow svg').animate({rotate:open?['0deg','90deg']:['90deg','0deg']},time);
 box.animate(open?[shut,full]:[full,shut],time).onfinish=()=>{box.style.overflow='';if(!open&&box.isConnected&&!opened.has(id))settle()};
}
const focusKey=el=>!el||el===document.body?'':el.id?'#'+CSS.escape(el.id):
 ['act','set','field','visible','part','calendar','apply','trip','journal','day'].filter(k=>el.dataset[k]).map(k=>`[data-${k}="${CSS.escape(el.dataset[k])}"]`).join('')+
 ['value','id'].filter(k=>el.dataset[k]!==undefined).map(k=>`[data-${k}="${CSS.escape(el.dataset[k])}"]`).join('');
const foldKey=d=>d.dataset.fold||d.querySelector('summary').textContent.replace(/[\d()]/g,'').trim();
function render(){
 stale=waiting=false;
 const at=document.activeElement,key=focusKey(at),within=[panel,sheet].find(d=>d.contains(at))||document;
 const caret=at?.matches?.('textarea,[autocomplete=off]')?[at.selectionStart,at.selectionEnd]:null,written=caret&&!at.matches('.inline')?at.value:'';
 const before=rowPlaces(),places=[sheet,panel,document.scrollingElement].filter(Boolean).map(el=>[el,el.scrollTop]);
 const folds=[...document.querySelectorAll('details[open]')].map(foldKey);
 const scrolled=document.querySelector('.pickers[open]>div')?.scrollTop||0;
 $('#topbar').innerHTML=`<div class="topinner">${logo()}${act('Paraplui','page','','brand')}<nav aria-label="${esc(tr('Main menu'))}">${Object.entries(pages).map(([k,[path,name]])=>act(name+(view===k?'<i></i>':''),'page',path,'nav '+(view===k?'current':''))).join('')}${act(tr('Search'),'search','','nav',tr('Search everything (⌘ K)'))}${!welcoming()&&of('article').some(active)?act(tr('Share'),'share','plan','nav'):''}</nav>
 ${settings()}${act(icon('backup',17),'backup','','mini',tr('Back up'))}</div>`;
 $('#main').className=view;
 $('#main').innerHTML=exampleBar()+{plan:planPage,apply:applyPage}[view]();
 if(pageId&&!beside())sheet.querySelector('.content').innerHTML=pageId==='common'?commonPage():paperPage();
 placeStrip();ride.place();
 if(panelId)drawPanel();
 for(const d of document.querySelectorAll('details'))if(folds.includes(foldKey(d)))d.open=true;
 if(scrolled)document.querySelector('.pickers[open]>div')?.scrollTo?.(0,scrolled);
 document.title=(pageId==='common'?common.title:pageId?find(pageId).title:pages[view][1])+' · Paraplui';
 document.querySelectorAll('textarea.inline').forEach(fit);
 const again=key&&within.querySelector(key);
 if(again){again.focus({preventScroll:true});if(written)again.value=written;if(caret)again.setSelectionRange(...caret)}
 // Last, when every text has its full height. Before that the window is shorter and would lose its place.
 for(const [el,top] of places)if(el.scrollTop!==top)el.scrollTop=top;
 glide(before);
}

/* Under Applications a row that is answered glides to its new place, and the others make room. */
let listed='';
const rowKey=el=>el.dataset.row||el.dataset.fold||el.textContent;
function rowPlaces(){
 const same=JSON.stringify([view,filter,innerWidth]),was=listed;listed=same;
 if(was!==same||view!=='apply'||matchMedia('(prefers-reduced-motion:reduce)').matches)return null;
 return new Map([...document.querySelectorAll('.apps :is(.a[data-row],h3,details)')].map(el=>[rowKey(el),el.getBoundingClientRect()]).filter(([,box])=>box.height));
}
function glide(before){
 if(!before?.size)return;
 const moves=[...document.querySelectorAll('.apps>:is(.a[data-row],h3,details)')].map(el=>{const box=el.getBoundingClientRect(),old=before.get(rowKey(el));return {el,seen:box.height,by:old?old.top-box.top:0}}).filter(m=>m.seen&&Math.abs(m.by)>1);
 const most=Math.max(0,...moves.map(m=>Math.abs(m.by)));
 for(const {el,by} of moves){
   // The one that goes the longest way is the one that was answered. It passes over the rest.
   if(Math.abs(by)===most&&el.dataset.row&&moves.length>1){el.classList.add('gliding');setTimeout(()=>el.classList.remove('gliding'),520)}
   el.animate([{transform:`translateY(${by}px)`},{transform:'none'}],{duration:500,easing:'cubic-bezier(.3,.1,.2,1)'});
 }
}

/* The window for an application or a document, and for sharing, earlier versions and the choice of manuscript */
function drawPanel(){
 const [kind,id,key]=panelId.split('|'),r=find(id);
 if(!['share','news'].includes(kind)&&(!r||!['draft','versions'].includes(kind)&&!active(r))){list&&!pageId?backToList():closePanel(false);return}
 const top=panel.scrollTop,[head,body]=kind==='news'?newsPanel():kind==='share'?sharePanel(id):kind==='versions'?versionsPanel(r,key):kind==='draft'?draftPanel(r):r.kind==='resource'?docPanel(r):appPanel(r);
 panel.classList.toggle('wider',kind==='news'||kind==='record'&&opp(r));
 panel.querySelector('.content').innerHTML=`<div class="sheetbar">${head}${act(icon('close'),'close','','mini',tr('Close'))}</div><div class="whole-page inside">${body}</div>`;
 panel.querySelectorAll('textarea.inline').forEach(fit);
 panel.scrollTop=top;
}
function showPanel(id,kind='record'){
 const r=find(id);
 if(panelId.startsWith('news')&&kind==='record')list=panelId;
 if(kind==='record'&&r.kind==='article')return goHome(id);
 if(kind==='record'&&r.kind==='task')return goHome(home(r));
 const [what,key]=kind.split('|'),fresh=!usable(panel);
 panelId=[what,id,key].filter(Boolean).join('|');
 openWindow(panel);drawPanel();panel.scrollTop=0;
 if(fresh)panel.focus();
}
function closePanel(redraw=true){
 // What was opened from the list of news leads back to it.
 if(redraw&&list&&!pageId&&!panelId.startsWith('news'))return backToList();
 if(redraw&&panelId.startsWith('news')){markSeen();list=''}
 panelId='';closeWindow(panel);if(redraw)render();
}
function backToList(){const [,id]=list.split('|');list='';showPanel(id,'news')}

/* Search */
function openSearch(){
 finder.innerHTML=`<input id="query" placeholder="${esc(tr('Search everything in the plan'))}" aria-label="${esc(tr('Search'))}" autocomplete="off"><div id="hits"></div>`;
 const search=()=>{
   const words=$('#query').value.toLowerCase().trim().split(/\s+/);
   const text=r=>[r.title,label(r),r.description,(r.journals||[]).map(j=>j.name).join(' '),r.notes,r.path,r.url,r.country].join(' ').toLowerCase();
   const hits=words[0]?db.filter(r=>active(r)&&words.every(w=>text(r).includes(w))):manual(of('article'));
   $('#hits').innerHTML=hits.slice(0,40).map(r=>act(`<span class="grow">${esc(r.title)}</span><small>${types[r.kind]}${r.kind==='task'?' · '+esc(paperName(home(r))):''}</small>`,'hit',r.id,'text line')).join('')||empty(tr('No matches.'));
 };
 search();$('#query').oninput=search;finder.showModal();$('#query').focus();
}

// The page tells its own name. Without an answer the address has to do.
async function nameOf(url){
 toast(tr('Fetching the name …'));
 try{return (await request('name',{url})).name}
 catch{return new URL(url).hostname.replace(/^www\./,'')}
 finally{hush()}
}
/* What is written in an empty row is saved with Enter, with the tick, or by going on to something else. */
let adding=Promise.resolve();
function addTask(form){
 const made=saveTask(form);
 adding=made.catch(()=>{});
 return made;
}
async function saveTask(form){
 const field=form.elements.title,wrote=field.value.trim(),id=form.dataset.parent,{title,due,month=false}=readDate(wrote);
 if(!title)return null;
 field.value='';form.made=null;
 try{
   // A link among the general things becomes a document, named after the words around it or the page itself.
   const url=wrote.match(/(https?:\/\/|www\.)\S+/i)?.[0];
   if(id==='common'&&url){
     const whole=/^http/i.test(url)?url:'https://'+url;
     return form.made=await addDocument('',{url:whole,title:wrote.replace(url,'').trim()||await nameOf(whole)});
   }
   const parent=find(id);
   form.made=await save({kind:'task',title,due,status:'todo',...(month?{month}:{}),...(startsWith(title,everyWord('waiting'))?{waiting:true}:{}),...(startsWith(title,['deadline'])?{deadline:true}:{}),...(form.dataset.after?{after:id,outcome:form.dataset.after}:{}),articles:parent?.kind==='article'?[id]:[],related:parent&&parent.kind!=='article'?[id]:[]});
 }catch(error){field.value=wrote;throw error}
 // A date read from the text can always be taken back, with the text as it was written.
 if(due)toast(tr('Date: {0}',month?dueText(form.made):pretty(due,{weekday:'long',day:'numeric',month:'long'})),()=>change(form.made.id,{title:wrote,due:''}));
 return form.made;
}
// The task in a new row, saved first if it has not been. Pressing a button there has often already done it.
const written=async b=>{const form=b.closest('form');return form.elements.title.value.trim()?addTask(form):form.made};
const inTop=selector=>(topmost()||document).querySelector(selector);
document.addEventListener('focusout',e=>{
 const form=e.target.closest?.('.newtask,.newjournal,.newdoc,#newpaper'),box=form?.closest('.adder')||form;
 if(!form||box.contains(e.relatedTarget))return;
 // Going to another program also takes the focus, but then the field is still the active one.
 setTimeout(()=>{
   const field=form.querySelector('input');
   if(!field.value.trim()||box.contains(document.activeElement))return;
   if(form.matches('.newtask'))addTask(form).catch(report);else{form.left=true;form.requestSubmit()}
 });
});
document.addEventListener('keydown',e=>{
 const field=e.target;
 if(e.key!=='Escape'||!field.value||!field.matches?.('.newtask input,.newjournal input,.newdoc input,#newpaper input'))return;
 e.preventDefault();e.stopPropagation();field.value='';
},true);
/* Actions */
// What the place is called in Plan, for messages about where something went.
const onSurface=id=>moreOpen||inPlan(of('article')).some(a=>a.id===id);
const planPart=(r,id)=>id!=='common'?paperName(id):opp(r)?tr('Other applications'):tr('General tasks');
async function addDocument(id,data){
 const known=db.find(r=>r.kind==='resource'&&active(r)&&(data.root?r.root===data.root&&r.path===data.path:r.url===data.url));
 const parent=find(id),key=parent?.kind==='article'?'articles':'related';
 if(known){if(parent&&!linked(known,parent))await change(known.id,{[key]:[...known[key],id]});return known}
 return save({kind:'resource',articles:key==='articles'&&parent?[id]:[],related:key==='related'&&parent?[id]:[],...data});
}
async function useDraft(id,docId){
 const a=find(id),related=[...new Set([...(a.related||[]),a.manuscript,docId].filter(d=>d&&!find(d)?.articles?.includes(id)))];
 if(await change(id,{manuscript:docId,related}))closePanel();
}
const actions={
 weather:changeWeather,hill:v=>placeSign(v,'due',!onHill(find(v),'due')),
 bring:v=>{const [id,key]=v.split('|');asked.add(id+key);if(key==='manuscript')return showPanel(id,'draft');render();const el=$({notes:'.article [data-field=notes]',coauthors:'.article [data-field=coauthors]',journals:'#newjournal',docs:'#newdoc-'+CSS.escape(id)}[key]);el?.focus()},
 page:v=>{if(planned())greeting=again=false;go(v)},
 setup:()=>{again=planned();greeting=true;closePickers(null);go('')},home:goHome,panel:v=>showPanel(v),close:()=>closePanel(),leave:closeSheet,search:openSearch,
 hit:v=>{finder.close();showPanel(v)},
 undo:async()=>{const back=undo;undo=null;hush();await back?.()},
 versions:showVersions,
 revert:async v=>{const [id,key,i]=v.split('|'),text=earlier[Number(i)].text;closePanel(false);await changeWithUndo(id,{[key]:text},tr('The earlier version is back'))},
 backup:async()=>{await request('backup',{});toast(tr('A backup has been saved in the folder my-plan/backups.'))},
 unfold:toggleRow,share:v=>showPanel(v,'share'),preview:previewShare,file:saveFile,
 slide:v=>slide(Number(v)),others:toggleMore,calls:toggleCalls,allcalls:()=>{allCalls=!allCalls;unroll()},
 select:v=>{const r=find(v),back=!r.shared;return changeWithUndo(v,{shared:back},tr(back?'Pinned to the top: {0}':'No longer at the top: {0}',r.title))},kind:v=>{filter.kind=v;render();appear($('.apps'))},
 stage:v=>change(pageId,{stage:v}),
 // The first press says half done, the second done, and one more opens the task again.
 tick:v=>{const r=find(v),seen=halfway(r)?seenTask(v):null;return done(r)?change(v,{status:'todo'}):halfway(r)?changeWithUndo(v,{status:'done'},tr('Done: {0}',r.title)).then(()=>{if(done(find(v)))hookOff(seen)}):changeWithUndo(v,{status:'half-done'},tr('Half done: {0}',r.title))},
 untick:v=>changeWithUndo(v,{status:'todo'},tr('Unticked: {0}',find(v).title)),
 restore:v=>change(v,{removed:false}),
 remove:async v=>{
   await changeWithUndo(v,{removed:true},tr('Removed: {0}',find(v).title));
   if(v===pageId)await closeSheet();
 },
 readall:v=>{readAll.has(v)?readAll.delete(v):readAll.add(v);render()},
 untrip:v=>{const [g,trip]=v.split('|');return changeWithUndo(g,{related:find(g).related.filter(x=>x!==trip)},tr('Unlinked: {0}',find(g).title))},
 approve:approve,refuse:refuse,'approve-all':approveAll,
 news:()=>openNews(),recent:()=>openNews(true),example:startExample,'leave-example':leaveExample,
 more:toggleTask,
 'clear-date':v=>changeWithUndo(v,{due:'',...(find(v).month?{month:false}:{})},tr('No date: {0}',find(v).title)),
 // A date that is there can be taken away where it is changed.
 date:(v,b)=>{const r=find(v);b.outerHTML=dateField(r,'due',tr('Date'))+(r.due?act(icon('close',11),'clear-date',v,'mini',tr('Remove the date')):'');const el=[...(topmost()||document).querySelectorAll('input[type=date].inline')].find(i=>i.dataset.id===v&&i.dataset.field==='due'&&i.closest('.task'));el.focus({preventScroll:true});try{el.showPicker()}catch{}},
 // A new row has the same buttons as a task. They save it first.
 newdone:async(v,b)=>{await written(b);inTop('#'+CSS.escape('newtask-'+v))?.focus({preventScroll:true})},
 newdate:async(v,b)=>{const made=await written(b),button=made&&inTop(`[data-act=date][data-value="${CSS.escape(made.id)}"]`);if(button)actions.date(made.id,button)},
 newdeadline:async(v,b)=>{const made=await written(b);if(made?.kind==='task')await actions.flag(made.id+'|deadline')},
 // A deadline without a date is asked for one at once.
 flag:async v=>{
   const [id,key]=v.split('|'),r=find(id),on=!r[key];
   await change(id,{[key]:on});
   const button=on&&key==='deadline'&&!r.due&&inTop(`[data-act=date][data-value="${CSS.escape(id)}"]`);
   if(button)actions.date(id,button);
 },
 wake:v=>changeWithUndo(v,{after:'',outcome:''},tr('Shown at once: {0}',find(v).title)),
 newnote:async(v,b)=>{const made=await written(b);if(!made)return;opened.add(made.id);render();inTop(`[data-field=notes][data-id="${CSS.escape(made.id)}"]`)?.focus({preventScroll:true})},
 answer:async v=>{
   const [id,status]=v.split('|'),r=find(id);
   if(r.status===status)return change(id,{status:'undecided'});
   const mine=status!=='declined',where=home(r),part=planPart(r,onSurface(where)?where:'common');
   const text=mine&&!r.hidden?tr('{0}. It is in Plan under {1}',labels[status],part):labels[status]+': '+r.title;
   await changeWithUndo(id,{status},text);
 },
 pin:v=>{const r=find(v);return r.pinned?changeWithUndo(v,{pinned:false},tr('Hidden in Plan: {0}',r.title)):changeWithUndo(v,{pinned:true},tr('Shown in Plan: {0}',r.title))},
 'leave-out':v=>changeWithUndo(v,{hidden:true},tr('Hidden in Plan: {0}',eventName(find(v)))),
 'take-in':v=>change(v,{hidden:false}),
 open:v=>request('open',{id:v}),reveal:v=>request('open',{id:v,reveal:true}),
 pick:async v=>{const [id,kind]=v.split('|');await addDocument(id,await request('pick',{folder:kind==='folder'}))},
 unlink:async v=>{
   const [id,doc]=v.split('|'),r=find(doc),a=find(id),less=list=>(list||[]).filter(x=>x!==id);
   if(a.related?.includes(doc))await change(id,{related:a.related.filter(x=>x!==doc)});
   if(r.articles.includes(id)||r.related.includes(id))await change(doc,{articles:less(r.articles),related:less(r.related)});
   toast(tr('Unlinked: {0}',r.title));
 },
 unjournal:v=>{const [id,i]=v.split('|'),list=find(id).journals;return changeWithUndo(id,{journals:list.filter((_,n)=>n!==Number(i))},tr('Removed: {0}',list[i].name))},
 manuscript:v=>showPanel(v,'draft'),
 usedraft:async v=>useDraft(...v.split('|')),
 pickdraft:async v=>{const doc=await addDocument(v,await request('pick',{folder:false}));if(doc)await useDraft(v,doc.id)}
};
document.addEventListener('click',async e=>{
 const b=e.target.closest('button[data-act]');
 if(!b||b.dataset.act==='grip'||e.timeStamp-turned<400)return;
 const {act:name,value}=b.dataset;
 b.disabled=true;
 try{if(await flush())await actions[name](value,b)}catch(error){report(error)}finally{b.disabled=false}
});
// The right button takes a tick away again, wherever the circle is.
// Some browsers follow it with an ordinary click, which would tick it again.
let turned=-1e4;
document.addEventListener('contextmenu',async e=>{
 const b=e.target.closest?.('.check[data-act=tick]');
 if(!b)return;
 e.preventDefault();turned=e.timeStamp;
 const r=find(b.dataset.value);
 try{if((done(r)||halfway(r))&&await flush())await actions.untick(r.id)}catch(error){report(error)}
});
// The tick lists behave like menus: a press outside or Escape closes them.
const closePickers=except=>document.querySelectorAll('.pickers[open]').forEach(d=>{if(!d.contains(except))d.open=false});
document.addEventListener('pointerdown',e=>closePickers(e.target));
document.addEventListener('keydown',e=>{if(e.key==='Escape')closePickers(null)});
document.addEventListener('change',async e=>{
 const el=e.target,{set,id,link,attach,apply,trip}=el.dataset;
 try{
   if(el.id==='language')return speak(el.value);
   if(el.dataset.part)return choosePart(el.dataset.part,el.checked);
   if(el.dataset.calendar)return await chooseCalendar(el.dataset.calendar,el.checked);
   if(el.dataset.piece)return includePiece(el.dataset.id,el.dataset.piece,el.checked);
   if(!set&&!el.dataset.visible&&!link&&!attach&&!apply&&!trip&&!el.dataset.journal)return;
   if(!await flush())return;
   if(el.dataset.day){
     if(!el.validity.valid)return;
     return await save({id,version:find(id).version,journals:find(id).journals.map((j,n)=>n===Number(el.dataset.journal)?{...j,date:el.value}:j)},false);
   }
   if(el.dataset.journal){
     const a=find(id),i=Number(el.dataset.journal),status=el.value;
     const list=a.journals.map((j,n)=>n===i?{...j,status,date:status==='submitted'?today():''}:j),stage=stageAfter(a,list,status);
     return await changeWithUndo(id,{journals:list,...stage},a.journals[i].name+': '+journalStates[status]+(stage.stage?'. '+tr('The status is now {0}',stageNames[stage.stage]):''));
   }
   if(set==='status')await changeWithUndo(id,{status:el.value},(labels[el.value]||el.value)+': '+find(id).title);
   else if(set==='paper'){const part=planPart(find(id),el.value||'common');await changeWithUndo(id,{paper:el.value},tr('Moved to {0}',part))}
   else if(set)await change(id,{[set]:el.type==='checkbox'?el.checked:el.value});
   if(el.dataset.visible)await change(el.dataset.visible,{hidden:!el.checked});
   if(apply&&el.value)await changeWithUndo(el.value,{paper:apply},tr('Moved to {0}',paperName(apply)));
   if(trip&&el.value){const [g,to]=find(trip).kind==='grant'?[trip,el.value]:[el.value,trip];await changeWithUndo(g,{related:[...(find(g).related||[]),to]},tr('{0} is linked to {1}',eventName(find(g)),eventName(find(to))))}
   if(link){const r=find(link),others=r.articles.filter(a=>a!==el.value);await change(link,{articles:el.checked?[...others,el.value]:others})}
   if(attach&&el.value){const r=find(el.value),key=find(attach).kind==='article'?'articles':'related';await change(r.id,{[key]:[...r[key],attach]})}
 }catch(error){report(error);render()}
});
async function addCall(made,named){
 const written=$('#quickadd-title').value;
 // Emptied first, since what is written in a field is kept when the page is drawn again.
 $('#quickadd-title').value='';
 try{
   const saved=await save(made);
   if(!saved)return;
   toast(tr('Added: {0}',made.title));
   if(named)$('#quickadd-title').focus();
   else{showPanel(saved.id);const el=panel.querySelector('.headline');el.focus();el.select()}
 }catch(error){$('#quickadd-title').value=written;report(error)}
}
document.addEventListener('submit',async e=>{
 e.preventDefault();
 const form=e.target,f=form.elements;
 try{
   if(!await flush())return;
   if(form.classList.contains('newtask')){
     await addTask(form);
   }else if(form.classList.contains('newjournal')){
     const id=form.dataset.parent,text=f.name.value.trim(),url=text.match(/https?:\/\/\S+/i)?.[0]||'',name=text.replace(url,'').trim()||(url?await nameOf(url):'');
     if(!name)return;
     await change(id,{journals:[...(find(id).journals||[]),{name,status:'considered',url}]});
     if(!form.left)$('#newjournal').focus();
   }else if(form.classList.contains('newdoc')){
     const text=f.place.value.trim().replace(/^['"]|['"]$/g,'').replace(/\\ /g,' ');
     if(!text)return;
     const web=/^(https?:\/\/|www\.)/i.test(text),url=web&&!/^http/i.test(text)?'https://'+text:text;
     const data=web?{url,title:await nameOf(url)}:await request('locate',{path:text});
     await addDocument(form.dataset.parent,data);
     f.place.value='';render();
   }else if(form.id==='newpaper'){
     const title=f.title.value.trim();
     if(!title)return;
     f.title.value='';
     const saved=await save({kind:'article',title,status:'',stage:'idea'});
     // While the plan is being filled the next title can follow at once.
     if(saved&&welcoming()&&!form.left)$('#newpaper-title').focus();
     else if(form.left)toast(tr('Added: {0}',title));
     else if(saved)goHome(saved.id);
   }else if(form.id==='quickadd'){
     const url=f.title.value.match(/https?:\/\/\S+/i)?.[0]||'',name=f.title.value.replace(url,'').trim();
     if(!url&&!name)return f.title.focus();
     const title=name||await nameOf(url);
     const twin=db.find(r=>opp(r)&&active(r)&&(r.title.toLowerCase()===title.toLowerCase()||url&&r.url===url));
     // To write something down is not to decide on it.
     const made={kind:f.kind.value,title,url,due:f.due.value,status:'undecided'};
     // The window on a Mac shows no questions from the browser, so this one is asked in the message.
     if(twin)return toast(twin.due?tr('{0} is here already, with the deadline {1}.',twin.title,pretty(twin.due)):tr('{0} is here already.',twin.title),()=>addCall(made,name),tr('Add it anyway'));
     await addCall(made,name);
   }
 }catch(error){report(error)}
});
// Marking text and letting go outside is not a press outside.
let pressed;
document.addEventListener('pointerdown',e=>{pressed=e.target},true);
for(const [el,close] of [[sheet,closeSheet],[panel,()=>closePanel()],[finder,()=>finder.close()]]){
 el.addEventListener?.('cancel',async e=>{e.preventDefault();await flush();close()});
 el.addEventListener?.('click',async e=>{
   if(e.target!==el||pressed!==el)return;
   const box=el.getBoundingClientRect();
   if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom){await flush();close()}
 });
}
document.addEventListener('keydown',async e=>{
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(!finder.open&&!panel.open&&await flush())openSearch()}
 // Without preventDefault the same press also lands on whatever gets the focus back.
 if(e.key==='Enter'&&e.target.id==='query'){e.preventDefault();$('#hits button')?.click()}
});
window.addEventListener?.('beforeunload',e=>{if(unsaved().length){e.preventDefault();e.returnValue=''}});
let resizing;
window.addEventListener?.('resize',()=>{clearTimeout(resizing);resizing=setTimeout(settle,150)});
async function load(){
 if(wasExample())beginExample();
 await reload();
 greeting=!planned();
 route();
}
