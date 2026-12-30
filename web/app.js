'use strict';
/* Data, saving and the pieces every page uses. */
chooseLanguage();
const $=s=>document.querySelector(s);
const esc=(x='')=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sheet=$('#sheet'),panel=$('#panel'),finder=$('#finder');
// An article lies over the page, and an application or a document over both. Only the topmost can be used.
const usable=d=>d.open&&!d.classList.contains('leaving');
const topmost=()=>[finder,panel,sheet].find(usable)||null;
const types={article:tr('Article'),task:tr('Task'),conference:tr('Conference'),grant:tr('Funding'),school:tr('Summer school'),resource:tr('Document')};
const roots={home:'~',icloud:'iCloud Drive',general:'documents',github:'GitHub'};
const stages=['in-progress','with-journal','accepted','idea','published'],steps=['idea','in-progress','with-journal','accepted','published'];
const stageNames={idea:tr('Idea'),'in-progress':tr('In progress'),'with-journal':tr('With a journal'),accepted:tr('Accepted (article)'),published:tr('Published')};
const common={id:'common',title:tr('General')};
// view is the page underneath, pageId the article that lies over it, if any.
// path is the whole path of the folder, and system what kind of computer this is.
let db=[],folder='',path='',system='mac',view='plan',pageId='',panelId='',timer;

