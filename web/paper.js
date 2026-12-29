'use strict';
/* The window with everything about an article, and the one for what belongs to no article. */
const opened=new Set();
const place=r=>r.root?[roots[r.root],r.path].filter(Boolean).join(' / '):r.url||'';
// What a task is, as a sign that is pressed. It is the same sign that the plan is drawn with.
const flag=(r,key,name,sign=key)=>`<button type="button" class="mini flag" data-act="flag" data-value="${esc(r.id+'|'+key)}" aria-pressed="${!!r[key]}" title="${esc(name)}" aria-label="${esc(name)}">${icon(sign,16)}</button>`;
// In Plan the row lies under its article already, so where it belongs is changed in the window only.
function taskLine(r,time=''){
 const more=opened.has(r.id);
 return `<div class="sortable task ${time?'s':''}" data-order="${esc(r.id)}"><div class="line">${grip(r)}${check(r)}${field(r,'title',tr('Task'),'one')}
 ${r.notes&&!more?act(icon('notes',13),'more',r.id,'mini',tr('Show the note')):''}
 ${r.due?act((r.deadline?'<i class="due"></i>':'')+dueText(r),'date',r.id,'when '+late(r.due),tr('Change the date')):act(tr('date'),'date',r.id,'when quiet',tr('Add a date'))}
 ${act(icon('next',13),'more',r.id,'mini arrow'+(more?' on':''),tr(more?'Close the details':'Details'))}</div>
 ${more?`<div class="more">${field(r,'notes',tr('A note on the task'))}<div class="bar">${time?'':`<label>${tr('Belongs to')} ${choose(r,'paper',tr('Belongs to'),homes(),home(r))}</label>`}${flag(r,'deadline',tr('Deadline'))}${flag(r,'waiting',tr('Waiting for someone else'),'wait')}${sleeping(r)?act(tr('Show now'),'wake',r.id,'link'):''}<span class="grow"></span>${act(icon('trash',14),'remove',r.id,'mini',tr('Remove the task'))}</div></div>`:''}${time}</div>`;
}
const newTask=(parent,hint=tr('E.g. “read the draft 28 Jan”'),after='')=>`<form class="newtask line" data-parent="${esc(parent)}" ${after?`data-after="${after}"`:''}>${icon('plus',13)}<input id="newtask-${esc(parent)}${after&&'-'+after}" name="title" placeholder="${esc(hint)}" aria-label="${esc(tr('New task'))}" autocomplete="off"><span class="new">${act(tr('date'),'newdate',parent,'when',tr('Add a date'))}${act(icon('deadline',14),'newdeadline',parent,'mini',tr('Save as a deadline'))}${act(icon('notes',13),'newnote',parent,'mini',tr('Add a note'))}${act(icon('check',14),'newdone',parent+(after&&'-'+after),'mini',tr('Save the task'))}</span></form>`;
const ideaLine=r=>`<div class="line pale"><span class="grow">${esc(r.title)}${find(r.after)?`<small>${esc(afterText(r))}</small>`:''}${r.notes?`<small>${esc(r.notes)}</small>`:''}</span><small class="mark">${tr('suggestion')}</small><time>${dueText(r)}</time><span class="answer">${act(tr('Keep'),'keep',r.id,'link')}${act(tr('Drop'),'remove',r.id,'link')}</span></div>`;
const back=(key,name,list,action,text)=>list.length?`<details class="fold" data-fold="${key}"><summary>${name} (${list.length})</summary>${list.map(r=>`<div class="line"><span class="grow">${esc(r.title)}</span>${act(text,action,r.id,'link')}</div>`).join('')}</details>`:'';
// Removed tasks lie last in the window, out of the way.
const goneTasks=rows=>back('gone',tr('Removed tasks'),rows.filter(r=>!active(r)),'restore',tr('Restore'));
function tasksBlock(rows,parent){
 const open=openTasks(rows),later=laterTasks(rows),call=find(parent),ideas=rows.filter(proposal),ready=rows.filter(done);
 return `<section><h3>${tr('Tasks')}</h3><div>${open.map(r=>taskLine(r)).join('')}</div>
 ${newTask(parent)}
 ${later.length?`<h4>${tr('For later')}</h4>${later.map(r=>`<div class="later">${taskLine(r)}<small>${esc(afterText(r,parent))}</small></div>`).join('')}`:''}
 ${call&&chosen(call)&&!outcomeOf(call)?newTask(parent,tr('Write a task for later, if it is a yes'),'yes'):''}
 ${ideas.length?`<h4>${tr('Suggestions')}</h4>${ideas.map(ideaLine).join('')}`:''}
 ${back('done',tr('Done'),ready,'tick',tr('Open again'))}</section>`;
}
function openDoc(r,text,cls){
 return r.root?act(text,'open',r.id,cls,tr('Open {0}',r.title)):/^https?:\/\//i.test(r.url)?`<a class="${cls}" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" title="${esc(r.url)}">${text}</a>`:act(text,'panel',r.id,cls);
}
const docIcon=r=>icon(r.root?(/\.\w{1,5}$/.test(r.path)?'article':'resource'):'external',13);
// Only the plus sign shows until the row is used. The wrapper takes focus, so its buttons stay while they are clicked.
const plus=id=>`<label class="plus" for="${esc(id)}" title="${esc(tr('Add'))}">${icon('plus',13)}</label>`;
function docsBlock(id){
 const docs=docsOf(id),others=of('resource').filter(r=>!docs.includes(r)&&find(id)?.manuscript!==r.id);
 return `<section><h3>${tr('Documents')}</h3>${docs.map(r=>`<div class="line doc">${openDoc(r,docIcon(r)+esc(r.title),'text grow')}${pin(r)}${act(icon('dots',14),'panel',r.id,'mini',tr('Details of {0}',r.title))}${id==='common'?'':act(icon('close',12),'unlink',id+'|'+r.id,'mini',tr('Unlink {0}',r.title))}</div>`).join('')}
 <div class="adder" tabindex="-1"><form class="newdoc line" data-parent="${esc(id)}">${plus('newdoc-'+id)}<input id="newdoc-${esc(id)}" name="place" placeholder="${esc(tr('Paste a link or a path'))}" aria-label="${esc(tr('Link or path'))}" autocomplete="off">${act(tr('File …'),'pick',id+'|file','link')}${act(tr('Folder …'),'pick',id+'|folder','link')}</form>
 <div class="extra"><div>${others.length&&id!=='common'?`<select class="quietselect" data-attach="${esc(id)}" aria-label="${esc(tr('Link one that is here already …'))}">${opt('',tr('Link one that is here already …'),'')}${others.map(r=>opt(r.id,r.title)).join('')}</select>`:''}</div></div></div></section>`;
}
function appLine(r){
 return `<div class="line">${act(`${esc(r.title)}`,'panel',r.id,'text grow')}<small>${esc([chosen(r)?label(r):r.status==='interested'?label(r):'',r.due?pretty(r.due):span(r)].filter(Boolean).join(' · '))}</small></div>`;
}
// An application is tied to an article here or under Applying with, and only by the person.
function appsBlock(id){
 const apps=byDate(db.filter(r=>(chosen(r)||going(r))&&home(r)===id)),free=id==='common'?[]:byDate(db.filter(r=>going(r)&&home(r)==='common'));
 return `<section><h3>${tr('Applications')}</h3>${apps.map(appLine).join('')||(free.length?'':empty(tr('Nothing chosen.')))}
 ${free.length?`<select class="quietselect" data-apply="${esc(id)}" aria-label="${esc(tr('Choose an application …'))}">${opt('',tr('Choose an application …'),'')}${free.map(r=>opt(r.id,r.title)).join('')}</select>`:''}</section>`;
}
function journalsBlock(r){
 const rows=r.journals||[],known=[...new Set(of('article').flatMap(a=>(a.journals||[]).map(j=>j.name)))].filter(n=>!rows.some(j=>j.name===n));
 return `<section><h3>${tr('Journals')}</h3>${rows.map((j,i)=>`<div class="line journal"><div class="grow">${j.url?`<a class="text grow" href="${esc(j.url)}" target="_blank" rel="noopener noreferrer" title="${esc(j.url)}">${esc(j.name)}</a>`:`<span>${esc(j.name)}</span>`}
 ${journalDates[j.status]?`<label class="sent">${journalDates[j.status]} <input type="date" min="2000-01-01" max="2099-12-31" data-journal="${i}" data-id="${esc(r.id)}" data-day="1" value="${esc(j.date)}" aria-label="${esc(j.name+', '+journalDates[j.status])}"></label>`:''}</div><select class="quietselect" data-journal="${i}" data-id="${esc(r.id)}" aria-label="${esc(tr('Status at {0}',j.name))}">${Object.entries(journalStates).map(([s,l])=>opt(s,l,j.status)).join('')}</select>${act(icon('close',12),'unjournal',r.id+'|'+i,'mini',tr('Remove {0}',j.name))}</div>`).join('')}
 <form class="newjournal line adder" tabindex="-1" data-parent="${esc(r.id)}">${plus('newjournal')}<input id="newjournal" name="name" list="journals" placeholder="${esc(tr('Journal, with a link if you like'))}" aria-label="${esc(tr('New journal'))}" autocomplete="off"><datalist id="journals">${known.map(n=>`<option value="${esc(n)}">`).join('')}</datalist></form></section>`;
}
// A long text shows its beginning. It unfolds with the link under it, or when it is clicked to be changed.
const readAll=new Set();
function aboutBlock(r){
 const long=(r.description||'').length>650,short=long&&!readAll.has(r.id);
 return `<section class="withpast"><h3>${tr('About the article')}${past(r,'description')}</h3><div class="${short?'short':''}" data-text="${esc(r.id)}">${field(r,'description',tr('Describe the article at any length. The text shows here and on the page you share.'))}</div>${long?act(tr(short?'Show the whole text':'Show less'),'readall',r.id,'link pale'):''}</section>`;
}
document.addEventListener('focusin',e=>{
 const box=e.target.closest?.('.short[data-text]');
 if(!box)return;
 readAll.add(box.dataset.text);box.classList.remove('short');
 const link=box.parentElement.querySelector('[data-act=readall]');if(link)link.textContent=tr('Show less');
});
function paperPage(){
 const r=find(pageId),draft=find(r.manuscript);
 return `<div class="sheetbar">${field(r,'title',tr('Title'),'one headline')}${act(icon('close'),'leave','','mini',tr('Close'))}</div><div class="whole-page">${asksBlock(r,tasksOf(r.id))}
 <div class="two state"><div class="bar"><span class="seg">${steps.map(s=>`<button type="button" data-act="stage" data-value="${s}" aria-pressed="${stageOf(r)===s}">${stageNames[s]}</button>`).join('')}</span>${field(r,'status',tr('Where does it stand, in your own words?'),'one grow')}</div>
 <div class="bar"><label><input type="checkbox" data-set="shared" data-id="${esc(r.id)}" ${r.shared?'checked':''}>${tr('Pin to the top of Plan')}</label><span class="grow"></span>${act(tr('Share'),'share',r.id,'link')}</div></div>
 <div class="two"><div>${aboutBlock(r)}
 ${tasksBlock(tasksOf(r.id),r.id)}<section class="withpast"><h3>${tr('Notes')}${past(r,'notes')}</h3>${field(r,'notes',tr('Thoughts and decisions. Shared only if you choose it.'))}</section></div>
 <div><section><h3>${tr('Current manuscript')}</h3>${draft?`<div class="line doc">${openDoc(draft,icon('article',13)+esc(draft.title),'text grow')}${act(tr('Change'),'manuscript',r.id,'link')}</div><small class="path">${esc(place(draft))}</small>`:act(tr('Choose a manuscript'),'manuscript',r.id,'link')}</section>
 <section><h3>${tr('Co-authors')}</h3>${field(r,'coauthors',tr('Names'),'one')}</section>
 ${journalsBlock(r)}
 ${docsBlock(r.id)}${appsBlock(r.id)}</div></div>
 <div class="ending">${goneTasks(tasksOf(r.id))}${act(tr('Remove the article'),'remove',r.id,'link danger')}</div></div>`;
}
function commonPage(){
 return `<div class="sheetbar"><h1>${common.title}</h1>${act(icon('close'),'leave','','mini',tr('Close'))}</div><div class="whole-page"><p class="soft">${tr('Tasks, documents and applications that belong to no article.')}</p>
 <div class="two"><div>${tasksBlock(tasksOf('common'),'common')}</div><div>${docsBlock('common')}${appsBlock('common')}</div></div><div class="ending">${goneTasks(tasksOf('common'))}</div></div>`;
}
/* Earlier versions of a text. Saving while typing makes many, so only the last of each sitting is listed. */
const past=(r,key)=>r.version>1?act(tr('Earlier versions'),'versions',r.id+'|'+key,'link pale past'):'';
let earlier=[];
function sittings(versions,key,now){
 const groups=[],list=[];
 let before,last=0;
 for(const v of versions){
   const text=v.record[key]||'',when=+new Date(v.recorded);
   if(text===before)continue;
   if(!groups.length||when-last>6e5)groups.push([]);
   groups.at(-1).push({text,when:v.recorded});before=text;last=when;
 }
 // The longest is kept too, in case the text was cleared in the same sitting.
 for(const g of groups){
   const long=g.reduce((a,b)=>b.text.length>a.text.length?b:a);
   for(const v of new Set([long,g.at(-1)]))if(v.text.trim()&&v.text!==now&&!list.some(o=>o.text===v.text))list.push(v);
 }
 return list.reverse();
}
async function showVersions(value){
 const [id,key]=value.split('|'),{versions}=await request('history',{id});
 earlier=sittings(versions,key,find(id)[key]||'');
 showPanel(id,'versions|'+key);
}
const versionsPanel=(r,key)=>[`<h1>${tr('Earlier versions')}</h1>`,`<p class="soft">${tr(key==='notes'?'Notes':'About the article')} · ${esc(r.title)}</p>${earlier.map((v,i)=>`<section class="version"><div class="line"><span class="grow">${esc(new Date(v.when).toLocaleString(speech().locale,{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}))}</span>${act(tr('Restore'),'revert',r.id+'|'+key+'|'+i,'link')}</div><p>${esc(v.text)}</p></section>`).join('')||empty(tr('There is no other version.'))}`];
/* Windows for a document and for choosing the current draft. The first part is the heading. */
const pinTick=r=>`<label><input type="checkbox" data-set="pinned" data-id="${esc(r.id)}" ${r.pinned?'checked':''}>${tr('Show in Plan')}</label>`;
function docPanel(r){
 return [field(r,'title',tr('Name'),'one headline'),`${asksBlock(r)}<div class="bar">${r.root?act(tr('Open'),'open',r.id)+act(system==='mac'?tr('Show in Finder'):tr('Show in the folder'),'reveal',r.id):r.url?openDoc(r,tr('Open the link'),'btn'):''}${pinTick(r)}</div>
 <h3>${tr('Location')}</h3>${r.root?`<p>${esc(place(r))}</p>`:field(r,'url','https://','one')}<h3>${tr('Note')}</h3>${field(r,'notes',tr('What is this?'))}
 <h3>${tr('Belongs to')}</h3>${ticks(r)}${act(tr('Remove the document from the plan'),'remove',r.id,'link danger last')}<small>${tr('The file itself stays where it is.')}</small>`];
}
const ticks=r=>manual(of('article')).map(a=>`<label><input type="checkbox" data-link="${esc(r.id)}" value="${esc(a.id)}" ${r.articles?.includes(a.id)?'checked':''}>${esc(a.title)}</label>`).join('');
function draftPanel(a){
 const docs=of('resource').filter(r=>r.root&&(linked(r,a)||a.manuscript===r.id));
 return [`<h1>${tr('Which version of {0} is the current one?',esc(a.title))}</h1>`,`<p>${tr('Earlier versions stay among the documents.')}</p><div class="bar">${act(tr('Choose a file …'),'pickdraft',a.id,'btn solid')}${a.manuscript?act(tr('No manuscript'),'usedraft',a.id+'|'):''}</div>
 ${docs.map(r=>`<div class="line">${act(esc(r.title)+`<small>${esc(place(r))}</small>`,'usedraft',a.id+'|'+r.id,'text grow')}${a.manuscript===r.id?icon('check',14):''}</div>`).join('')}`];
}
