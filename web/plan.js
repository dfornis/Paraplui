'use strict';
/* Plan: every article is a row and time runs across. The articles pinned to the top are what is shared,
   the others lie folded under them. What the person has decided to apply for is there by itself. */
let sharing=false;
const stageOf=r=>stages.includes(r.stage)?r.stage:'in-progress';
// The plan reaches from half a year back to a year and a half ahead, and is scrolled. The page for others starts today.
function range(){
 if(sharing)return [today(),addDays(548)];
 const from=asDate(today().slice(0,8)+'01'),to=new Date(from);
 from.setMonth(from.getMonth()-6);to.setMonth(to.getMonth()+18);
 return [iso(from),iso(to)];
}
function scale(from,to){
 const a=asDate(from),b=asDate(to);
 return s=>100*(asDate(s)-a)/(b-a);
}
function monthLines(from,to){
 const list=[],d=asDate(from.slice(0,8)+'01');
 for(;iso(d)<to;d.setMonth(d.getMonth()+1))if(iso(d)>=from)list.push(iso(d));
 return list;
}
const gridLines=(x,from,to)=>monthLines(from,to).map(d=>`<i class="m" style="left:${x(d)}%"></i>`).join('')+(today()>=from&&today()<to?`<i class="now" style="left:${x(today())}%"></i>`:'');
function monthNames(x,from,to,step=1){
 return monthLines(from,to).filter((d,i)=>i%step===0&&x(d)<96).map(d=>`<span class="lab" style="left:calc(${x(d)}% + 3px)">${pretty(d,{month:'short'})}${d.slice(5,7)==='01'?`<span class="year"> ${d.slice(0,4)}</span>`:''}</span>`).join('');
}
// While sharing is true the page for others is drawn: the same rows without reproach.
// Place the applications of one row in as few lanes as their labels allow. The first three named tasks are written out too, the others are dots.
// What has no date at all is told under the title of the article instead, where it cannot be taken for a part of another line.
const dateless=r=>!r.due&&!r.decision&&!r.start;
const goneText=r=>missed(r)?tr('closed {0}',pretty(r.due)):tr('answer {0}',pretty(r.decision));
function track(apps,tasks,width,named=[]){
 const [from,to]=range(),x=scale(from,to),inside=d=>d&&d>=from&&d<to,lanes=[];
 const px=d=>x(d)*width/100,start=Math.max(0,px(today()));
 let html='';
 for(const own of [...apps.filter(a=>!dateless(a)),...named]){
   // A task that is due some time in a month takes up the whole of it.
   const task=own.kind==='task',r=task&&own.month?{...own,start:monthStart(own.due),end:own.due,due:''}:own;
   const tardy=(missed(r)||unanswered(r)||task&&late(own.due))&&!sharing;
   const seen=[r.due,r.decision,r.start].filter(d=>inside(d)&&(!tardy||d>=today())).sort(),running=r.start&&r.start<to&&(r.end||r.start)>=from;
   const undated=tardy&&!seen.length&&!running;
   if(!seen.length&&!running&&!undated)continue;
   const whole=task?r.title:eventName(r),when=tardy?', '+(task?dueText(own):goneText(r)):'',room=30-when.length,name=named.indexOf(own)>2&&!own.month?'':(whole.length>room?whole.slice(0,room-2).trim()+'…':whole)+when,w=name.length*6+(name?12:0);
   const s=running?Math.max(0,px(r.start)):null,e=running?Math.min(width,Math.max(s+6,px(r.end||r.start))):null;
   const first=seen.length?px(seen[0]):s??start,before=seen.filter(d=>d!==r.start).map(px).at(-1)??-99;
   let left;
   if(undated)left=start+4;
   else if(running&&s-w>before+8&&s-w>=0)left=s-w;
   else{left=(running?e:before)+7;if(left+w>width)left=Math.max(0,(running?s:first)-w-4)}
   const lo=Math.min(first,left,s??first)-6,hi=Math.max(before,left+w,e??0)+4;
   let n=lanes.findIndex(used=>used.every(([a,b])=>hi<a||lo>b));
   if(n<0)n=lanes.push([])-1;
   lanes[n].push([lo,hi]);
   const at=d=>`left:${x(d)}%`,tip=task?r.title+', '+dueText(own):[r.title,label(r),r.opens&&tr('opens {0}',pretty(r.opens)),r.due&&tr('deadline {0}',pretty(r.due)),r.decision&&tr('answer {0}',pretty(r.decision)),span(r),!sharing&&clashes(r).length&&tr('overlaps with {0}',clashes(r).map(eventName).join(', '))].filter(Boolean).join(' · ');
   const marks=[...seen.filter(d=>d!==r.start).flatMap(d=>[px(d)-6,px(d)+6]),...(running?[s-2,e+2]:[])];
   const ends=[...seen,...(running?[r.start<from?from:r.start]:[])].sort();
   html+=`<button type="button" class="app${task?'':' '+r.kind}${undecided(r)?' faint':''}" data-act="${task?'home':'panel'}" data-value="${esc(task?home(r):r.id)}" title="${esc(tip)}" aria-label="${esc(tip)}" style="--n:${n}"${name?` data-at="${[n,left,w,...marks].map(Math.round).join()}"`:''}>
   ${ends.length>1?`<i class="ln" style="${at(ends[0])};width:${x(ends.at(-1))-x(ends[0])}%"></i>`:''}
   ${r.opens&&r.due&&r.due>=from&&r.opens<to?`<i class="open" style="left:${Math.max(0,x(r.opens))}%;width:${Math.min(100,x(r.due))-Math.max(0,x(r.opens))}%"></i>`:''}
   ${inside(r.due)?`<i class="${task?'dot':'due'}" style="${at(r.due)}"></i>`:''}${inside(r.decision)?`<i class="ans" style="${at(r.decision)}"></i>`:''}
   ${running?`<i class="${task?'mon':'ev'} ${!task&&!sharing&&!over(r)&&clashes(r).length?'clash':''}" style="left:${Math.max(0,x(r.start))}%;width:${Math.min(100,x(r.end||r.start))-Math.max(0,x(r.start))}%"></i>`:''}
   ${name?`<span class="name ${tardy?'late':''}" style="left:${100*left/width}%">${esc(name)}</span>`:''}</button>`;
 }
 const dots=tasks.filter(t=>inside(t.due)).map(t=>`<i class="dot" style="left:${x(t.due)}%" title="${esc(t.title+', '+pretty(t.due))}"></i>`).join('');
 return `<div class="t" style="--lanes:${Math.max(1,lanes.length)}">${gridLines(x,from,to)}${html}${dots}</div>`;
}
// How far the plan has been scrolled, in days from today. A new drawing starts where the last one was.
let scrolled=0,following=0;
const dayWidth=()=>trackWidth()/Math.round((asDate(range()[1])-asDate(range()[0]))/864e5);
const todayAt=()=>Math.round((asDate(today())-asDate(range()[0]))/864e5);
function placeStrip(){const el=$('.strip');if(el){el.scrollLeft=(todayAt()+scrolled)*dayWidth()-12;markStrip(el);followNames(el)}}
// A name follows along as long as any part of its line is seen, so that a line never seems to belong to another name.
// It runs on the shared page too, and uses nothing from outside.
function followNames(strip){
 const names=strip.querySelector('.lines')?.offsetLeft||0,from=strip.scrollLeft+(names?12:4),to=strip.scrollLeft+strip.clientWidth-names-6;
 for(const track of strip.querySelectorAll('.t')){
   const rows=[...track.children].filter(el=>el.dataset.at).map(el=>{const [lane,home,width,...marks]=el.dataset.at.split(',').map(Number);return {el:el.querySelector('.name'),lane,home,width,marks,left:home}});
   for(const row of rows){
     const {home,width,marks}=row,a=Math.min(...marks),b=Math.max(...marks);
     // Half a name that is left when its line has passed says nothing.
     row.el.style.visibility=b<=from&&home<from||a>=to&&home+width>to?'hidden':'';
     if(home>=from&&home+width<=to||!(b>from&&a<to))continue;
     const pairs=marks.flatMap((m,i)=>i%2?[]:[[m,marks[i+1]]]),others=rows.filter(o=>o!==row&&o.lane===row.lane).flatMap(o=>[...o.marks.flatMap((m,i)=>i%2?[]:[[m,o.marks[i+1]]]),[o.left,o.left+o.width]]);
     const free=left=>left>=from&&left+width<=to&&[...pairs,...others].every(([c,d])=>left+width<=c||left>=d);
     const spots=[from,to-width,...pairs.flatMap(([c,d])=>[d+3,c-width-3])].filter(free);
     if(spots.length)row.left=spots.reduce((p,q)=>Math.abs(q-home)<Math.abs(p-home)?q:p);
   }
   for(const row of rows)row.el.style.left=row.left+'px';
 }
}
const markStrip=el=>el.classList.toggle('moved',Math.abs(scrolled)>4);
document.addEventListener('scroll',e=>{
 const el=e.target;
 if(!el.classList?.contains('strip'))return;
 scrolled=(el.scrollLeft+12)/dayWidth()-todayAt();markStrip(el);
 cancelAnimationFrame(following);following=requestAnimationFrame(()=>followNames(el));
},true);
function slide(months){
 const el=$('.strip'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 el.scrollTo({left:(todayAt()+(months?scrolled+months*30.4:0))*dayWidth()-12,behavior:calm?'auto':'smooth'});
}
function trackWidth(){
 const all=Math.min(1080,($('#main')?.clientWidth||1130)-51);
 const [from,to]=range();
 return Math.round((innerWidth<=760?all:all-330)*(asDate(to)-asDate(from))/864e5/284);
}
const check=r=>act(done(r)?icon('check',13):'','tick',r.id,'check '+(r.waiting&&!halfway(r)&&!done(r)?'turn ':'')+(halfway(r)?'half':done(r)?'full':''),tr(done(r)?'Open again: {0}':halfway(r)?'Done: {0}':'Half done: {0}',r.title)+(halfway(r)?' · '+tr('right-click to untick'):''));
const late=d=>d&&d<today()?'late':'';
/* What the plan shows besides the articles is chosen in the settings. */
const parts=[['calls',tr('Other applications')],['general',tr('General tasks')],['near',tr('Coming up')]];
let showing={};
try{showing=JSON.parse(localStorage.getItem('phd-shows')||'{}')||{}}catch{}
const shows=key=>showing[key]??true;
function choosePart(part,on){
 showing[part]=on;
 try{localStorage.setItem('phd-shows',JSON.stringify(showing))}catch{}
 render();
}
const legend=()=>[['open','Open for applications'],['due','Deadline'],['ans','Answer'],['ev','Takes place'],['dot','Task']].map(([k,l])=>`<span><i class="${k}"></i>${tr(l)}</span>`).join('');
const partTicks=()=>parts.map(([key,name])=>`<label><input type="checkbox" data-part="${key}" ${shows(key)?'checked':''}>${name}</label>`).join('');

/* An unfolded article stays unfolded until it is closed, also after a reload. */
const unfolded=new Set();
try{for(const id of JSON.parse(localStorage.getItem('phd-unfolded')||'[]'))unfolded.add(id)}catch{}
function rememberRow(id,open){
 open?unfolded.add(id):unfolded.delete(id);
 try{localStorage.setItem('phd-unfolded',JSON.stringify([...unfolded]))}catch{}
}
// The articles that are not pinned to the top lie under a line that is opened and closed.
let moreOpen=false;
try{moreOpen=localStorage.getItem('phd-more')==='1'}catch{}
function toggleMore(){
 moreOpen=!moreOpen;
 try{localStorage.setItem('phd-more',moreOpen?'1':'')}catch{}
 render();
 if(moreOpen)rise('others');
}
// The other applications can be folded away in the same manner, and are open until then.
let callsOpen=true;
try{callsOpen=localStorage.getItem('phd-calls')!=='0'}catch{}
function toggleCalls(){
 callsOpen=!callsOpen;
 try{localStorage.setItem('phd-calls',callsOpen?'1':'0')}catch{}
 render();
 if(callsOpen)rise('calls');
}
// What comes forward rises into place, up to the next heading.
function rise(what){for(let el=$(`[data-act=${what}]`).closest('h3').nextElementSibling;el&&el.tagName!=='H3';el=el.nextElementSibling)appear(el)}
const folding=(what,open,name)=>`<button type="button" class="possible" data-act="${what}" aria-expanded="${open}">${icon('next',12)}${name}</button>`;
function toggleRow(id){
 const item=[...document.querySelectorAll('.item')].find(el=>el.dataset.order===id),inner=item.querySelector('.unfold>div');
 const open=!unfolded.has(id);
 rememberRow(id,open);
 if(open){inner.innerHTML=unfoldedRows(id,trackWidth());inner.querySelectorAll('textarea.inline').forEach(fit);void inner.offsetHeight}
 else setTimeout(()=>{if(!unfolded.has(id))inner.innerHTML=''},350);
 item.classList.toggle('unfolded',open);
 item.querySelector('.chevron').setAttribute('aria-expanded',open);
}
// One application or task on a line of its own has room for its dates in words.
// The list of applications passes its own months, and has the last day in words already.
function datedTrack(r,width,cls='',months=range(),behind='',dueInWords=true){
 const [from,to]=months,x=scale(from,to),px=d=>x(d)*width/100,inside=d=>d&&d>=from&&d<to,marks=[];
 const whole=r.kind==='task'&&r.month;
 const mark=(d,kind,what)=>{if(inside(d))marks.push({a:px(d)-6,b:px(d)+6,text:(kind==='due'&&roughDate(r)?tr('c.')+' ':'')+pretty(d),what,html:`<i class="${kind}" style="left:${x(d)}%"></i>`})};
 // The whole time an application can be sent in is a band that ends at the deadline.
 const period=r.opens&&r.due&&r.due>=from&&r.opens<to?`<i class="open" style="left:${Math.max(0,x(r.opens))}%;width:${Math.min(100,x(r.due))-Math.max(0,x(r.opens))}%"></i>`:'';
 if(whole&&r.due>=from&&monthStart(r.due)<to){
   const s=Math.max(0,x(monthStart(r.due))),e=Math.min(100,x(r.due));
   marks.push({a:s*width/100-2,b:e*width/100+2,text:dueText(r),what:'',html:`<i class="mon" style="left:${s}%;width:${e-s}%"></i>`});
 }else if(r.kind==='task')mark(r.due,'dot','');
 else{
   if(!r.due)mark(r.opens,'opn','opens {0}');
   mark(r.due,'due','deadline {0}');mark(r.decision,'ans','answer {0}');
   if(r.start&&r.start<to&&(r.end||r.start)>=from){
     const s=Math.max(0,x(r.start)),e=Math.min(100,x(r.end||r.start));
     marks.push({a:s*width/100-2,b:Math.max(e*width/100,s*width/100+6)+2,text:span(r),what:'',html:`<i class="ev ${clashes(r).length&&!over(r)?'clash':''}" style="left:${s}%;width:${e-s}%"></i>`});
   }
 }
 marks.sort((a,b)=>a.a-b.a);
 const taken=marks.map(m=>[m.a,m.b]),free=(a,b)=>a>=0&&b<=width&&taken.every(([c,d])=>b<=c||a>=d);
 // The last day is placed first. Without room at its mark it says what it is, after the marks that crowd it.
 const lastFirst=[...marks].sort((a,b)=>(b.what==='deadline {0}')-(a.what==='deadline {0}'));
 // A last day or an answer that went by comes before the dates that are left.
 let gone='';
 if((missed(r)&&dueInWords||unanswered(r))&&!sharing){
   const text=goneText(r),w=text.length*5.9+8,left=[Math.max(0,px(today()))+2,...marks.map(m=>m.b)].find(a=>free(a,a+w));
   if(left!==undefined){taken.push([left,left+w]);gone=`<span class="date late" style="left:${100*left/width}%">${esc(text)}</span>`}
 }
 const labels=lastFirst.map(m=>{
   if(!dueInWords&&m.what==='deadline {0}')return '';
   // A task that is late has its date at today, where it is seen.
   const behindTime=r.kind==='task'&&r.due<today(),starts=behindTime?[Math.max(m.b,px(today())+2)]:[m.b];
   let text=m.text,w=text.length*5.9+8,left=[...starts,m.a-w].find(a=>free(a,a+w));
   if(left===undefined&&m.what==='deadline {0}'){text=tr(m.what,m.text);w=text.length*5.9+8;left=marks.filter(o=>o.b>m.b).map(o=>o.b).find(a=>free(a,a+w))}
   if(left===undefined)return '';
   taken.push([left,left+w]);
   return `<span class="date ${behindTime?'late':''}" style="left:${100*left/width}%">${esc(text)}</span>`;
 });
 // The line stops at the edge of a period and in the middle of a single day.
 const point=m=>m.a+(m.what||r.kind==='task'?6:2),from0=marks.length?point(marks[0]):0,to0=marks.length?point(marks.at(-1)):0;
 const line=marks.length>1?`<i class="ln" style="left:${100*from0/width}%;width:${100*(to0-from0)/width}%"></i>`:'';
 return `<div class="t ${cls} ${marks.length?'':'blank'}" title="${esc([period&&tr('opens {0}',pretty(r.opens)),...marks.map(m=>m.what?tr(m.what,m.text):m.text)].filter(Boolean).join(' · '))}">${behind}${gridLines(x,from,to)}${period}${line}${marks.map(m=>m.html).join('')}${labels.join('')}${gone}</div>`;
}
const leaveOut=r=>act(icon(r.hidden?'plus':'close',11),r.hidden?'take-in':'leave-out',r.id,'mini quiet',tr(r.hidden?'Show {0} in Plan':'Hide {0} in Plan',eventName(r)));
const appRow=(r,choice,width,cls='')=>`<div class="s ${cls}"><div class="line">${icon(r.kind,13)}${act(esc(r.title),'panel',r.id,'text grow',r.notes?r.title+'. '+r.notes:'')}${choice}</div>${datedTrack(r,width,cls)}</div>`;
function unfoldedRows(id,width){
 const rows=tasksOf(id),blank=datedTrack({kind:'task'},width);
 const shared=id==='common',apps=shared?[]:byDate(db.filter(r=>(chosen(r)||going(r))&&home(r)===id));
 return `<div>${openTasks(rows).map(r=>taskLine(r,datedTrack(r,width))).join('')}</div>
 ${rows.filter(proposal).map(r=>`<div class="s idea">${ideaLine(r)}${datedTrack(r,width,'faint')}</div>`).join('')}
 <div class="s">${newTask(id)}${blank}</div>
 ${revisions(find(id)).map(r=>`<div class="s"><div class="line">${icon('article',13)}${act(esc(r.title),'home',id,'text grow')}</div>${datedTrack(r,width)}</div>`).join('')}
 ${apps.map(r=>appRow(r,statusChoice(r)+leaveOut(r),width,r.hidden||undecided(r)?'faint':'')).join('')}
 <div class="s foot"><div class="line">${act(tr(shared?'All tasks and documents':'Open the article')+icon('next',12),'home',id,'link pale')}</div>${blank}</div>`;
}
const chevron=(r,open)=>`<button type="button" class="chevron" data-act="unfold" data-value="${esc(r.id)}" aria-expanded="${open}" aria-label="${esc(tr('Unfold {0}',r.title))}" title="${esc(tr('Unfold'))}">${icon('next',14)}</button>`;
const liked=r=>undecided(r)&&r.status==='interested'&&!passed(r)&&!r.hidden;
// Whose turn it is, and what is applied for without any date, stand under the title. Most articles have neither.
const waitName=t=>startsWith(t.title,everyWord('waiting'))?t.title:tr('Waiting: {0}',t.title);
// How long it has been is worth knowing after a week. It is not for the page that is shared.
const sinceDay=d=>d&&!sharing&&d<=addDays(-7)?tr('since {0}',pretty(d)):'';
const waitText=(name,since)=>[name,sinceDay(since)].filter(Boolean).join(' ');
const waitRow=(name,since,tip,more=0)=>`<small class="waits" title="${esc(tip)}">${icon('wait',11)}<span>${esc(name)}</span>${sinceDay(since)?`<em>${esc(sinceDay(since))}</em>`:''}${more?' +'+more:''}</small>`;
function waitLine(id){
 const [first,...more]=waitsOf(id);
 return first?waitRow(waitName(first),first.since,[first,...more].map(t=>waitText(waitName(t),t.since)).join(' · '),more.length):'';
}
// An article that lies with a journal waits too. The name of the journal says more than the status, unless the person has written one.
const sentTo=r=>(r.journals||[]).filter(j=>j.status==='submitted').sort((a,b)=>(b.date||'').localeCompare(a.date||''))[0];
function standing(r){
 const sent=sentTo(r),at=sent?tr('With {0}',sent.name):'';
 return `${r.status||!sent?`<small>${esc(r.status||stageNames[stageOf(r)])}</small>`:''}${sent?waitRow(at,sent.date,waitText(at,sent.date)):''}`;
}
const looseLine=apps=>apps.filter(dateless).map(a=>`<small class="loose">${act(icon(a.kind,12)+`<span>${esc(eventName(a))}, ${a.opens?tr('opens {0}',pretty(a.opens)):tr('no date')}</span>`,'panel',a.id,'text')}</small>`).join('');
function articleLane(r,width){
 const open=unfolded.has(r.id),todo=openTasks(tasksOf(r.id)),apps=[...revisions(r),...byDate([...appsOf(r.id).filter(a=>!a.hidden),...db.filter(a=>liked(a)&&home(a)===r.id)])];
 const tools=`<span class="tools">${act(icon('pin',13),'select',r.id,'mini pin '+(r.shared?'on':''),tr(r.shared?'Unpin {0} from the top':'Pin {0} to the top',r.title))}${grip(r)}</span>`;
 return `<div class="item sortable${open?' unfolded':''}" data-order="${esc(r.id)}"><div class="r"><div class="what ${['idea','published'].includes(stageOf(r))?'light':''}">${chevron(r,open)}${act(esc(r.title),'home',r.id,'title')}${standing(r)}${waitLine(r.id)}${looseLine(apps)}${tools}</div>
 ${track(apps,[],width,byDate(todo.filter(t=>t.due)))}</div><div class="unfold"><div>${open?unfoldedRows(r.id,width):''}</div></div></div>`;
}
// Dragging works within a stage, so each has a box of its own.
const lanesOf=(papers,width)=>stages.map(s=>`<div>${papers.filter(r=>stageOf(r)===s).map(r=>articleLane(r,width)).join('')}</div>`).join('');
// Everything that is active under Applications is in one place in Plan: on the row of its article, or else among the others.
// It is among the others too while its article is folded away, or when none of its dates are in the months that are drawn.
const drawn=r=>{const days=[r.due,r.decision,r.start,r.end].filter(Boolean),[from,to]=range();return !days.length||days.some(d=>d>=from&&d<to)};
const nextDay=r=>missed(r)||unanswered(r)?today():[r.due,r.decision,r.start,r.opens].find(d=>d>=today())||'9999';
const otherCalls=rows=>byDate(db.filter(r=>going(r)&&!r.hidden&&!(rows.has(home(r))&&drawn(r)))).sort((a,b)=>nextDay(a).localeCompare(nextDay(b)));
let allCalls=false;
const callLane=(r,width)=>appRow(r,statusChoice(r)+leaveOut(r),width,'pinned '+(undecided(r)?'faint':''));
const docLine=(r,width)=>`<div class="s pinned"><div class="line">${docIcon(r)}${openDoc(r,esc(r.title),'text grow')}</div>${datedTrack(r,width)}</div>`;
const inPlan=papers=>papers.some(r=>r.shared)?papers.filter(r=>r.shared):papers;
function board(papers,width){
 const [from,to]=range(),x=scale(from,to),first=inPlan(papers),others=papers.filter(r=>!first.includes(r));
 const calls=shows('calls')?otherCalls(new Set((moreOpen?papers:first).map(r=>r.id))):[],most=calls.length>6?5:6;
 const key=`<p class="key hint${example?' on':''}">${legend()}</p>`;
 const part=(name,rows)=>rows.length?`<h3>${name}</h3>${rows.join('')}`:'',add=form=>`<div class="s pinned">${form}</div>`;
 const docs=[...new Set([...docsOf('common'),...of('resource').filter(r=>r.pinned)])];
 const callRows=(allCalls?calls:calls.slice(0,most)).map(r=>callLane(r,width));
 if(calls.length>most)callRows.push(`<div class="s pinned"><div class="line">${act(allCalls?tr('Show fewer'):tr('Show all {0}',calls.length),'allcalls','','link pale')}</div>${datedTrack({kind:'task'},width)}</div>`);
 const general=shows('general')?[`<div>${openTasks(tasksOf('common')).map(r=>taskLine(r,datedTrack(r,width))).join('')}</div>`,...docs.map(r=>docLine(r,width)),add(newTask('common',tr('Your own task, with a date or a link'))+key)]:[];
 const newPaper=add(`<form id="newpaper" class="line">${icon('plus',13)}<input id="newpaper-title" name="title" placeholder="${esc(tr('New article'))}" aria-label="${esc(tr('New article'))}" autocomplete="off"></form>`);
 return `<section class="board"><div class="strip" style="--w:${width}px"><div><div class="r head"><span class="shift">${act(tr('Today'),'slide','0','link back')}${act(icon('back',14),'slide','-3','mini',tr('Earlier'))}${act(icon('next',14),'slide','3','mini',tr('Later'))}</span><div class="t">${monthNames(x,from,to)}</div></div>
 <div class="lanes"><div class="lines">${gridLines(x,from,to)}</div>${lanesOf(first,width)}
 ${others.length?`<h3>${folding('others',moreOpen,tr('More articles ({0})',others.length))}</h3>${moreOpen?lanesOf(others,width)+newPaper:''}`:newPaper}
 ${calls.length?`<h3>${folding('calls',callsOpen,tr('Other applications')+(callsOpen?'':` (${calls.length})`))}</h3>${callsOpen?callRows.join(''):''}`:''}${part(act(tr('General tasks'),'home','common','text'),general)}${general.length?'':add('<span></span>'+key)}</div></div></div></section>`;
}
// Each collision is told once, from the application that has the most of them.
function collisions(){
 const told=new Set(),lines=[];
 for(const r of db.filter(a=>chosen(a)&&!over(a)).sort((a,b)=>clashes(b).length-clashes(a).length)){
   const hits=clashes(r).filter(a=>!told.has(a.id+r.id));
   hits.forEach(a=>told.add(r.id+a.id));
   if(hits.length)lines.push(tr('{0} overlaps with {1}',eventName(r),hits.map(eventName).join(', ')));
 }
 return lines;
}
function coming(){
 const limit=addDays(42),items=[];
 for(const r of db){
   if(r.kind==='task'&&openTasks([r]).length&&r.due&&r.due<=limit)items.push([r.due,r,'']);
   if(r.kind==='article'&&active(r))for(const j of revisions(r))if(j.due<=limit)items.push([j.due,j,'']);
   if(!chosen(r)||over(r)&&!missed(r)&&!unanswered(r))continue;
   if(r.status==='to-apply'&&r.opens>=today()&&r.opens<=limit)items.push([r.opens,r,'opens']);
   if(r.status==='to-apply'&&r.due&&r.due<=limit)items.push([r.due,r,'deadline']);
   if(r.status==='applied'&&r.decision&&r.decision<=limit)items.push([r.decision,r,'answer']);
   if(r.start>=today()&&r.start<=limit)items.push([r.start,r,'starts']);
 }
 return items.sort((a,b)=>a[0].localeCompare(b[0]));
}
const nearText=(r,what)=>esc(r.kind==='task'||!what?r.title:eventName(r)+', '+tr(what));
const nearDate=(d,r,what)=>`<time class="${late(d)}">${what==='deadline'&&roughDate(r)?tr('c.')+' ':''}${r.kind==='task'?dueText(r):pretty(d)}</time>`;
const nearHome=r=>r.kind==='journal'?r.id:home(r);
// What is due in the next six weeks lies below the plan. A long list is folded: what is late must not push away what is coming.
let allNear=false;
function shortNear(rows,most=12){
 const gone=rows.filter(([d])=>d<today()),ahead=rows.filter(([d])=>d>=today()),kept=gone.slice(-Math.max(3,most-ahead.length));
 return [...kept,...ahead].slice(0,most);
}
function nearBlock(){
 const item=([d,r,what])=>{const inside=['task','journal'].includes(r.kind);return act(nearText(r,what),inside?'home':'panel',inside?nearHome(r):r.id,'text',[r.title,paperName(nearHome(r))].join(' · '))};
 const all=coming(),short=shortNear(all),rows=allNear?all:short;
 return `<section class="near"><h2>${tr('Coming up')}</h2>${rows.length?`<ol style="--rows:${Math.ceil(rows.length/3)}">${rows.map(n=>`<li>${nearDate(...n)}${n[1].kind==='task'?check(n[1]):'<i></i>'}${item(n)}</li>`).join('')}</ol>`:empty(tr('Nothing in the next six weeks.'))}
 ${all.length>short.length?act(allNear?tr('Show fewer'):tr('Show all {0}',all.length),'allnear','','link pale'):''}</section>`;
}
// Last come decisions that are waiting, collisions, and articles that can be brought back.
function looseEnds(){
 const limit=addDays(42),waiting=rounds(db.filter(undecided)).filter(r=>r.due>=today()&&r.due<=limit).length,gone=db.filter(r=>r.kind==='article'&&!active(r));
 return `${waiting?act(tr(waiting===1?'{0} application without a decision closes by {1}':'{0} applications without a decision close by {1}',waiting,pretty(limit,{day:'numeric',month:'long'}))+icon('next',13),'page','applications','link pale'):''}
 ${collisions().map(t=>`<p class="late clashline">${esc(t)}</p>`).join('')}
 ${gone.length?`<details class="fold"><summary>${tr('Removed articles ({0})',gone.length)}</summary>${gone.map(r=>`<div class="line"><span class="grow">${esc(r.title)}</span>${act(tr('Restore'),'restore',r.id,'link')}</div>`).join('')}</details>`:''}`;
}
function planPage(){
 if(welcoming())return welcomePage();
 const papers=manual(of('article')),told=newsLine();
 return `${told?`<div class="bar plain">${told}</div>`:''}${board(papers,trackWidth())}<div class="below">${shows('near')?nearBlock():''}${looseEnds()}</div>`;
}