/* Dates are plain local calendar days. */
// They are asked for thousands of times when the plan is drawn, so they are put together by hand, and what writes a date in words is made once and kept.
const iso=d=>isNaN(d)?'Invalid Date':`${String(d.getFullYear()).padStart(4,'0')}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const writers=new Map();
function dateWords(d,locale,options){
 const key=locale+JSON.stringify(options);
 if(!writers.has(key))writers.set(key,new Intl.DateTimeFormat(locale,options));
 return isNaN(d)?'Invalid Date':writers.get(key).format(d);
}
const asDate=s=>new Date(s+'T12:00:00');
const pretty=(s,options={day:'numeric',month:'short'})=>s?dateWords(asDate(s),speech().locale,options).replace(/\.$/,''):'';
function today(){return iso(new Date())}
const addDays=(n,from=today())=>{const d=asDate(from);d.setDate(d.getDate()+n);return iso(d)};
// A task can be due some time in a month. Its date is then the last day, and the month is what is told.
const dueText=r=>r.month?pretty(r.due,{month:'long',...(r.due.slice(0,4)===today().slice(0,4)||r.due<=addDays(330)?{}:{year:'numeric'})}):pretty(r.due);
const monthStart=d=>d.slice(0,8)+'01';
const span=r=>r.start?(r.end&&r.end!==r.start?pretty(r.start)+' – '+pretty(r.end):pretty(r.start)):'';
// The names of months and days in every language of the app, so that a task can be written in any of them.
const everyWord=key=>Object.values(languages).flatMap(l=>l[key]);
const namesOf=(options,days)=>Object.values(languages).map(l=>days.map(d=>new Date(2024,d.m||0,d.d).toLocaleDateString(l.locale,options).toLowerCase()));
const monthWords=namesOf({month:'long'},Array.from({length:12},(_,m)=>({m,d:1})));
const weekDays=namesOf({weekday:'long'},Array.from({length:7},(_,d)=>({d:d+7})));
const monthOf=word=>{const w=word.toLowerCase().replace('.','');return w.length<3?0:Math.max(...monthWords.map(names=>names.findIndex(n=>n.startsWith(w)||w==='sept'&&n.startsWith('sep'))))+1};
const startsWith=(text,words)=>words.some(w=>text.toLowerCase().startsWith(w));
const endsWith=(text,words)=>words.includes(text.toLowerCase().split(/\s+/).at(-1));
// "read the draft 28 Jan" becomes a title and a date. A past day means next year.
function readDate(text){
 const whole=text.trim(),plain={title:whole,due:''};
 // "3 March: read the draft" has the date first.
 const first=whole.match(/^([^:]{2,24}):\s+(.+)$/u),lead=first&&dayIn('x '+first[1]);
 if(lead?.due&&lead.title==='x')return {...lead,title:first[2]};
 // The hour stays in the title, since a task has a day and no more.
 const hour=whole.match(new RegExp('^(.+?),?\\s+((?:(?:'+everyWord('clock').map(w=>w.replace('.','\\.')).join('|')+')\\s*)?\\d{1,2}[:.]\\d\\d(?:\\s*[ap]m)?|(?:'+everyWord('clock').map(w=>w.replace('.','\\.')).join('|')+')\\s*\\d{1,2}(?:\\s*[ap]m)?|\\d{1,2}\\s*[ap]m)$','iu'));
 if(hour){const day=dayIn(hour[1]);if(day.due&&!day.month)return {...day,title:day.title+' '+hour[2]}}
 return whole?dayIn(whole):plain;
}
// Monday of the week that a day lies in.
const mondayOf=d=>addDays(-(asDate(d).getDay()+6)%7,d);
const weekNumber=(year,week)=>addDays(7*(week-1),mondayOf(year+'-01-04'));
const longest=words=>[...words].sort((a,b)=>b.length-a.length).join('|');
// "In two weeks", "next Friday", "next week" and "week 6". A week ends on its Friday.
function countedDay(whole){
 const units=Object.values(languages).map(l=>l.units),all=units.flatMap(u=>Object.values(u).flat());
 const numbers=Object.values(languages).map(l=>l.numbers);
 let m=whole.match(new RegExp('^(.+?),?\\s+(?:'+longest(everyWord('ahead'))+')\\s+(\\d{1,2}|'+longest(numbers.flat())+')\\s+('+longest(all)+')$','iu'));
 if(m){
   const n=Number(m[2])||Math.max(...numbers.map(l=>l.indexOf(m[2].toLowerCase())))+1,unit=['day','week','month'].find(k=>units.some(u=>u[k].includes(m[3].toLowerCase())));
   if(unit!=='month')return {title:m[1],due:addDays(n*(unit==='week'?7:1))};
   const now=asDate(today()),end=new Date(now.getFullYear(),now.getMonth()+n+1,0,12);
   return {title:m[1],due:iso(new Date(now.getFullYear(),now.getMonth()+n,Math.min(now.getDate(),end.getDate()),12))};
 }
 if(m=whole.match(new RegExp('^(.+?),?\\s+(?:'+longest(everyWord('nextWeek'))+')$','iu')))return {title:m[1],due:addDays(11,mondayOf(today()))};
 if(m=whole.match(new RegExp('^(.+?),?\\s+(?:'+longest(everyWord('nextOne'))+')\\s+(\\p{L}+)$','iu'))){
   const day=Math.max(...weekDays.map(names=>names.indexOf(m[2].toLowerCase())));
   if(day>=0)return {title:m[1],due:addDays(7+(day+6)%7,mondayOf(today()))};
 }
 // "Read the draft v 2" is a version. The number of the week stays in the title.
 if((m=whole.match(new RegExp('^(.+?),?\\s+(?:'+longest(everyWord('weeks'))+')\\.?\\s*(\\d{1,2})$','iu')))&&m[2]>=1&&m[2]<=53&&!endsWith(m[1],everyWord('drafts'))){
   const year=Number(today().slice(0,4)),end=y=>addDays(4,weekNumber(y,Number(m[2])));
   return {title:whole,due:end(year)<today()?end(year+1):end(year)};
 }
 return null;
}
const bare=title=>{const words=title.split(/\s+/);while(words.length>1&&everyWord('trail').includes(words.at(-1).toLowerCase()))words.pop();return words.join(' ').replace(/,$/,'')};
function dayIn(text){
 const whole=text.trim(),counted=countedDay(whole);
 if(counted)return counted;
 const plain={title:whole,due:''},words=whole.split(/\s+/),last=words.at(-1).toLowerCase();
 const day=Math.max(...weekDays.map(names=>names.indexOf(last))),near=everyWord('today').includes(last)?0:everyWord('tomorrow').includes(last)?1:-1;
 if(words.length>1&&(day>=0||near>=0)){
   const rest=words.slice(0,-1);
   if(endsWith(rest.join(' '),everyWord('notOne')))return plain;
   if(day>=0&&rest.length>1&&endsWith(rest.join(' '),everyWord('on')))rest.pop();
   return {title:bare(rest.join(' ')),due:addDays(day<0?near:(day-asDate(today()).getDay()+6)%7+1)};
 }
 const word='(\\p{L}{3,}\\.?)',year='(?:,?\\s+(\\d{4}))?$';
 const find=pattern=>whole.match(new RegExp('^(.*?)[\\s,]*'+pattern,'iu'));
 let m,title,due='',d,month,y;
 if(m=find('(\\d{4}-\\d\\d-\\d\\d)$'))[,title,due]=m;
 else if(m=find('(?<!\\d)(\\d{1,2})/(\\d{1,2})'+year)){[,title,d,month,y]=m;if(endsWith(title,everyWord('places')))return plain}
 else if((m=find('(?:den |the )?(?<!\\d)(\\d{1,2})(?:st|nd|rd|th|\\.)?(?: of)?\\s+'+word+year))&&monthOf(m[3]))[,title,d,,y]=m,month=monthOf(m[3]);
 else if((m=whole.match(new RegExp('^(.*?)[\\s,]+'+word+'\\s+(\\d{1,2})(?:st|nd|rd|th)?'+year,'iu')))&&monthOf(m[2]))[,title,,d,y]=m,month=monthOf(m[2]);
 else{
   // Only the month: "first draft in February". Without the small word it has to be written out, since Jan is a name and may is a verb.
   m=whole.match(/^(.*?)[\s,]+(\p{L}{3,}\.?)(?:\s+(\d{4}))?$/iu);
   if(!m||!monthOf(m[2]))return plain;
   [,title,,y]=m;month=monthOf(m[2]);
   const part=title.match(new RegExp('^(.*?)[\\s,]*(?<!\\p{L})(?:'+longest(everyWord('partOf'))+')$','iu'));
   if(part)title=part[1];
   else if(endsWith(title,everyWord('during')))title=title.replace(/[\s,]*\S+$/,'');
   else if(!monthWords.some(names=>names.includes(m[2].toLowerCase()))||['may','Mars'].includes(m[2])||endsWith(title,everyWord('notOne')))return plain;
   if(!title.trim())return plain;
   const last=y=>iso(new Date(y,month,0,12)),now=Number(today().slice(0,4));
   due=last(Number(y)||now);
   if(!y&&due<today())due=last(now+1);
   return {title:title.trim(),due,month:true};
 }
 if(!title)return plain;
 if(!due){
   const make=y=>`${y}-${String(month).padStart(2,'0')}-${d.padStart(2,'0')}`;
   due=make(y||today().slice(0,4));
   if(!y&&due<today())due=make(Number(today().slice(0,4))+1);
 }
 const date=asDate(due);
 if(isNaN(date)||iso(date)!==due)return plain;
 // "1-3 March" ends on the last day, and only the whole text says when it begins.
 return {title:/\d\s*[-–]$/.test(title)?whole:bare(title.trim()),due};
}

/* What a record is and where it belongs. Each task and application has one home. */
const find=id=>db.find(r=>r.id===id);
const active=r=>!r.removed;
const of=k=>db.filter(r=>r.kind===k&&active(r));
const opp=r=>['school','grant','conference'].includes(r.kind);
const done=r=>active(r)&&r.status==='done',halfway=r=>r.status==='half-done';
const labels={undecided:tr('Undecided'),interested:tr('Interested'),'to-apply':tr('Will apply'),'to-attend':tr('Will attend'),applied:tr('Applied'),accepted:tr('Accepted'),granted:tr('Granted'),rejected:tr('Rejected'),declined:tr('No')};
const label=r=>labels[r.status]||r.status||labels.undecided;
const chosen=r=>opp(r)&&active(r)&&['to-apply','to-attend','applied','accepted','granted'].includes(r.status);
const closed=r=>!active(r)||['rejected','declined'].includes(r.status);
const undecided=r=>opp(r)&&!chosen(r)&&!closed(r);
const lastDay=r=>r.due||r.end||r.start||'';
const passed=r=>!!lastDay(r)&&lastDay(r)<today();
const over=r=>!!(r.end||r.start)&&(r.end||r.start)<today();
// The last day went by and nothing says that the application was sent, or the revision is late.
const missed=r=>['to-apply','revision'].includes(r.status)&&!!r.due&&r.due<today();
// The day of the answer went by and nothing says what it was.
const unanswered=r=>r.status==='applied'&&!!r.decision&&r.decision<today();
// Only what was taken part in is finished. The rest waits for an answer.
const finished=r=>over(r)&&['to-attend','accepted','granted'].includes(r.status);
// Active is one and the same thing under Applications and in Plan: what is applied for or being thought about, until it is over.
const going=r=>chosen(r)&&!finished(r)||undecided(r)&&r.status==='interested'&&!passed(r);
const unsure=r=>opp(r)&&!!r.certainty&&r.certainty!=='confirmed';
// Unclear terms say nothing about the date, so only other doubts make it approximate.
const roughDate=r=>unsure(r)&&!!r.due&&r.certainty!=='check-terms';
const position=r=>r.position??db.indexOf(r)*1024;
const manual=rows=>[...rows].sort((a,b)=>position(a)-position(b));
const byDate=rows=>[...rows].sort((a,b)=>(a.due||a.start||'z').localeCompare(b.due||b.start||'z'));
const live=id=>{const a=find(id);return a?.kind==='article'&&active(a)?id:''};
function home(r){
 // An application belongs to an article only when the person has chosen it under Applying with. Nothing is guessed.
 if(opp(r))return live(r.paper)||'common';
 if(r.paper&&(r.paper==='common'||live(r.paper)))return r.paper;
 const near=(r.articles||[]).filter(live);
 if(near.length===1)return near[0];
 const parent=r.kind==='task'&&!near.length&&(r.related||[]).map(find).find(a=>a&&opp(a));
 return parent?home(parent):'common';
}
const tasksOf=id=>manual(db.filter(r=>r.kind==='task'&&home(r)===id));
const waitsOf=id=>openTasks(tasksOf(id)).filter(r=>r.waiting);
// A task can wait for the answer to an application, or for an article or another task to be ready. Until then it is kept out of Plan.
function outcomeOf(a){
 if(!active(a))return 'off';
 if(opp(a))return ['accepted','granted','to-attend'].includes(a.status)?'yes':a.status==='rejected'?'no':a.status==='declined'?'off':'';
 return (a.kind==='article'?['accepted','published'].includes(a.stage):done(a))?'yes':'';
}
const sleeping=t=>!!find(t.after)&&outcomeOf(find(t.after))!==(t.outcome||'yes');
function afterText(t,here=''){
 const a=find(t.after),name=opp(a)?eventName(a):a.title,no=t.outcome==='no';
 if(sleeping(t)&&outcomeOf(a))return tr('No longer needed: {0}',name);
 if(!opp(a))return a.kind==='article'?tr('When {0} is accepted',paperName(a.id)):tr('When this is done: {0}',name);
 return a.id===here?tr(no?'If it is a no':'If it is a yes'):tr(no?'If it is a no: {0}':'If it is a yes: {0}',name);
}
const unready=rows=>rows.filter(r=>active(r)&&!done(r));
const openTasks=rows=>unready(rows).filter(r=>!sleeping(r)),laterTasks=rows=>unready(rows).filter(sleeping);
const appsOf=id=>byDate(db.filter(r=>chosen(r)&&home(r)===id));
const paperName=id=>id==='common'?common.title:(find(id)?.title||'').split(/:| \/ /)[0];
// The first paragraph introduces the article in tables, the whole text is in its window.
function intro(r){
 const first=(r.description||'').trim().split(/\n\s*\n/)[0];
 return first.length>420?first.slice(0,400).replace(/\s+\S*$/,'')+' …':first;
}
const journalStates={considered:tr('Considered'),submitted:tr('Submitted'),revision:tr('Revision'),accepted:tr('Accepted (article)'),published:tr('Published'),rejected:tr('Rejected')};
const journalDates={submitted:tr('submitted'),revision:tr('due by')};
// Each journal with its state after it, in the same words as in the window. Dates stay on this computer: the shared page asks for the names only.
const journalText=(r,dates=true)=>['published','accepted','revision','submitted','considered'].flatMap(s=>(r.journals||[]).filter(j=>j.status===s).map(j=>`${j.name} (${journalStates[s]}${dates&&j.date&&journalDates[s]?', '+(s==='revision'?journalDates[s]+' ':'')+pretty(j.date):''})`));
// A revision has a last day like an application and is drawn the same way.
const revisions=a=>(a?.journals||[]).filter(j=>j.status==='revision'&&j.date).map(j=>({id:a.id,kind:'journal',title:tr('Revision: {0}',j.name.replaceAll(',','')),status:'revision',due:j.date,signs:a.signs}));
// The article follows its journals: sent in, published, or back on the desk.
function stageAfter(a,list,status){
 const has=s=>list.some(j=>s.includes(j.status)),now=a.stage||'in-progress';
 const next=['accepted','published'].includes(status)?status:['submitted','revision'].includes(status)?'with-journal':['with-journal','accepted'].includes(now)&&!has(['submitted','revision','accepted'])?'in-progress':now;
 return next===now?{}:{stage:next};
}
const eventName=r=>r.title.split(',')[0];
// Rounds of the same call share one row, the next one to close.
function rounds(rows){
 const next=new Map();
 for(const r of byDate(rows))if(r.series&&!passed(r)&&!next.has(r.series))next.set(r.series,r);
 return rows.filter(r=>!r.series||next.get(r.series)===r);
}
const laterRounds=r=>r.series?byDate(db.filter(a=>a!==r&&a.series===r.series&&active(a)&&(a.due||'')>(r.due||''))):[];
const grantsFor=r=>r.kind==='grant'?[]:db.filter(a=>a.kind==='grant'&&!closed(a)&&a.related?.includes(r.id));
const clashes=r=>r.start&&chosen(r)?db.filter(a=>a!==r&&chosen(a)&&a.start&&a.start<=(r.end||r.start)&&r.start<=(a.end||a.start)):[];
const linked=(r,a)=>r.articles?.includes(a.id)||r.related?.includes(a.id)||a.related?.includes(r.id);
const docsOf=id=>of('resource').filter(r=>id==='common'
 ?!db.some(a=>a!==r&&active(a)&&(linked(r,a)||a.manuscript===r.id))
 :linked(r,find(id))&&find(id).manuscript!==r.id);

/* Markup helpers */
function act(text,action,value='',cls='btn',title=''){
 return `<button type="button" class="${cls}" data-act="${action}" data-value="${esc(value)}" ${title?`title="${esc(title)}" aria-label="${esc(title)}"`:''}>${text}</button>`;
}
const pin=r=>act(icon('pin',13),'pin',r.id,'mini pin '+(r.pinned?'on':'quiet'),tr(r.pinned?'Hide {0} in Plan':'Show {0} in Plan',r.title));
const opt=(v,l,current)=>`<option value="${esc(v)}" ${current===v?'selected':''}>${esc(l)}</option>`;
const choose=(r,key,title,items,current,cls='')=>`<select class="${cls}" data-set="${key}" data-id="${esc(r.id)}" aria-label="${esc(title)}">${items.map(([v,l])=>opt(v,l,current)).join('')}</select>`;
const empty=s=>`<p class="empty">${esc(s)}</p>`;
const homes=()=>[...manual(of('article')).map(a=>[a.id,paperName(a.id)]),['common',common.title]];
// The article that is applied with. The first choice empties it.
const applyingWith=r=>choose(r,'paper',tr('Applying with'),[['',tr('No article')],...homes().slice(0,-1)],live(r.paper),'quietselect'+(live(r.paper)?'':' none'));
function field(r,key,placeholder,cls=''){
 return `<textarea class="inline ${cls}" rows="1" data-id="${esc(r.id)}" data-field="${key}" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}">${esc(r[key])}</textarea>`;
}
const dateField=(r,key,title)=>`<input type="date" class="inline" min="2000-01-01" max="2099-12-31" data-id="${esc(r.id)}" data-field="${key}" value="${esc(r[key])}" aria-label="${esc(title)}">`;

