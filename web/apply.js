'use strict';
/* Applications: one line each, decide with one click. */
let filter={kind:''};
const kinds=[['',tr('All')],['conference',tr('Conferences')],['school',tr('Summer schools')],['grant',tr('Funding')]];
const answers=['to-apply','interested','declined'].map(s=>[s,labels[s]]);
function statusChoice(r){
 const list=['to-apply',...(r.kind==='grant'?[]:['to-attend']),'applied',r.kind==='grant'?'granted':'accepted','rejected','interested','declined','undecided'];
 return choose(r,'status',tr('Decision on {0}',r.title),[...new Set([...list,r.status])].map(s=>[s,labels[s]||s]),r.status,'decision');
}
// The window has room for one more: what was sent before it came into the plan.
const quick=(r,more=[])=>`<span class="answers">${[...answers.slice(0,1),...more.map(s=>[s,labels[s]]),...answers.slice(1)].map(([s,l])=>`<button type="button" data-act="answer" data-value="${esc([r.id,s].join('|'))}" aria-pressed="${r.status===s}">${l}</button>`).join('')}</span>`;
function season(){
 const from=today(),to=addDays(284);
 return {from,to,x:scale(from,to)};
}
function applyWidth(){
 const all=Math.min(1280,($('#main')?.clientWidth||1130)-51);
 return innerWidth<=760?all:(all-278)*2/4.45;
}
// What speaks for a call is the line that begins with Why in its terms, or else what it is about.
function whyOf(r){
 const line=(r.notes||'').split('\n').find(l=>startsWith(l.trim(),everyWord('why')));
 return line?line.replace(/^[^:]*:\s*/,''):(r.description||'').split('\n')[0];
}
function applyLine(r,{from,to},away,sub=''){
 const mine=chosen(r);
 const later=laterRounds(r).length,near=undecided(r)&&r.due>=today()&&r.due<=addDays(14);
 const open=undecided(r)&&!going(r),where=mine||going(r)?applyingWith(r):open?'':'<span></span>';
 return `<div class="a ${sub}" data-row="${esc(r.id)}"><time class="${mine&&r.status==='to-apply'?late(r.due):near?'soon':''}" ${roughDate(r)?`title="${esc(tr('Approximate date. The call for this year has not been checked.'))}"`:''}>${roughDate(r)?tr('c.')+' ':''}${pretty(r.due)||'–'}</time>
 <span class="name ${open?'wide':''}">${act(esc(r.title),'panel',r.id,'text',r.notes?r.title+'. '+r.notes:'')}${later?`<small>${tr('+{0} later',later)}</small>`:''}${open&&whyOf(r)?`<span class="why">${esc(whyOf(r))}</span>`:''}</span>${where}
 ${datedTrack(r,applyWidth(),mine?'':'faint',[from,to],mine?'':away,false)}
 ${mine||closed(r)||r.status==='interested'&&!passed(r)?statusChoice(r):quick(r)}</div>`;
}
function applyPage(){
 const fits=r=>!filter.kind||r.kind===filter.kind;
 const all=db.filter(r=>opp(r)&&active(r)&&fits(r)),sc=season();
 const away=db.filter(r=>chosen(r)&&r.start&&!over(r)&&r.start<sc.to).map(r=>`<i class="away" style="left:${Math.max(0,sc.x(r.start))}%;width:${Math.min(100,sc.x(r.end||r.start))-Math.max(0,sc.x(r.start))}%" title="${esc(r.title+' '+span(r))}"></i>`).join('');
 const mine=byDate(all.filter(going)),open=rounds(all.filter(r=>undecided(r)&&!passed(r))).filter(r=>!going(r));
 // A grant for one conference is listed under it, as long as the conference is on the page.
 // A grant that has been chosen does not wait among the rest because its conference does.
 const parents=[...mine,...open],fitsUnder=(g,p)=>!going(g)||going(p),under=r=>r.kind==='grant'&&parents.some(p=>r.related?.includes(p.id)&&fitsUnder(r,p));
 const block=r=>applyLine(r,sc,away)+grantsFor(r).filter(g=>fits(g)&&fitsUnder(g,r)&&!(undecided(g)&&passed(g))).map(g=>applyLine(g,sc,away,going(r)&&!going(g)&&undecided(g)?'sub unanswered':'sub')).join('');
 const top=rows=>rows.filter(r=>!under(r)).map(block).join('');
 const dated=byDate(open.filter(r=>r.due)),loose=byDate(open.filter(r=>!r.due));
 const fold=(key,name,rows)=>rows.length?`<details class="fold" data-fold="${key}"><summary>${tr(name,rows.length)}</summary>${rows.map(r=>applyLine(r,sc,'')).join('')}</details>`:'';
 const free=rows=>rows.filter(r=>!under(r));
 // Nothing is left only when nothing waits: not without a deadline, and not a grant under its conference.
 const none=open.length?'':empty(db.some(r=>opp(r)&&active(r))?tr('Nothing left to decide.'):tr('This is the list of conferences, summer schools and grants you can apply for. Add one above or get help from an LLM.'));
 const first=top(dated),rest=free(loose),waiting=first?first+(rest.length?`<details class="fold" data-fold="loose"><summary>${tr('{0} without a deadline',rest.length)}</summary>${top(loose)}</details>`:''):top(loose)||none;
 const decide=waiting?`<h3 class="g">${tr('To decide')}</h3>${waiting}`:'';
 return `<form id="quickadd"><input id="quickadd-title" name="title" placeholder="${esc(tr('Paste a link or write a name'))}" aria-label="${esc(tr('Link or name'))}" autocomplete="off">
 <select name="kind" aria-label="${esc(tr('Type'))}">${opt('conference',types.conference,'')+opt('school',types.school,'')+opt('grant',types.grant,'')}</select><label>${tr('Deadline')} <input type="date" name="due"></label><button class="btn solid">${tr('Add')}</button></form>
 <div class="bar"><span class="seg">${kinds.map(([v,l])=>`<button type="button" data-act="kind" data-value="${v}" aria-pressed="${filter.kind===v}">${l}</button>`).join('')}</span>
 <span class="grow"></span><p class="key"><span><i class="open"></i>${tr('Open for applications')}</span><span><i class="due"></i>${tr('Deadline')}</span><span><i class="ans"></i>${tr('Answer')}</span><span><i class="ev"></i>${tr('Takes place')}</span>${away?`<span><i class="away"></i>${tr('Already busy')}</span>`:''}</p></div>
 <section class="apps"><div class="a head"><span>${tr('Deadline')}</span><span></span><span></span><div class="t">${monthNames(sc.x,sc.from,sc.to,applyWidth())}</div><span></span></div>
 ${mine.length?`<h3 class="g">${tr('Active')}</h3>${top(mine)}`:''}${decide}
 ${fold('no','{0} declined or rejected',byDate(all.filter(r=>['declined','rejected'].includes(r.status))))}
 ${fold('finished','{0} finished',byDate(all.filter(finished)))}${fold('passed','{0} passed without a decision',byDate(all.filter(r=>undecided(r)&&passed(r))))}</section>`;
}
// A grant can pay for a conference or a summer school. The link is kept with the grant and can be made from both windows.
const tripsOf=g=>(g.related||[]).map(find).filter(a=>a&&opp(a)&&a.kind!=='grant'&&active(a));
function tripBlock(r){
 const grant=r.kind==='grant',tied=grant?tripsOf(r):grantsFor(r);
 const free=byDate(db.filter(a=>opp(a)&&active(a)&&!closed(a)&&!passed(a)&&(a.kind==='grant')!==grant&&!tied.includes(a)));
 if(!tied.length&&!free.length)return '';
 const row=a=>`<div class="line">${act(esc(a.title),'panel',a.id,'text grow')}${act(icon('close',12),'untrip',grant?r.id+'|'+a.id:a.id+'|'+r.id,'mini',tr('Unlink {0}',a.title))}</div>`,ask=tr(grant?'Choose a conference or summer school …':'Choose a grant …');
 return `<section><h3>${tr(grant?'Can pay for':'Funding for the trip')}</h3>${tied.map(row).join('')}${free.length?`<select class="quietselect" data-trip="${esc(r.id)}" aria-label="${esc(ask)}">${opt('',ask,'')}${free.map(a=>opt(a.id,a.title)).join('')}</select>`:''}</section>`;
}
// With both on one line of time it shows whether the money is settled before the trip.
function togetherBlock(r){
 return (r.kind==='grant'?tripsOf(r):[r]).map(trip=>{
   const grants=r.kind==='grant'?[r]:grantsFor(r);
   if(!grants.length)return '';
   const days=[trip,...grants].flatMap(a=>[['due','deadline'],['decision','answer'],['start','starts']].filter(([k])=>a[k]&&(k!=='start'||a===trip)).map(([k,what])=>[a[k],eventName(a)+', '+tr(what),k==='due'&&roughDate(a)]))
     .concat(openTasks(db.filter(t=>t.kind==='task'&&t.due&&t.related?.includes(trip.id))).map(t=>[t.due,t.title,false,t])).sort((a,b)=>a[0].localeCompare(b[0]));
   if(days.length<2)return '';
   const notes=grants.flatMap(g=>[g.due&&trip.decision&&g.due<trip.decision&&tr('{0} closes before you know if you are accepted.',eventName(g)),
     g.decision&&trip.start&&g.decision>=trip.start&&tr('The answer about {0} comes after the trip has begun.',eventName(g))].filter(Boolean));
   return `<section><h3>${tr('Dates together')}${r.kind==='grant'?` · ${esc(eventName(trip))}`:''}</h3><ol class="together">${days.map(([d,text,rough,t])=>`<li class="${d<today()?'soft':''}"><time>${rough?tr('c.')+' ':''}${t?dueText(t):pretty(d)}</time>${esc(text)}</li>`).join('')}</ol>${notes.map(n=>`<p class="late">${esc(n)}</p>`).join('')}</section>`;
 }).join('');
}
function appPanel(r){
 const later=laterRounds(r),hits=clashes(r),names={opens:tr('Opens'),due:tr('Deadline'),decision:tr('Answer'),start:tr('Starts'),end:tr('Ends')};
 const block=(name,body)=>`<section><h3>${name}</h3>${body}</section>`,own=manual(db.filter(t=>t.kind==='task'&&t.related?.includes(r.id)));
 return [field(r,'title',tr('Name'),'one headline'),`${asksBlock(r,own)}<div class="two state"><div class="bar"><small>${types[r.kind]}${r.country?' · '+esc(r.country):''}</small>${undecided(r)?quick(r,['applied']):statusChoice(r)}${chosen(r)||going(r)?`<label>${tr('Applying with')} ${applyingWith(r)}</label>`:''}</div><div class="bar">${chosen(r)||r.status==='interested'?`<label><input type="checkbox" data-visible="${esc(r.id)}" ${r.hidden?'':'checked'}>${tr('Show in Plan')}</label>`:''}${signTicks(r)}</div></div>
 ${hits.length?`<p class="late">${tr('Overlaps with {0}',esc(hits.map(a=>a.title).join(', ')))}</p>`:''}
 <div class="dates">${Object.entries(names).map(([k,l])=>`<label>${l}${dateField(r,k,l)}</label>`).join('')}</div>
 ${unsure(r)?`<p class="soft">${r.certainty==='awaited'?tr('Not announced yet.'):r.certainty==='check-terms'?tr('The terms need checking.'):tr('Uncertain: {0}',esc(r.certainty))}</p>`:''}
 <div class="two"><div>${block(tr('About'),field(r,'description',tr('What it is about, in a sentence or two')))}
 ${block(tr('Terms'),field(r,'notes',tr('Requirements, costs and things to check')))}
 ${togetherBlock(r)}${tasksBlock(own,r.id)}</div>
 <div>${block(tr('Link'),`<div class="line">${field(r,'url','https://','one')}${/^https?:\/\//i.test(r.url)?`<a class="link" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${tr('Open')}</a>`:''}</div>`)}
 ${tripBlock(r)}${later.length?block(tr('Later rounds'),later.map(appLine).join('')):''}
 ${docsBlock(r.id)}</div></div>
 <div class="ending">${goneTasks(own)}${act(tr('Remove from the list'),'remove',r.id,'link danger')}</div>`];
}
