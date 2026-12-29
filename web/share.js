'use strict';
/* A still picture of the plan for other people, as one file that stands on its own. */
const shareTitle=id=>id==='plan'?tr('Overview'):find(id).title;
// The page is built from the same rows as Plan, with nothing that can change it.
function still(html){
 const box=document.createElement('div');
 box.innerHTML=html;
 box.querySelectorAll('.mini,.link,input,select').forEach(el=>el.remove());
 box.querySelectorAll('button').forEach(b=>{const s=document.createElement('span');s.className=b.className;s.style.cssText=b.style.cssText;if(b.dataset.at)s.dataset.at=b.dataset.at;s.innerHTML=b.innerHTML;b.replaceWith(s)});
 box.querySelectorAll('*').forEach(el=>{for(const a of [...el.attributes])if(!['class','style','viewBox','d','fill','stroke','stroke-width','width','height','data-at'].includes(a.name))el.removeAttribute(a.name)});
 return box.innerHTML;
}
const shareApps=id=>appsOf(id).filter(a=>!a.hidden);
// What is only being thought about is there when it is asked for, and is drawn in outline so that nobody takes it for decided.
const shareMaybe=id=>byDate(db.filter(a=>liked(a)&&home(a)===id));
const appLines=apps=>apps.map(a=>`<small class="pick">${esc(eventName(a))} (${esc(label(a))})${a.due&&!passed(a)?', '+tr('deadline {0}',pretty(a.due)):''}${a.start?', '+span(a):''}</small>`).join('');
const journals=r=>journalText(r,false).map(t=>`<small class="pick">${esc(t)}</small>`).join('');
// What the person wants to talk about at the meeting, first in the window and under the title.
const talk=(r,whole)=>!r.discuss?'':whole?`<div class="talk"><h3>${tr('To discuss')}</h3><p>${esc(r.discuss)}</p></div>`:`<small class="talk">${tr('To discuss')}: ${esc(r.discuss)}</small>`;
// What is shared follows what is pinned to the top, until something else is chosen under Share.
const onPage=r=>r.onpage??!!r.shared;
// What is on the page is chosen for each page. Tasks, notes and names of others are left out until they are asked for.
const pieces=[['description',tr('About the article'),true],['journals',tr('Journals'),true],['applications',tr('Applications'),true],['considering',tr('Applications you are considering'),false],['coauthors',tr('Co-authors'),false],['tasks',tr('Tasks'),false],['notes',tr('Notes'),false]];
let included={},tried={};
try{included=JSON.parse(localStorage.getItem('phd-included')||'{}')||{}}catch{}
const includes=(id,piece)=>(example?tried:included)[id]?.[piece]??pieces.find(([key])=>key===piece)[2];
function includePiece(id,piece,on){
 const kept=example?tried:included;
 kept[id]={...kept[id],[piece]:on};
 if(!example)try{localStorage.setItem('phd-included',JSON.stringify(included))}catch{}
 drawPanel();
}
// A short line right above a paragraph reads as its heading.
const fullText=r=>`<div class="lead">${(r.description||'').trim().split(/\n\s*\n/).filter(Boolean).map(block=>{
 const [first,...rest]=block.split('\n'),title=rest.length&&first.length<=60&&!/[.,;:]$/.test(first.trim())&&!/^[-•*\d]/.test(first);
 return title?`<h3>${esc(first)}</h3><p>${esc(rest.join('\n'))}</p>`:`<p>${esc(block)}</p>`;
}).join('')}</div>`;
function shareBody(id){
 sharing=true;
 try{
   const [from,to]=range(),x=scale(from,to),day=pretty(today(),{day:'numeric',month:'long',year:'numeric'}),wide=1400;
   const has=piece=>includes(id,piece),sure=r=>has('applications')?shareApps(r.id):[],maybe=id=>has('considering')?shareMaybe(id):[],calls=r=>[...sure(r),...maybe(r.id)],todo=r=>has('tasks')?openTasks(tasksOf(r.id)):[];
   const line=r=>track(calls(r),[],wide,byDate(todo(r).filter(t=>t.due)));
   // The same surface as in the plan. The browser of the reader scrolls it.
   const surface=(cls,lanes)=>`<section class="board${cls}"><div class="strip" style="--w:${wide}px"><div><div class="r head"><span></span><div class="t">${monthNames(x,from,to)}</div></div><div class="lanes"><div class="lines">${gridLines(x,from,to)}</div>${lanes}</div></div></div></section><p class="key">${lanes.includes('class="open"')?`<span><i class="open"></i>${tr('Open for applications')}</span>`:''}<span><i class="due"></i>${tr('Deadline')}</span><span><i class="ans"></i>${tr('Answer')}</span><span><i class="ev"></i>${tr('Takes place')}</span>${lanes.includes(' faint"')?`<span class="faint"><i class="due"></i>${tr('Under consideration')}</span>`:''}${has('tasks')?`<span><i class="dot"></i>${tr('Task')}</span>`:''}</p>`;
   const head=hint=>`<h1>${esc(shareTitle(id))}</h1><p class="soft">${tr('Updated {0}',day)}${hint?' · '+hint:''}</p>`;
   // Everything about one article: how far it has come, the whole text, journals and applications.
   const whole=r=>{
     const apps=sure(r),open=maybe(r.id),tasks=todo(r),notes=has('notes')&&(r.notes||'').trim(),names=has('coauthors')&&r.coauthors;
     const list=tasks.length?`<div class="todo"><h2>${tr('Tasks')}</h2>${tasks.map(t=>`<div class="line"><i class="check ${t.waiting&&!halfway(t)?'turn':halfway(t)?'half':''}"></i><p class="grow">${esc(t.title)}${t.waiting&&!startsWith(t.title,everyWord('waiting'))?` <small>${tr('Waiting for someone else')}</small>`:''}</p><time>${t.deadline&&t.due?tr('deadline {0}',dueText(t)):dueText(t)}</time></div>`).join('')}</div>`:'';
     return `<div class="whole"><div>${talk(r,true)}${has('description')?fullText(r):''}${list}${notes?`<h2>${tr('Notes')}</h2><p class="noted">${esc(notes)}</p>`:''}</div><div class="facts"><h3>${tr('Status')}</h3><p>${stageNames[stageOf(r)]}</p>${r.status?`<small class="pick">${esc(r.status)}</small>`:''}${names?`<h3>${tr('Co-authors')}</h3><small class="pick">${esc(names)}</small>`:''}${has('journals')&&journals(r)?`<h3>${tr('Journals')}</h3>${journals(r)}`:''}${apps.length?`<h3>${tr('Applications')}</h3>${appLines(apps)}`:''}${open.length?`<h3>${tr('Under consideration')}</h3>${appLines(open)}`:''}</div></div>`;
   };
   if(id!=='plan'){
     const own=line(find(id));
     return still(`${head('')}${whole(find(id))}${own.includes('class="app')?surface(' alone',`<div class="r"><span></span>${own}</div>`):''}`);
   }
   const papers=stages.flatMap(s=>manual(of('article')).filter(r=>onPage(r)&&stageOf(r)===s));
   // What is considered without an article to go with has a row of its own, last, where the names are written out in full.
   const loose=maybe('common'),last=loose.length?`<div class="r"><div class="what light"><span>${tr('Under consideration')}</span>${loose.map(a=>`<small>${esc(eventName(a))}${dateless(a)?', '+tr('no date'):''}</small>`).join('')}</div>${track(loose,[],wide)}</div>`:'';
   return still(`${head(tr('Click an article to read about it.'))}${surface('',papers.map(r=>`<div class="item"><div class="r"><div class="what ${stageOf(r)==='idea'?'light':''}"><span class="title">${esc(r.title)}</span><small>${esc(r.status||stageNames[stageOf(r)])}</small>${has('tasks')?waitLine(r.id):''}${looseLine(calls(r))}${talk(r)}</div>${line(r)}</div></div>`).join('')+last)}
   ${papers.map(r=>`<dialog class="window"><div class="sheetbar"><h1>${esc(r.title)}</h1></div><div class="whole-page">${whole(r)}</div></dialog>`).join('')}`);
 }finally{sharing=false}
}
// Runs on the shared page, where an article opens in a window like the one in the plan.
function reader(main,close,follow){
 for(const strip of main.querySelectorAll('.strip')){follow(strip);strip.addEventListener('scroll',()=>follow(strip))}
 const windows=main.querySelectorAll('dialog');
 main.querySelectorAll('.item').forEach((item,n)=>{
   const title=item.querySelector('.title'),box=windows[n],button=document.createElement('button');
   button.className='mini';button.textContent='✕';button.setAttribute('aria-label',close);button.onclick=()=>box.close();
   box.querySelector('.sheetbar').append(button);
   box.addEventListener('click',e=>{const b=box.getBoundingClientRect();if(e.target===box&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))box.close()});
   title.tabIndex=0;title.setAttribute('role','button');
   item.addEventListener('click',()=>{if(!String(getSelection())){box.showModal();box.scrollTop=0}});
   title.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();box.showModal()}});
 });
}
// Where scripts are turned off, as in a preview on a phone, the articles follow below the timeline.
async function wholeFile(id){
 if(id==='plan'&&!of('article').some(onPage))throw Error(tr('First choose the articles to share.'));
 const css=await (await fetch('style.css',{cache:'no-store'})).text();
 return `<!doctype html>
<html lang="${language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:"><title>${esc(shareTitle(id))}</title><style>${css}</style><noscript><style>.shared dialog.window{display:block;position:static;width:auto;max-width:none;max-height:none;margin:22px 0 0;box-shadow:none;animation:none}.shared .sheetbar{position:static}</style></noscript></head>
<body class="shared"><main id="main">${shareBody(id)}</main><script>(${reader})(document.getElementById('main'),${JSON.stringify(tr('Close'))},${followNames});</script></body></html>
`;
}
async function saveFile(id){
 const {name}=await request('file',{name:shareTitle(id)+' '+today(),page:await wholeFile(id)});
 toast(system==='mac'?tr('Saved and shown in Finder: {0}',name):tr('Saved and shown in the folder: {0}',name));
}
async function previewShare(id){
 if(example)await request('preview',{});
 // Opened at once, since browsers block windows that appear after a wait.
 const tab=window.open('about:blank');
 try{await request('preview',{page:await wholeFile(id)});const url=location.origin+'/shared/preview';if(tab)tab.location=url;else location.href=url}
 catch(error){tab?.close();throw error}
}
function sharePanel(id){
 const papers=id==='plan'?stages.flatMap(s=>manual(of('article')).filter(r=>stageOf(r)===s)):[find(id)],ready=papers.some(onPage)||id!=='plan';
 const empties=!includes(id,'description')?[]:(id==='plan'?papers.filter(onPage):papers).filter(r=>!intro(r));
 const discuss=r=>field(r,'discuss',tr('Anything you want to discuss?'),'one');
 const choice=id!=='plan'?`<h3>${tr('To discuss')}</h3>${discuss(papers[0])}`:`<h3>${tr('Articles on the page')}</h3><div class="choice">${papers.map(r=>`<label><input type="checkbox" data-set="onpage" data-id="${esc(r.id)}" ${onPage(r)?'checked':''}>${esc(r.title)}</label>${onPage(r)?discuss(r):''}`).join('')}</div>`;
 const what=`<h3>${tr('Included')}</h3><div class="pieces">${pieces.map(([key,name])=>`<label><input type="checkbox" data-piece="${key}" data-id="${esc(id)}" ${includes(id,key)?'checked':''}>${name}</label>`).join('')}</div>`;
 return [`<h1>${tr('Share {0}',id==='plan'?tr('the overview'):esc(find(id).title))}</h1>`,`<p>${id==='plan'?tr('A page to read, where nothing can be changed. A click on an article opens everything about it.'):tr('A page to read, where nothing can be changed.')} ${tr('Suggestions, documents and rejections are never included.')}</p>${choice}${what}${empties.length?`<p class="late">${tr('Without a description: {0}',esc(empties.map(r=>r.title).join(', ')))}</p>`:''}
 <div class="bar">${ready?act(tr('Preview'),'preview',id,'btn')+act(tr('Create an HTML file'),'file',id,'btn solid'):`<small>${tr('Choose at least one article.')}</small>`}</div>
 <p class="soft">${tr('The file opens in any browser and can be sent as it is. Anyone who has it can read it.')}</p>`];
}