/* Messages, with undo where something disappears.
   A message belongs to the topmost window, or it could not be pressed. As a popover it is still not cut off at the edge of it. */
let undo=null;
function placeToast(){const el=$('#toast');(topmost()||document.body).append(el);el.showPopover?.()}
function hush(){const el=$('#toast');el.classList.remove('visible');el.hidePopover?.()}
function toast(msg,back=null,name=tr('Undo')){
 const el=$('#toast');undo=back;
 el.innerHTML=esc(msg)+(back?act(name,'undo','','link'):'');el.classList.add('visible');placeToast();
 clearTimeout(timer);timer=setTimeout(()=>{hush();undo=null},back?9000:4500);
}
function report(e){
 const msg=e.message||String(e),box=topmost();
 if(box===sheet)return toast(msg);
 if(!box)return toast(msg);
 let p=box.querySelector('.error');if(!p){p=document.createElement('p');p.className='error';(box.querySelector('.content')||box).append(p)}
 p.textContent=msg;p.setAttribute('role','alert');
}

/* Reading and saving */
async function request(route,body){
 if(example)return pretend(route,body);
 const res=await fetch('/api/'+route,body?{method:'POST',headers:{'Content-Type':'application/json','X-PhD':'1'},body:JSON.stringify(body)}:{cache:'no-store'});
 const data=await res.json();
 if(!res.ok)throw Object.assign(Error(tr(data.error||'Something went wrong.',...(data.values||[]))),{status:res.status});
 return data;
}
async function reload(){const state=await request('state');db=state.records;folder=state.folder;path=state.path??path;system=state.system??system;await readNews(state.agent);tellCalendar()}
const twice=tr('The same text was changed elsewhere. Your version is saved if you go on.');
async function save(r,redraw=true){
 let saved;
 const known=r.id&&find(r.id);
 try{saved=await request('save',{record:r})}
 catch(error){
   if(error.status!==409||!known||known.version!==r.version)throw error;
   // Another tab or the CLI saved first. Retry unless the same field changed there.
   const same=(a,b)=>JSON.stringify(a||'')===JSON.stringify(b||'');
   const delta=Object.fromEntries(Object.entries(r).filter(([k,v])=>!same(v,known[k])));
   delete delta.version;
   await reload();
   const fresh=find(r.id);
   if(!fresh)throw error;
   if(Object.keys(delta).some(k=>!same(known[k],fresh[k])))throw Object.assign(Error(twice),{status:409});
   saved=await request('save',{record:{...delta,id:r.id,version:fresh.version}});
 }
 const n=db.findIndex(z=>z.id===saved.id);
 if(n<0)db.push(saved);else db[n]=saved;
 tellCalendar();
 if(redraw)refresh();
 return saved;
}
const change=(id,fields)=>save({id,version:find(id).version,...fields});
// Save and offer the way back to exactly what the fields were.
async function changeWithUndo(id,fields,msg){
 const before=find(id),asleep=laterTasks(db).filter(t=>t.id!==id).map(t=>t.id),back=Object.fromEntries(Object.keys(fields).map(k=>[k,before[k]??(['hidden','pinned','removed','waiting','month','deadline','onpage'].includes(k)?false:k==='signs'?{}:k==='journals'?[]:k==='proposed'?{}:'')]));
 if(!await change(id,fields))return;
 // What was waiting for this is told of, since it turns up in Plan by itself.
 const woke=openTasks(asleep.map(find));
 toast(msg+(woke.length?'. '+tr('Time for: {0}',woke.map(t=>t.title).join(', ')):''),()=>change(id,back));
}

