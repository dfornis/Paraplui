'use strict';
/* What the LLM has added and changed. It saves through the command line, so the plan knows which changes are its. */
let news=[],agent=0,seen=null;
try{const kept=localStorage.getItem('phd-seen');seen=kept===null?null:Number(kept)}catch{}
function markSeen(){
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
const newsLine=()=>agent>seen&&news.length?act(tr('New from the LLM: {0}',newsCounts(news))+icon('next',12),'news','','link'):'';
async function openNews(all=false){
 if(all)news=(await request('news',{since:addDays(-30)})).news;
 // The line in Plan stays until the list has been closed, so that nothing is lost on the way.
 showPanel(all?'30':'new','news');render();
}
// What the LLM found is decided on where it is told: an application, or a task that it suggests.
const newsAnswer=r=>opp(r)?undecided(r)&&!passed(r)?quick(r):chosen(r)||closed(r)?statusChoice(r):'':proposal(r)?`<span class="answer">${act(tr('Keep'),'keep',r.id,'link')}${act(tr('Drop'),'remove',r.id,'link')}</span>`:'';
const newsFields={title:tr('Name'),status:tr('Status'),stage:tr('Status'),description:tr('About the article'),notes:tr('Notes'),url:tr('Link'),opens:tr('Opens'),due:tr('Deadline'),decision:tr('Answer'),start:tr('Starts'),end:tr('Ends'),certainty:tr('Certainty'),journals:tr('Journals'),manuscript:tr('Current manuscript'),coauthors:tr('Co-authors'),removed:tr('Removed')};
// Dates are told in full, since they are what matters most. Of a text it is enough to know that it is another.
function newsChange(n,[key,[before,after]]){
 const name=n.kind==='task'&&key==='due'?tr('Date'):opp(n)&&key==='notes'?tr('Terms'):opp(n)&&key==='description'?tr('About'):newsFields[key];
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
 const first=['article','conference','school','grant','task','resource'],added=news.filter(n=>n.added).sort((a,b)=>waits(a)-waits(b)||first.indexOf(a.kind)-first.indexOf(b.kind));
 return [`<h1>${tr('What the LLM has done')}</h1>`,`<p class="soft">${tr(month?'The last 30 days.':'Since you last looked.')}</p>${part(tr('Changed'),news.filter(n=>!n.added))}${part(tr('Added'),added)}${news.length?'':empty(tr('Nothing yet.'))}`];
}
