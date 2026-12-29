'use strict';
/* What the LLM has added and changed. It saves through the command line, so the plan knows which changes are its. */
let news=[],agent=0,seen=null;
try{const kept=localStorage.getItem('phd-seen');seen=kept===null?null:Number(kept)}catch{}
function markSeen(){
 if(example)return;
 seen=agent;
 try{localStorage.setItem('phd-seen',agent)}catch{}
}
async function readNews(latest){
 if(typeof latest!=='number'||example)return;
 agent=latest;
 // The first time the app is opened, and when the plan has been replaced, there is nothing to compare with.
 if(seen===null||agent<seen)markSeen();
 if(agent>seen&&!panelId.endsWith('|30'))news=(await request('news',{after:seen})).news;
}
// Opens the program with this folder and the text filled in. The person reads it and sends it.
const withLLM=text=>path?[['Claude','claude://code/new?q={0}&folder={1}'],['Codex','codex://new?prompt={0}&path={1}']].map(([name,link])=>`<a class="link" href="${esc(link.replace('{0}',()=>encodeURIComponent(text)).replace('{1}',()=>encodeURIComponent(path)))}">${tr('Open in {0}',name)}</a>`).join(''):'';
const newsCounts=list=>[[list.filter(n=>n.added).length,'{0} added'],[list.filter(n=>!n.added).length,'{0} changed']].filter(([n])=>n).map(([n,text])=>tr(text,n)).join(', ');
function newsLine(){
 const fresh=!example&&agent>seen&&news.length,left=asking().reduce((n,r)=>n+asksOf(r).length,0);
 const parts=[fresh&&newsCounts(news),left&&count(left,'{0} change to approve','{0} changes to approve')].filter(Boolean);
 return parts.length?act(tr('New from the LLM: {0}',parts.join(', '))+icon('next',12),'news','','link'):'';
}
async function openNews(all=false){
 if(all)news=(await request('news',{since:addDays(-30)})).news;
 // The line in Plan stays until the list has been closed, so that nothing is lost on the way.
 showPanel(all?'30':'new','news');render();
}
// What the LLM found is decided on where it is told: an application, or a task that it suggests.
const newsAnswer=r=>opp(r)?undecided(r)&&!passed(r)?quick(r):chosen(r)||closed(r)?statusChoice(r):'':proposal(r)?`<span class="answer">${act(tr('Keep'),'keep',r.id,'link')}${act(tr('Drop'),'remove',r.id,'link')}</span>`:'';
const newsFields={title:tr('Name'),status:tr('Status'),stage:tr('Status'),description:tr('About the article'),notes:tr('Notes'),url:tr('Link'),opens:tr('Opens'),due:tr('Deadline'),decision:tr('Answer'),start:tr('Starts'),end:tr('Ends'),certainty:tr('Certainty'),journals:tr('Journals'),manuscript:tr('Current manuscript'),coauthors:tr('Co-authors'),removed:tr('Removed'),country:tr('Country')};
// Dates are told in full, since they are what matters most. Of a text it is enough to know that it is another.
const fieldName=(r,key)=>r.kind==='task'&&['due','month'].includes(key)?tr('Date'):opp(r)&&key==='notes'?tr('Terms'):opp(r)&&key==='description'?tr('About'):newsFields[key];
function newsChange(n,[key,[before,after]]){
 const name=fieldName(n,key);
 if(!name)return '';
 const day=['opens','due','decision','start','end'].includes(key),said=v=>!v?'–':day?pretty(v,{day:'numeric',month:'short',year:'numeric'}):labels[v]||stageNames[v]||v;
 return `<small>${name}${day||['title','stage','status'].includes(key)?`: ${esc(said(before))} → ${esc(said(after))}`:''}</small>`;
}
function newsPanel(){
 const month=panelId.endsWith('30');
 const row=n=>{
   const r=find(n.id),there=r&&active(r);
   return `<div class="line"><span class="grow">${there?act(esc(r.title),'panel',n.id,'text'):`<span class="soft">${esc(n.title)}</span>`}${Object.entries(n.changed).map(c=>newsChange(n,c)).join('')}</span><small>${types[n.kind]}${there&&r.due?' · '+dueText(r):''}</small>${there?newsAnswer(r):''}</div>`;
 };
 // What waits for a decision comes first.
 const waits=n=>{const r=find(n.id);return r&&active(r)&&(opp(r)?undecided(r)&&!passed(r):proposal(r))?0:1};
 const part=(name,list)=>list.length?`<section><h3>${name}</h3>${list.map(row).join('')}</section>`:'';
 const told=example?[]:news,first=['article','conference','school','grant','task','resource'],added=told.filter(n=>n.added).sort((a,b)=>waits(a)-waits(b)||first.indexOf(a.kind)-first.indexOf(b.kind));
 return [`<h1>${tr('What the LLM has done')}</h1>`,`<p class="soft">${tr(month?'The last 30 days.':'Since you last looked.')}</p>${asksList()}${part(tr('Changed'),told.filter(n=>!n.added))}${part(tr('Added'),added)}${told.length||asking().length?'':empty(tr('Nothing yet.'))}`];
}