/* Text and dates are edited where they are read, and saved while typing. */
const fit=el=>{if(el.tagName==='TEXTAREA'){el.style.height='auto';el.style.height=el.scrollHeight+'px'}};
// defaultValue is the text as it was drawn or last saved, so only what was typed here counts as unsaved.
const unsaved=()=>[...document.querySelectorAll('.inline')].filter(el=>find(el.dataset.id)&&el.value!==el.defaultValue);
let writing=Promise.resolve(),stale=false,pressing=false;
const typing=new WeakMap();
const editing=()=>document.activeElement?.matches?.('textarea,input:not([type=checkbox]),select');
// Redraw when nobody is typing and no button is held down.
function settle(){if(editing()||pressing||unsaved().length)stale=true;else render()}
// After a change the new state shows at once, but never under a button that is held down.
let waiting=false;
function refresh(){if(pressing)waiting=true;else render()}
function store(el){
 clearTimeout(typing.get(el));
 writing=writing.then(async()=>{
   const {id,field:key}=el.dataset,r=find(id),value=el.value;
   if(!r||value===el.defaultValue)return;
   // A half-typed date or an emptied title goes back to what it was.
   if(!el.validity.valid||key==='title'&&!value.trim()){if(document.activeElement!==el){el.value=el.defaultValue;fit(el)}return}
   const now=r[key]||'';
   if(now!==el.defaultValue&&now!==value){el.defaultValue=now;throw Error(twice)}
   const clean=key==='url'&&value&&!/^[a-z][a-z0-9+.-]*:/i.test(value)?'https://'+value.trim():value;
   await save({id,version:r.version,[key]:clean,...(key==='due'&&r.month?{month:false}:{})},false);
   el.defaultValue=clean;
   if(clean!==value&&el.value===value)el.value=clean;
   el.classList.remove('failed');
 }).catch(error=>{
   if(error.status===409)el.defaultValue=find(el.dataset.id)?.[el.dataset.field]||'';
   el.classList.add('failed');report(error)});
 return writing;
}
async function flush(){for(const el of unsaved())store(el);await writing;await adding;return !unsaved().length}
document.addEventListener('input',e=>{
 const el=e.target;
 if(!el.matches?.('.inline'))return;
 fit(el);clearTimeout(typing.get(el));typing.set(el,setTimeout(()=>store(el),600));
});
document.addEventListener('focusout',e=>{
 if(e.target.matches?.('.inline'))store(e.target).then(()=>setTimeout(settle));
});
document.addEventListener('keydown',e=>{
 const el=e.target;
 if(!el.matches?.('.inline')||e.isComposing)return;
 const line=el.type==='date'||el.classList.contains('one');
 if(e.key==='Escape'||(e.key==='Enter'&&(line||e.metaKey||e.ctrlKey))){e.preventDefault();e.stopPropagation();el.blur()}
});
document.addEventListener('pointerdown',e=>{pressing=e.button===0&&!e.ctrlKey},true);
for(const name of ['pointerup','pointercancel'])document.addEventListener(name,()=>setTimeout(()=>{
 pressing=false;
 // A field that was just pressed keeps its place through a redraw, an open list or calendar does not.
 if(waiting&&!unsaved().length&&(!editing()||document.activeElement.matches('textarea,[autocomplete=off]')))render();
 else if(waiting||stale)settle();
}),true);

