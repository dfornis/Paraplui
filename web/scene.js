'use strict';
/* The landscape over the plan. It is the line of time itself: the ground carries the dates, and the signs
   stand on their days, for what is decided and for what the person has put there. The small figure stands on today, and a click on it begins the ride. */
const onHill=(r,part)=>r.signs?.[part]??(r.kind==='journal'||opp(r)&&chosen(r)&&part!=='decision');
const clip=text=>text.length>44?text.slice(0,42).trimEnd()+'…':text;
// The days of a record that can stand there: only those that are ahead, each for itself.
function signsOf(r){
 if(r.kind==='task'){
   if(!active(r)||done(r)||sleeping(r)||!r.due||r.due<today())return [];
   return [{part:'due',d:r.month&&monthStart(r.due)>today()?monthStart(r.due):r.month?today():r.due,when:dueText(r),text:clip(r.title),r,look:r.deadline?'due':'dot'}];
 }
 if(r.kind!=='journal'&&(!opp(r)||!active(r)||closed(r)||finished(r)||r.hidden))return [];
 return [
   r.due>=today()&&!['applied','accepted','granted','to-attend'].includes(r.status)&&{part:'due',d:r.due,when:(roughDate(r)?tr('c.')+' ':'')+pretty(r.due),text:r.kind==='journal'?r.title:tr(undecided(r)?'Perhaps: {0}':'Apply: {0}',eventName(r)),r,look:'due'},
   r.decision>=today()&&{part:'decision',d:r.decision,when:pretty(r.decision),text:tr('Answer: {0}',eventName(r)),r,look:'ans'},
   r.start&&(r.end||r.start)>=today()&&{part:'start',d:r.start<today()?today():r.start,when:tight(r),text:r.title,r,look:'ev'}
 ].filter(Boolean);
}
const signs=()=>db.filter(r=>r.kind!=='article').concat(of('article').flatMap(revisions)).flatMap(signsOf).filter(s=>onHill(s.r,s.part)).sort((a,b)=>a.d.localeCompare(b.d));
// The same choice without dragging, for one day at a time.
const partNames={due:tr('Deadline'),decision:tr('Answer'),start:tr('Takes place')};
const signTicks=r=>{const all=signsOf(r);return all.length?`<span class="hill"><small>${tr('In the landscape')}</small>${all.map(s=>`<label><input type="checkbox" data-hill="${esc(r.id+'|'+s.part)}" ${onHill(r,s.part)?'checked':''}>${partNames[s.part]}</label>`).join('')}</span>`:''};
const tight=r=>!r.end||r.end===r.start?pretty(r.start):r.start.slice(0,7)===r.end.slice(0,7)?Number(r.start.slice(8))+'–'+pretty(r.end):pretty(r.start)+' – '+pretty(r.end);
const measure=document.createElement?.('canvas').getContext('2d');
const long=(text,bold)=>{if(!measure)return text.length*6;measure.font=`${bold?600:400} 11px Inter,system-ui,-apple-system,sans-serif`;return measure.measureText(text).width};
// How far an article has come is seen on what grows beside its name: a seed, a sprout, a bud and a flower.
const leaves=y=>`<path d="M11 ${y}C7.200 ${y+.3} 5.200 ${y-1.700} 4.900 ${y-4.200}C8.300 ${y-4.400} 10.700 ${y-2.900} 11 ${y}Z" fill="#a5b583"/><path d="M11 ${y-1.200}C14.600 ${y-1} 16.500 ${y-2.800} 16.900 ${y-5.200}C13.700 ${y-5.400} 11.400 ${y-4} 11 ${y-1.200}Z" fill="#b9c69b"/>`;
const stem=y=>`<path d="M11 19.500V${y}" stroke="#93a26f" stroke-width="1.300" stroke-linecap="round"/>`;
const flower='<g fill="#8299ae">'+[0,72,144,216,288].map(a=>`<ellipse cx="11" cy="3.700" rx="2" ry="2.700" transform="rotate(${a} 11 6.700)"/>`).join('')+'</g><circle cx="11" cy="6.700" r="1.800" fill="#dfb250"/>';
const growth={idea:'<ellipse cx="11" cy="16" rx="4.300" ry="3" transform="rotate(-18 11 16)" fill="#b0946a"/><path d="M8.600 16.200q2-1.900 4.400-1.500" stroke="#d6c19f" stroke-width="1" fill="none" stroke-linecap="round"/>',
 'in-progress':stem(12)+leaves(14),'with-journal':stem(8)+leaves(16.5)+'<path d="M11 9.500C8.400 8 8.500 4.700 11 2.600C13.500 4.700 13.600 8 11 9.500Z" fill="#8299ae"/><path d="M8.900 7.500Q11 10.800 13.100 7.500L11 10.200Z" fill="#a5b583"/>',accepted:stem(9)+leaves(17)+flower,published:stem(9)+leaves(17)+flower};