/* Changes that the LLM proposes to what the plan says already. Nothing is changed before the person approves,
   and each can be answered on its own. They are kept with the record, as proposed: {field:{value,why}}. */
const asking=()=>db.filter(r=>active(r)&&Object.keys(r.proposed||{}).length);
// Two dates that hang together are answered together, or one of them could come after the other on the way.
function asksOf(r){
 const left=Object.keys(r.proposed||{}),pairs=r.kind==='task'?[['due','month']]:[['opens','due'],['start','end']],found=[];
 while(left.length){
   const pair=pairs.find(p=>p.includes(left[0])&&p.every(k=>left.includes(k)))||[left[0]];
   for(const k of pair)left.splice(left.indexOf(k),1);
   found.push(pair);
 }
 // How sure a date is goes with the date.
 const sure=found.findIndex(([k])=>k==='certainty'),day=found.find(([k])=>dayFields.includes(k));
 if(sure>=0&&day)day.push(...found.splice(sure,1)[0]);
 return found;
}
const dayFields=['opens','due','decision','start','end'],sureness={confirmed:tr('Confirmed'),awaited:tr('Not announced'),'check-terms':tr('Terms to check')};
const taskStates={suggested:tr('suggestion'),todo:tr('Not done'),'half-done':tr('Half done'),done:tr('Finished')};
// What a field says, in words. Texts are compared word by word instead.
function saying(r,keys){
 const full=d=>pretty(d,{day:'numeric',month:'short',year:'numeric'});
 if(r.kind==='task'&&keys.some(k=>['due','month'].includes(k)))return r.due?r.month?dueText(r):full(r.due):'';
 const days=keys.filter(k=>dayFields.includes(k));
 if(days.length>1)return days.map(k=>full(r[k])||'…').join(' – ');
 const [key]=keys,value=r[key];
 if(key==='journals')return journalText(r).join(', ');
 return dayFields.includes(key)?full(value):key==='certainty'?sureness[value]||value:key==='stage'?stageNames[value]:key==='status'?(r.kind==='task'?taskStates:labels)[value]||value:value;
}
// The words that go are struck out and the ones that come are marked. What is the same for long is shortened.
function compare(before='',after=''){
 const words=t=>t.match(/\s*(?:[\p{L}\p{N}]+|[^\s\p{L}\p{N}])/gu)||[],a=words(before),b=words(after),same=(x,y)=>x.trim()===y.trim();
 let head=0,tail=0;
 while(head<a.length&&head<b.length&&same(a[head],b[head]))head++;
 while(tail<a.length-head&&tail<b.length-head&&same(a[a.length-1-tail],b[b.length-1-tail]))tail++;
 const x=a.slice(head,a.length-tail),y=b.slice(head,b.length-tail),steps=[['',b.slice(0,head)]];
 const add=(kind,word)=>steps.at(-1)[0]===kind?steps.at(-1)[1].push(word):steps.push([kind,[word]]);
 if(x.length*y.length<=1e6){
   const best=Array.from({length:x.length+1},()=>new Uint16Array(y.length+1));
   for(let i=x.length-1;i>=0;i--)for(let j=y.length-1;j>=0;j--)best[i][j]=same(x[i],y[j])?best[i+1][j+1]+1:Math.max(best[i+1][j],best[i][j+1]);
   // Two texts with little in common are read better one after the other.
   if(best[0][0]>=Math.min(x.length,y.length)*.3){
     let i=0,j=0;
     while(i<x.length||j<y.length){
       if(i<x.length&&j<y.length&&same(x[i],y[j])){add('',y[j]);i++;j++}
       else if(j===y.length||i<x.length&&best[i+1][j]>=best[i][j+1])add('del',x[i++]);
       else add('ins',y[j++]);
     }
   }else{for(const w of x)add('del',w);for(const w of y)add('ins',w)}
 }else{for(const w of x)add('del',w);for(const w of y)add('ins',w)}
 for(const w of b.slice(b.length-tail))add('',w);
 const shown=steps.filter(([,list])=>list.length);
 return shown.map(([kind,list],n)=>{
   if(kind){const text=list.join(''),word=text.trimStart();return `${text.slice(0,text.length-word.length)}<${kind}>${esc(word)}</${kind}>`}
   const from=n?10:0,to=n<shown.length-1?10:0;
   return list.length>from+to+6?esc(list.slice(0,from).join(''))+' … '+esc(list.slice(list.length-to).join('')):esc(list.join(''));
 }).join('');
}
const inWords=['title','description','notes','coauthors','url','country'];
function askLine(r,keys){
 const next={...r,...Object.fromEntries(keys.map(k=>[k,r.proposed[k].value]))},why=[...new Set(keys.map(k=>r.proposed[k].why).filter(Boolean))].join(' '),[key]=keys,value=r.id+'|'+keys.join();
 const text=inWords.includes(key)||r.kind==='article'&&key==='status';
 const name=keys.filter(k=>dayFields.includes(k)).length<2?fieldName(r,key):tr(key==='opens'?'Open for applications':'Takes place');
 const was=text?'':saying(r,keys),now=text?'':saying(next,keys);
 return `<div class="ask"><div class="grow"><small>${name}</small><p>${text?compare(r[key],next[key]):`${was?`<del>${esc(was)}</del> `:''}<ins>${esc(now||tr('nothing'))}</ins>`}</p><small>${esc(why)}</small></div><span class="answer">${act(tr('Approve'),'approve',value,'btn',tr('Approve: {0}',name))}${act(tr('No'),'refuse',value,'btn',tr('Leave as it is: {0}',name))}</span></div>`;
}
const asksHead=rows=>`<div class="line"><h3 class="grow">${tr('To approve')}</h3>${rows.reduce((n,r)=>n+asksOf(r).length,0)>1?act(tr('Approve all'),'approve-all',rows.map(r=>r.id).join(),'link'):''}</div>`;
function asksList(){
 const rows=asking();
 return rows.length?`<section class="asks">${asksHead(rows)}${rows.map(r=>`<div>${act(esc(r.title),'panel',r.id,'text')} <small>${r.kind==='task'?esc(paperName(home(r))):types[r.kind]}</small>${asksOf(r).map(k=>askLine(r,k)).join('')}</div>`).join('')}</section>`:'';
}
// The same in the window of what it is about, with the tasks that belong there.
function asksBlock(r,tasks=[]){
 const rows=[r,...tasks].filter(a=>active(a)&&asksOf(a).length);
 return rows.length?`<section class="asks">${asksHead(rows)}${rows.map(a=>`<div>${a===r?'':esc(a.title)}${asksOf(a).map(k=>askLine(a,k)).join('')}</div>`).join('')}</section>`:'';
}
// What is saved for some fields, with the proposals that are left.
const answered=(r,keys,yes)=>({...(yes?Object.fromEntries(keys.map(k=>[k,r.proposed[k].value])):{}),proposed:Object.fromEntries(Object.entries(r.proposed).filter(([k])=>!keys.includes(k)))});
async function approve(value){const [id,keys]=value.split('|'),r=find(id);await changeWithUndo(id,answered(r,keys.split(','),true),tr('Approved: {0}',r.title))}
async function refuse(value){const [id,keys]=value.split('|'),r=find(id);await changeWithUndo(id,answered(r,keys.split(','),false),tr('Left as it was: {0}',r.title))}
async function approveAll(value){
 const back=[];
 for(const id of value.split(',')){
   const r=find(id),fields=answered(r,Object.keys(r.proposed),true),was=Object.fromEntries(Object.keys(fields).map(k=>[k,r[k]??(k==='month'?false:k==='journals'?[]:'')]));
   await change(id,fields);back.push([id,was]);
 }
 toast(tr('All are approved.'),async()=>{for(const [id,was] of back)await change(id,was)});
}