/* Order by hand: drag the handle, or use the arrow keys on it. */
const grip=r=>act(icon('grip',15),'grip',r.id,'grip',tr('Move {0} · drag or use the arrow keys',r.title));
let sorting=false;
async function moveItem(id,target,after,keys=false){
 if(sorting||!target||id===target)return;
 const item=find(id),items=manual(db.filter(r=>r.kind===item.kind&&r.id!==id));
 const dest=items.findIndex(r=>r.id===target);
 if(dest<0)return;
 const index=dest+Number(after),left=items[index-1],right=items[index];
 const value=!left?position(right)-1024:!right?position(left)+1024:(position(left)+position(right))/2;
 if(value===position(item))return;
 sorting=true;
 try{
   if((left&&value<=position(left))||(right&&value>=position(right)))throw Error(tr('The rows are too close. Move the one next to it first.'));
   await change(id,{position:value});
   if(keys)[...(topmost()||document).querySelectorAll('.grip')].find(g=>g.dataset.value===id)?.focus({preventScroll:true});
 }catch(error){report(error)}finally{sorting=false}
}
function reorderWithKey(e){
 const handle=e.target.closest?.('.grip');
 if(!handle||!['ArrowUp','ArrowDown'].includes(e.key))return;
 e.preventDefault();
 const line=handle.closest('.sortable'),down=e.key==='ArrowDown';
 const target=down?line.nextElementSibling:line.previousElementSibling;
 if(target?.dataset.order)moveItem(line.dataset.order,target.dataset.order,down,true);
}
document.addEventListener('keydown',reorderWithKey);
document.addEventListener('pointerdown',e=>{
 const handle=e.target.closest('.grip');
 if(!handle||e.button!==0||sorting)return;
 e.preventDefault();
 const id=e.pointerId,source=handle.closest('.sortable'),area=source.parentElement;
 const lines=[...area.querySelectorAll(':scope > .sortable')];
 if(lines.length<2)return;
 handle.setPointerCapture(id);
 document.activeElement?.blur?.();
 // The row follows the pointer and the others make room, so that it is seen where it will land. Places are counted from the top of the list, since the page may scroll.
 const top0=area.getBoundingClientRect().top,from=lines.indexOf(source),page=document.documentElement.classList;
 const spots=lines.map(line=>{const b=line.getBoundingClientRect();return {top:b.top-top0,bottom:b.bottom-top0,height:b.height}});
 const place=(line,by)=>line.style.transform=by?`translateY(${by}px)`:'',clear=()=>{area.classList.remove('sorting');lines.forEach(line=>place(line,0))};
 const tall=(a,b)=>spots.slice(a,b).reduce((sum,x)=>sum+x.height,0);
 let to=from,dragging=false,frame=0,lastY=e.clientY;
 function update(){
   const box=topmost(),edges=box?.getBoundingClientRect(),scroller=box||document.scrollingElement;
   const top=box?edges.top+58:$('#topbar').getBoundingClientRect().bottom,bottom=box?edges.bottom:innerHeight;
   const speed=lastY<top+30?-8:lastY>bottom-35?8:0;
   if(speed)scroller.scrollTop+=speed;
   const own=spots[from],wanted=lastY-area.getBoundingClientRect().top-(e.clientY-top0),by=Math.max(spots[0].top-own.top,Math.min(spots.at(-1).bottom-own.bottom,wanted));
   // It has passed another row when its edge is beyond the middle of it, however tall the two are.
   const middle=x=>(x.top+x.bottom)/2;
   to=by>0?from+spots.filter((x,i)=>i>from&&own.bottom+by>middle(x)).length:from-spots.filter((x,i)=>i<from&&own.top+by<middle(x)).length;
   lines.forEach((line,i)=>place(line,i>from&&i<=to?-own.height:i<from&&i>=to?own.height:0));
   place(source,by);
   frame=speed?requestAnimationFrame(update):0;
 }
 function motion(ev){
   if(ev.pointerId!==id||(!dragging&&Math.abs(ev.clientY-e.clientY)<4))return;
   if(!dragging){area.classList.add('sorting');source.classList.add('moving');page.add('dragging')}
   dragging=true;lastY=ev.clientY;
   cancelAnimationFrame(frame);update();
 }
 function finish(ev){
   if(ev.pointerId!==id)return;
   cancelAnimationFrame(frame);
   handle.removeEventListener('pointermove',motion);
   for(const event of ['pointerup','pointercancel','lostpointercapture'])handle.removeEventListener(event,finish);
   source.classList.remove('moving');page.remove('dragging');
   if(ev.type!=='pointerup'||!dragging||to===from)return clear();
   // It stays where it was dropped until the new order is drawn.
   place(source,to>from?tall(from+1,to+1):-tall(to,from));
   moveItem(source.dataset.order,lines[to].dataset.order,to>from).finally(clear);
 }
 handle.addEventListener('pointermove',motion);
 for(const event of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(event,finish);
});