const plant=r=>{const how=esc([stageNames[stageOf(r)],r.status].filter(Boolean).join(' · '));return `<span class="plant" title="${how}"><svg width="22" height="22" viewBox="0 0 22 22" role="img" aria-label="${how}"><path d="M5.500 19.700h11" stroke="#d2c8ae" stroke-width="1.200" stroke-linecap="round"/>${growth[stageOf(r)]}</svg></span>`};
// Round everywhere but in the corner where the stalk is, like a leaf.
function blade(at,y,w,flip){
 const r=9,k=flip?-1:1,turn=flip?0:1,x=n=>at+k*n;
 return `M${x(0)} ${y+r}V${y}A${r} ${r} 0 0 ${turn} ${x(r)} ${y-r}H${x(w-r)}A${r} ${r} 0 0 ${turn} ${x(w)} ${y}A${r} ${r} 0 0 ${turn} ${x(w-r)} ${y+r}Z`;
}
// The leaves are cut after the text as the browser has drawn it, so that there is as much air on both sides.
function cutBlades(){
 for(const el of document.querySelectorAll('.blade')){
   const [at,y,flip]=el.dataset.at.split(',').map(Number),w=el.parentElement.querySelector('text').getBBox?.().width;
   if(w)el.setAttribute('d',blade(at,y,w+28,flip));
 }
}
// How the ground rises and falls, so far from today.
const roll=d=>4*Math.sin(d/120)+2.5*Math.sin(d/47);
function landscape(width,names){
 const [from,to]=range(),x=scale(from,to),px=d=>names+x(d)*width/100,all=names+width,now=px(today()),near=now-(names?22+names:28),edge=now-(names?22:28)+Math.min(1280,($('#main')?.clientWidth||1331)-51)-names;
 // Each name lies on a pale leaf at the top of a thin stalk. One that would run out of sight lies to the left of it.
 const list=signs().filter(s=>s.d<to).map(s=>{
   const w=long(s.when,true)+long(s.text)+34,at=px(s.d),flip=at<edge&&at+w>edge-4&&at-w>near+4;
   return {...s,at,flip,w,a:flip?at-w:at-2,b:flip?at+2:at+w};
 });
 // The first to come stands highest, so that no stalk has to pass through the name of another.
 // What comes in the next few days stands over the umbrella. Beside names that stand to the left there are other orders too, and the one with the fewest crossings is taken.
 const meets=(s,o)=>s.a<o.b+7&&o.a<s.b+7,left=list.filter(s=>s.flip),right=list.filter(s=>!s.flip).reverse();
 const stand=order=>{const n=new Map();for(const s of order)n.set(s,Math.max(shows('game')&&s.a<now+30&&s.b>now-34?0:-1,...[...n].filter(([o])=>meets(s,o)).map(([,k])=>k))+1);return n};
 const cost=n=>list.reduce((sum,s)=>sum+list.filter(o=>o!==s&&o.at>s.a&&o.at<s.b&&n.get(o)>n.get(s)).length,0)*100+Math.max(0,...n.values());
 const lanes=[[...left,...right],[...right,...left],[...list].reverse()].map(stand).sort((a,b)=>cost(a)-cost(b))[0];
 for(const s of list)s.n=lanes.get(s);
 const high=Math.max(0,...list.map(s=>s.n)),g=Math.max(108,high*22+64),tall=g+10,G=u=>g+roll(u-now);
 const wave=(f,end,step=14)=>{let p='';for(let u=0;u<=end+step;u+=step)p+=(u?'L':'M')+u+' '+f(u).toFixed(1);return p+`L${end+step} ${tall}L0 ${tall}Z`};
 const mine=r=>!pageId||(r.kind==='journal'?r.id:home(r))===pageId;
 const posts=[],boards=[];
 for(const s of list){
   const y=g-38-s.n*22,foot=G(s.at)+3,off=mine(s.r)?'':' class="off"',lean=s.flip?-3:3;
   posts.push(`<g data-post="${esc(s.r.id+'|'+s.part)}"${off}><path class="stalk" pathLength="1" d="M${s.at} ${foot}Q${s.at+lean} ${(foot+y)/2} ${s.at} ${y+7}"/><path class="leaf" d="M${s.at+lean*.3} ${foot-9}q${lean*1.6} -5.500 ${lean*3} -4.500q${-lean*.6} 4.500 ${-lean*3} 4.500"/>${s.look==='ev'?`<g transform="translate(${s.at+7} ${G(s.at+18)+2})"><path d="M0 0v-11l7-6 7 6V0ZM15.500 0v-16l5.500-5 5.500 5V0Z" fill="#6d8194"/><path d="M5 0v-5h4v5ZM19-11h4v4h-4Z" fill="#f3ead6"/></g>`:''}</g>`);
   const bud=s.flip?s.at-10:s.at+10,start=s.flip?s.at-18:s.at+18;
   boards.push(`<g data-of="${esc(moveKey(s.r))}" data-sign="${esc(s.r.kind==='journal'?'':s.r.id)}" data-lift="${esc(s.r.id+'|'+s.part)}"${off}><path class="blade${undecided(s.r)?' perhaps':''}" data-at="${s.at},${y},${s.flip?1:''}" d="${blade(s.at,y,s.w,s.flip)}"/>${s.look==='ev'?`<rect class="bud" x="${bud-2.5}" y="${y-3}" width="5" height="6" rx="1.300"/>`:s.look==='due'?`<path class="bud" d="M${bud} ${y-3.5}l3.500 3.500-3.500 3.500-3.500-3.500Z"/>`:`<circle class="bud of-${s.look}" cx="${bud}" cy="${y}" r="${s.look==='ans'?2.6:3}"/>`}<text x="${start}" y="${y+4}" ${s.flip?'text-anchor="end"':''}><tspan class="when">${esc(s.when)}</tspan><tspan dx="5">${esc(s.text)}</tspan></text></g>`);
 }
 // The weeks that are near have their Mondays written out, and after them the months are enough. Over the names there are no days.
 const marks=[];
 const step=px(addDays(7))-now<42?14:7;
 for(let d=mondayOf(addDays(7));d<addDays(50);d=addDays(step,d))marks.push([d,pretty(d)]);
 for(const d of monthLines(from,to))if(d<today()||d>addDays(52))marks.push([d,pretty(d,{month:'long'})+(d.slice(5,7)==='01'?' '+d.slice(0,4):'')]);
 const day=tr('Today {0}',pretty(today())),at=d=>px(d)-names;
 const days=marks.filter(([d,text])=>d>today()||px(d)+5+long(text)<now-26).filter(([d])=>names||px(d)<now-20||px(d)>now+long(day,true)+14).map(([d,text])=>`<path d="M${at(d)} 5v14" stroke="#cfc6b4"/><text x="${at(d)+5}" y="16">${esc(text)}</text>`).join('');
 return `<div class="scene" style="height:${tall}px">
 <svg class="far" width="${all}" height="${tall}" aria-hidden="true"><path d="${wave(u=>g-34+17*Math.sin(u/205+1),all)}" fill="#f0eee1"/><path d="${wave(u=>g-15+11*Math.sin(u/139+4),all)}" fill="#e3e5d2"/></svg>
 <svg class="land" width="${all}" height="${tall}">${posts.join('')}<path d="${wave(G,all)}" fill="#c5cda9"/>${boards.join('')}<path class="today" data-line="${now},${g+4},${tall}" d="M${now} ${g+4}V${tall}" stroke="var(--gold)" stroke-width="2"/></svg>
 ${shows('game')?`<div id="rain" style="height:${tall}px" data-ground="${g-4}"></div>`:''}</div><div class="days"><span class="shift">${act(icon('back',14),'slide','-2','mini',tr('Earlier'))}${act(icon('next',14),'slide','2','mini',tr('Later'))}<span class="grow"></span>${act(esc(day),'slide','0','back')}</span>
 <div><svg class="earth" width="${width}" height="24">${days}<path class="today" data-line="${now-names},0,24" d="M${now-names} 0V24" stroke="var(--gold)" stroke-width="2"/>${names?'':`<text class="day" x="${now+5}" y="16">${esc(day)}</text>`}</svg></div></div>`;
}
// The line of today is drawn up into the pole of the umbrella, from what is seen of it down on the page. All the way up is 1.
function drawUpLine(k,ground){
 const parts=[...document.querySelectorAll('.board .today,.board .now')].map(el=>{
   if(el.dataset.line){const [x,a,b]=el.dataset.line.split(',').map(Number),top=el.ownerSVGElement.getBoundingClientRect().top;return {el,x,a,top:top+a,high:b-a}}
   return {el,top:el.getBoundingClientRect().top,high:el.offsetHeight};
 }).filter(p=>p.high);
 const low=Math.min(innerHeight,Math.max(ground,...parts.map(p=>p.top+p.high))),end=k?low-k*(low-ground):Infinity;
 for(const {el,x,a,top,high} of parts){
   const part=Math.max(0,Math.min(1,(end-top)/high));
   if(a!==undefined)el.setAttribute('d',`M${x} ${a}V${a+high*part}`);else el.style.transform=part<1?`scaleY(${part})`:'';
 }
}
// The landscape goes with the plan when that is scrolled, and what is far away goes more slowly.
function moveScene(left){
 const scene=$('.scene');if(!scene)return;
 // The days stay in sight under the bar at the top, however high that is.
 scene.parentElement.style.setProperty('--bar',($('#topbar').offsetHeight||43)+'px');
 for(const el of document.querySelectorAll('.land,.earth'))el.style.transform=`translateX(${-left}px)`;
 scene.querySelector('.far').style.transform=`translateX(${-left*.35}px)`;
 const slot=scene.querySelector('#rain');if(slot){slot.dataset.at=namesWide()+todayPx()-left;slot.dataset.home=namesWide()+Math.min(todayPx(),namesWide()?22:28);slot.style.setProperty('--spot',slot.dataset.at+'px');window.dispatchEvent(new Event('scene'))}
}
document.addEventListener('click',e=>{const s=e.target.closest?.('[data-sign]');if(s?.dataset.sign)flush().then(ok=>ok&&showPanel(s.dataset.sign))});
// What is pointed at in one place is lit in the others: on the timeline, among the tasks and applications, and on its sign.
const sameThing=el=>el?.closest?.('.board :is([data-of],.task)');
const keyOf=el=>el?.dataset.of||el?.dataset.order||'';
let lit='';
document.addEventListener('mouseover',e=>{
 const key=keyOf(sameThing(e.target));
 if(key===lit&&(!key||$('.board .lit')))return;
 lit=key;
 document.querySelectorAll('.board .lit').forEach(el=>el.classList.remove('lit'));
 const all=key?[...document.querySelectorAll('.board :is([data-of],.task):not(.off)')].filter(el=>keyOf(el)===key):[];
 if(all.length>1)all.forEach(el=>el.classList.add('lit'));
});
/* The article takes the place of the names, so that its days stand beside what is written about it. */
function besidePage(){
 const r=find(pageId);
 const top=`<button type="button" class="link pale backlink" data-act="leave" data-value="">${icon('back',12)}${tr('All articles')}</button>`;
 if(!r)return `${top}<h1>${common.title}</h1>${tasksBlock(tasksOf('common'),'common')}${docsBlock('common')}${appsBlock('common')}<div class="ending">${goneTasks(tasksOf('common'))}</div>`;
 const draft=find(r.manuscript),has={manuscript:draft,coauthors:r.coauthors,journals:(r.journals||[]).length,docs:docsOf(r.id).length,notes:r.notes};
 const blocks={
  notes:`<section class="withpast"><h3>${tr('Notes')}${past(r,'notes')}</h3>${field(r,'notes',tr('Thoughts and decisions. Shared only if you choose it.'))}</section>`,
  manuscript:`<section><h3>${tr('Current manuscript')}</h3>${draft?`<div class="line doc">${openDoc(draft,icon('article',13)+esc(draft.title),'text grow')}${act(tr('Change'),'manuscript',r.id,'link')}</div>`:act(tr('Choose a manuscript'),'manuscript',r.id,'link')}</section>`,
  coauthors:`<section><h3>${tr('Co-authors')}</h3>${field(r,'coauthors',tr('Names'),'one')}</section>`,journals:journalsBlock(r),docs:docsBlock(r.id)};
 const names={notes:tr('notes'),manuscript:tr('manuscript'),coauthors:tr('co-authors'),journals:tr('journal'),docs:tr('document')};
 const empties=Object.keys(blocks).filter(k=>!has[k]&&!asked.has(r.id+k));
 return `${top}${asksBlock(r,tasksOf(r.id))}${field(r,'title',tr('Title'),'one headline')}
 <div class="stand">${plant(r)}${choose(r,'stage',tr('Status'),steps.map(s=>[s,stageNames[s]]),stageOf(r),'quietselect')}${field(r,'status',tr('Where does it stand, in your own words?'),'one')}</div>
 ${aboutBlock(r)}${tasksBlock(tasksOf(r.id),r.id)}${appsBlock(r.id)}
 ${Object.keys(blocks).filter(k=>!empties.includes(k)).map(k=>blocks[k]).join('')}
 ${empties.length?`<p class="adds"><span>${tr('Add:')}</span>${empties.map(k=>act(names[k],'bring',r.id+'|'+k,'link')).join('')}</p>`:''}
 <div class="ending">${goneTasks(tasksOf(r.id))}<div class="bar">${act(tr('Share'),'share',r.id,'link pale')}${act(tr('Remove the article'),'remove',r.id,'link pale danger')}</div></div>`;
}
const asked=new Set();
