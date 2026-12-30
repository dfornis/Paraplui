// Run with node tests/views.js. No browser, storage or live records.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({window:{},document:{querySelector(){},querySelectorAll:()=>[],addEventListener(){},documentElement:{}},navigator:{languages:['sv-SE']},localStorage:{getItem:()=>null},innerWidth:1440,setTimeout,clearTimeout});
const run=code=>vm.runInContext(code,ctx);
for(const name of ['icons','languages','languages/sv','app','plan','paper','scene','lift','hook','apply','welcome','example','news','share','calendar'])run(fs.readFileSync('web/'+name+'.js','utf8'));
const day=n=>{const d=new Date();d.setHours(12);d.setDate(d.getDate()+n);return d.toLocaleDateString('sv-SE')};
const has=(html,...texts)=>texts.forEach(t=>assert.ok(html.includes(t),'missing '+t));
const lacks=(html,...texts)=>texts.forEach(t=>assert.ok(!html.includes(t),'should not show '+t));
run(`today=()=>'${day(0)}';db=${JSON.stringify([
 {id:'p',kind:'article',title:'Prisstudie: elområden',status:'Fullt manus',stage:'in-progress',shared:true,description:'Vad händer med priset?',notes:'Privat tanke'},
 {id:'q',kind:'article',title:'Dold idé',stage:'idea'},
 {id:'z',kind:'article',title:'Borttagen artikel',removed:true},
 {id:'t1',kind:'task',title:'Rita tabellen <b>',status:'todo',due:day(9),articles:['p'],position:1},
 {id:'t2',kind:'task',title:'Sedan detta',status:'todo',articles:['p'],position:2},
 {id:'t4',kind:'task',title:'Boka tåg',status:'todo',articles:[],related:['c']},
 {id:'t5',kind:'task',title:'Resebudget',status:'todo',articles:[]},
 {id:'c',kind:'conference',title:'Uppsala',status:'to-apply',due:day(20),start:day(100),end:day(103),articles:['p','q']},
 {id:'g',kind:'grant',title:'Uppsalabidraget',status:'undecided',due:day(25),articles:['p'],related:['c']},
 {id:'s',kind:'school',title:'Sommarkursen',status:'undecided',due:day(12),start:day(102),end:day(110),articles:['p','q'],certainty:'Preliminärt'},
 {id:'o',kind:'conference',title:'Gången',status:'undecided',due:day(-3),articles:['p']},
 {id:'n',kind:'conference',title:'Nejkonferensen',status:'rejected',due:day(30),articles:['p']},
 {id:'r1',kind:'grant',title:'Stiftelsen, omgång 1',status:'undecided',due:day(-20),series:'x',articles:['p','q']},
 {id:'r2',kind:'grant',title:'Stiftelsen, omgång 2',status:'undecided',due:day(40),series:'x',articles:['p','q']},
 {id:'r3',kind:'grant',title:'Stiftelsen, omgång 3',status:'undecided',due:day(90),series:'x',articles:['p','q']},
 {id:'d',kind:'resource',title:'Manus',root:'github',path:'x/manus.docx',articles:['p']},
 {id:'e',kind:'resource',title:'Gemensam mapp',root:'github',path:'x',articles:[]}
])}`);

// Where things belong
// An application belongs to no article until one is chosen, also when the plan holds old suggestions
const homesOf=()=>run("['c','t4','g','r2','t5'].map(id=>home(find(id))).join()");
assert.equal(homesOf(),'common,common,common,common,common');run("find('c').paper=find('g').paper='p'");assert.equal(homesOf(),'p,p,p,common,common');
run("find('c').paper='q'");assert.equal(run("home(find('c'))+home(find('t4'))"),'qq');run("find('c').paper='p'");
assert.equal(run("docsOf('common').map(r=>r.id).join()+docsOf('p').map(r=>r.id).join()"),'ed');

// Dates written in a task
const read=text=>{const r=run(`readDate(${JSON.stringify(text)})`);return [r.title,r.due]};
run("today=()=>'2026-12-21'");
assert.deepEqual(read('läs igenom manus 28 jan'),['läs igenom manus','2027-01-28']);
assert.deepEqual(read('Skicka 24/12'),['Skicka','2026-12-24']);
assert.deepEqual(read('Klart, 3 februari 2028'),['Klart','2028-02-03']);
assert.deepEqual(read('Klart 2027-05-01'),['Klart','2027-05-01']);
assert.deepEqual(read('Ring handledaren imorgon'),['Ring handledaren','2026-12-22']);
assert.deepEqual(read('Skicka utkast på fredag'),['Skicka utkast','2026-12-25']);
assert.deepEqual(read('Skicka utkast måndag'),['Skicka utkast','2026-12-28']);
for(const text of ['Läs kapitel 3','Kör 31 feb','28 jan','Jämför 15 marknader','Läs kapitel 3/4','Rätta tabell 1/2','Skriv varje fredag','Läs manus v 2','Kör modell 2.10','Skriv om 3 artiklar','Obs: läs utkast','nästa fredag','imorgon kl 10'])assert.deepEqual(read(text),[text,'']);
// 21 December is a Monday. The hour stays in the title, and so does the number of a week
assert.deepEqual(read('Ring Karin imorgon kl 10'),['Ring Karin kl 10','2026-12-22']);
assert.deepEqual(read('Seminarium 3 mars 13:15'),['Seminarium 13:15','2027-03-03']);
assert.deepEqual(read('Meeting Feb 3 at 2 pm'),['Meeting at 2 pm','2027-02-03']);
assert.deepEqual(read('Möte nästa fredag'),['Möte','2027-01-01']);
assert.deepEqual(read('Send draft next week'),['Send draft','2027-01-01']);
assert.deepEqual(read('Boka labbet v 6'),['Boka labbet v 6','2027-02-12']);
assert.deepEqual(read('Klart om två veckor'),['Klart','2027-01-04']);
assert.deepEqual(read('Klart om en månad'),['Klart','2027-01-21']);
assert.deepEqual(read('Inlämning 1-3 mars'),['Inlämning 1-3 mars','2027-03-03']);
assert.deepEqual(read('fredag: läs utkast'),['läs utkast','2026-12-25']);
assert.deepEqual(read('Skicka senast 31/1'),['Skicka','2027-01-31']);
// Only a month
const month=text=>{const r=run(`readDate(${JSON.stringify(text)})`);return [r.title,r.due,!!r.month]};
assert.deepEqual(month('Första utkast i februari'),['Första utkast','2027-02-28',true]);
assert.deepEqual(month('Submit to journal April'),['Submit to journal','2027-04-30',true]);
assert.deepEqual(month('Skicka in december'),['Skicka','2026-12-31',true]);
assert.deepEqual(month('Läs utkast i slutet av januari'),['Läs utkast','2027-01-31',true]);
assert.deepEqual(month('Klart i mars 2028'),['Klart','2028-03-31',true]);
for(const text of ['Fråga Jan','What we may','Read about Mars','Vänta till april','januari','28 januari','i maj'])assert.deepEqual(month(text),[text,'',false]);
assert.equal(run("dueText({due:'2027-04-30',month:true})+dueText({due:'2028-04-30',month:true})"),'aprilapril 2028');
run(`today=()=>'${day(0)}'`);

// Plan
let html=run('planPage()');has(html,'class="key hint"');lacks(html,'data-act="share"');
has(html,'class="board"','Fullt manus','class="app conference"','>Rita tabellen &lt;b&gt; <em>','Fler artiklar (1)','Resebudget','Gemensam mapp','Uppsala','Borttagna artiklar (1)');
lacks(html,'Vad händer med priset?','Privat tanke','Nejkonferensen','Dold idé','>Sommarkursen','<b>','newpaper','class="key"','<h3>Konferenser');
// A task without a date shows when its article is opened, and nowhere else in Plan
lacks(html,'Sedan detta');

// The other articles lie under a line of their own, unless none has been chosen
run('moreOpen=true');has(run('planPage()'),'Dold idé','newpaper');run('moreOpen=false');
run("find('p').shared=false");html=run('planPage()');has(html,'Dold idé','Fullt manus','newpaper');lacks(html,'Fler artiklar');run("find('p').shared=true");
// What is shown is chosen in the settings
has(run('partTicks()'),'data-part="calls" checked','data-part="general" checked');
has(run('planPage()'),'id="rain"');lacks(run("showing={game:false};planPage()"),'id="rain"');
// The days that are near have more room than those further on, but on the page for others every day is alike
assert.equal(run("(()=>{const x=scale(...range()),gap=(a,b)=>x(addDays(b))-x(addDays(a));return Math.round(gap(0,10)/gap(120,130))})()"),3);
assert.equal(run("(()=>{sharing=true;const x=scale(...range()),gap=(a,b)=>x(addDays(b))-x(addDays(a)),n=Math.round(gap(0,10)/gap(120,130));sharing=false;return n})()"),1);
// A date that has passed is never told as the one that comes next
{const own={id:'e',kind:'conference',title:'Mötet',status:'applied',articles:[],related:[]};has(run(`track([${JSON.stringify({...own,due:day(-15),decision:day(20),start:day(150),end:day(151)})}],[],1400)`),`<em>${run(`pretty('${day(20)}')`)}</em>`)}
// The signs in the landscape are for what is decided only, and today is always told
html=run('planPage()');has(html,'class="days"','Idag ','data-sign="c"','Sök Uppsala');lacks(html,'data-sign="s"','data-sign="g"','class="article"');
// An article takes the place of the names. The rows are the same as before, so nothing moves, and what is empty is asked for in one line
{const rows=t=>t.split('class="strip"')[1].replace(/ chosen|title="[^"]*"/g,'').replace(/\s+/g,'');const before=html;html=run("pageId='p';planPage()");
 has(html,'class="board reading"','class="article"','data-act="leave"','class="item sortable chosen"','class="adds"','data-value="p|journals"','Privat tanke');lacks(html.split('class="strip"')[0],'class="newjournal');
 assert.equal(rows(html),rows(before));}
// What the person has put in the landscape stands there, and what has been taken away does not, whatever is decided
{const up=(id,part,signs)=>run(`{const r=find('${id}');r.signs=${JSON.stringify(signs)};const page=planPage();delete r.signs;page}`).includes(`data-lift="${id}|${part}"`);
 assert.deepEqual([up('t1','due'),up('t1','due',{due:true}),up('t2','due',{due:true})],[false,true,false]);
 // Every day is chosen for itself
 assert.deepEqual([up('c','due'),up('c','start'),up('c','due',{due:false}),up('c','start',{due:false})],[true,true,false,true]);
 run("find('c').decision=addDays(40)");assert.deepEqual([up('c','decision'),up('c','decision',{decision:true})],[false,true]);
 has(run("appPanel(find('c'))[1]"),'data-hill="c|due" checked','data-hill="c|decision" >','data-hill="c|start" checked');run("delete find('c').decision");
 run("find('s').status='interested'");assert.deepEqual([up('s','due'),up('s','due',{due:true}),up('s','start',{due:true})],[false,true,false]);
 has(run("find('s').signs={due:true};const page=planPage();delete find('s').signs;find('s').status='undecided';page"),'Kanske: Sommarkursen','blade perhaps');
 has(run("opened.add('t1');pageId='p';const page2=planPage();pageId='';opened.delete('t1');page2"),'data-act="hill" data-value="t1"');}
// What grows beside the name tells how far the article has come
has(run('planPage()'),'class="plant" title="Pågår · Fullt manus"');lacks(run('planPage()'),'<small>Fullt manus');has(run("moreOpen=true;const all=planPage();moreOpen=false;all"),'class="plant" title="Idé"');
assert.equal(run('steps.every(s=>growth[s])'),true);
// The same thing has the same mark on the timeline, in the article and on its sign, so that they are lit together
{const page=run("pageId='p';planPage()");assert.ok(page.split('data-of="c"').length>=5,'sign twice, timeline and article');has(page,'data-order="t1"','data-of="t1"')}
has(run("pageId='q';planPage()"),'class="item sortable chosen"');has(run("pageId='common';planPage()"),'Resebudget');run("pageId=''");
run("showing={general:false,calls:false}");html=run('planPage()');lacks(html,'>Allmänna uppgifter<','Göm Uppsala i Plan');run('showing={}');
run("find('c').hidden=true");lacks(run('planPage()'),'class="app conference"');has(run("unfoldedRows('p',500)"),'Visa Uppsala i Plan');run("find('c').hidden=false");
run("find('s').status='applied'");
assert.equal(run("collisions().join()"),'Uppsala krockar med Sommarkursen');
has(run('planPage()'),'Uppsala krockar med Sommarkursen','clash');run("find('s').status='undecided'");

// Applications
html=run('applyPage()');
assert.ok(html.indexOf('>Uppsala<')<html.indexOf('Att ta ställning till</h3>'),'chosen come first');
assert.ok(html.indexOf('Uppsalabidraget')<html.indexOf('Att ta ställning till</h3>'),'the grant follows the conference');
has(html,'omgång 2','+1 senare','Avböjda eller avslagna: 1','Passerade utan beslut: 2','>ca ');
assert.equal(html.split('Uppsalabidraget').length,html.split('Sommarkursen').length,'every row is there once');
lacks(run("filter={kind:'school'};applyPage()"),'>Uppsala<','Stiftelsen');
assert.match(run("statusChoice(find('g'))"),/Beviljad/);assert.doesNotMatch(run("statusChoice(find('g'))"),/Antagen|Ska delta/);
assert.match(run("statusChoice(find('c'))"),/Antagen/);

// Pages and panels
html=run("pageId='p';paperPage()");
for(const key of ['title','status','description','notes'])has(html,`data-field="${key}"`);
has(html,'Sedan detta','Manus','Uppsala');
assert.doesNotMatch(html,/class="sortable task s"/);
lacks(run("pageId='q';paperPage()"),'Förslag');
has(run('commonPage()'),'Resebudget','Gemensam mapp');
has(run("appPanel(find('c')).join('')"),'Uppsalabidraget','Boka tåg','data-field="start"','data-field="description"');
has(run("appPanel(find('s')).join('')"),'Osäkert: Preliminärt');
has(run("docPanel(find('d')).join('')"),'x/manus.docx');has(run("draftPanel(find('p')).join('')"),'Manus');

// Unfolded article: every task and call on a line of its own
html=run("unfoldedRows('p',500)");has(html,'Rita tabellen');lacks(html,'Sommarkursen');
run("find('s').status='interested'");lacks(run("unfoldedRows('p',500)"),'Sommarkursen');has(run("pageId='p';paperPage()"),'data-apply="p"','>Sommarkursen</option>');
run("find('s').paper='p'");has(run("unfoldedRows('p',500)"),'Sommarkursen');run("pageId='';delete find('s').paper;find('s').status='undecided'");
html=run("unfoldedRows('p',500)");
has(html,'Rita tabellen','Sedan detta','Uppsala','newtask');
lacks(html,'Nejkonferensen','Gången','omgång 3');
// A row unfolds for a quick look, and stays as tall when an article is opened
run("unfolded.add('p')");has(run("pageId='q';const open=planPage();pageId='';open"),'unfolded','class="article"');has(run('planPage()'),'class="item sortable unfolded"','aria-expanded="true"','Rita tabellen');run("unfolded.delete('p')");

// What the person decides to apply for, or is interested in, shows by itself, and can be hidden
run("Object.assign(find('s'),{status:'interested',paper:'p'})");html=run('planPage()');has(html.split('Fler artiklar')[0],'app school faint','Sommarkursen');
run("find('s').hidden=true");lacks(run('planPage()'),'Sommarkursen');run("find('s').hidden=false;find('s').status='undecided'");
run("find('r2').status='to-apply'");has(run('planPage()'),'Stiftelsen, omgång 2');run("find('r2').status='undecided'");
// Each is in one place: on the row of its article, or among the others while that is folded away or has no room for its dates
const listed=()=>run('planPage()').includes('title="Göm Uppsala i Plan"');
assert.equal(listed(),false);
run("find('c').paper='q'");assert.equal(listed(),true);run('moreOpen=true');assert.equal(listed(),false);run("moreOpen=false;delete find('c').paper");assert.equal(listed(),true);has(run("applyingWith(find('c'))"),'<option value="" selected>Ingen artikel</option>');run("find('c').paper='p'");
run("saved=JSON.stringify(find('c'));Object.assign(find('c'),{status:'applied',due:addDays(-400),start:'',end:''})");assert.equal(listed(),true);run("Object.assign(find('c'),JSON.parse(saved))");
// A long list is cut after five
run("for(let i=0;i<7;i++)db.push({id:'x'+i,kind:'conference',title:'Extra '+i,status:'to-apply',due:addDays(40-i),articles:[],related:[],version:1})");
html=run('planPage()');has(html,'data-act="allcalls"','Extra 6');lacks(html,'title="Göm Extra 0 i Plan"');
// The other applications are folded away with a press on their heading, which then says how many they are
html=run('planPage()');has(html,'data-act="calls" aria-expanded="true"','Övriga ansökningar</button>');
run('callsOpen=false');html=run('planPage()');has(html,'data-act="calls" aria-expanded="false"','Övriga ansökningar (');lacks(html,'data-act="allcalls"');run('callsOpen=true');
run('allCalls=true');has(run('planPage()'),'title="Göm Extra 0 i Plan"','Visa färre');run("allCalls=false;db=db.filter(r=>!/^x\\d/.test(r.id))");
// An open task has a cross beside its date and nothing that the circle does already. An empty row has the buttons of a task
run("opened.add('t')");html=run("taskLine({id:'t',kind:'task',title:'Rita',status:'half-done',due:addDays(3),articles:[],related:[],version:1})");
has(html,'title="Ta bort uppgiften"','högerklicka för att bocka ur','data-value="t|waiting"','title="Väntar på någon annan"');lacks(html,'data-set="status"');run("opened.delete('t')");
has(run("newTask('p')"),'data-act="newdate"','data-act="newnote"','data-act="newdone"');
// Under Applications both answers that are a yes come under Active
run("find('s').status='interested'");html=run('applyPage()');assert.ok(html.indexOf('Sommarkursen')<html.indexOf('Att ta ställning till</h3>'),'interested is active');run("find('s').status='undecided'");
// Without a deadline the day it opens is marked
has(run("datedTrack({id:'x',kind:'grant',title:'Fond',opens:'"+day(9)+"'},500)"),'class="opn"');

// An answer that should have come is told until the person says what it was
run("saved=JSON.stringify(find('c'));Object.assign(find('c'),{status:'applied',due:'"+day(-60)+"',decision:'"+day(-8)+"'})");
has(run('planPage()'),'besked ');has(run("filter={kind:''};applyPage()"),'class="date late"');
run("find('c').status='accepted'");assert.equal(run("unanswered(find('c'))"),false);run("Object.assign(find('c'),JSON.parse(saved));delete find('c').decision");
// How long something has waited shows after a week, and never on a shared page
run("Object.assign(find('t2'),{waiting:true,since:addDays(-20)});find('p').journals=[{name:'Testbladet',status:'submitted',date:addDays(-47)}]");
html=run('planPage()');has(html,'Hos Testbladet','<em>sedan ');assert.equal(html.split('<em>sedan ').length,3);
run("find('t2').since=addDays(-3);find('p').journals[0].date=addDays(-2)");lacks(run('planPage()'),'<em>sedan');
run("delete find('t2').waiting;delete find('t2').since;delete find('p').journals");
// What the LLM found can be decided on in the list that tells of it
run("news=['s','c'].map(id=>({id,kind:find(id).kind,title:find(id).title,added:true,changed:{}}));panelId='news|new'");
has(run('newsPanel()[1]'),'data-value="s|to-apply"','data-set="status" data-id="c"');run("panelId='';news=[]");
run('still=html=>html');
// What the LLM proposes is shown before and after, and answered field by field
run("find('p').proposed={status:{value:'Fullt manus, diskussionen klar',why:'Avsnitt 5 är skrivet.'}};find('t1').proposed={due:{value:'2027-03-31',why:'Du skrev mars.'},month:{value:true,why:'Du skrev mars.'}};find('c').proposed={start:{value:addDays(90),why:'Flyttad'},end:{value:addDays(92),why:'Flyttad'},notes:{value:'Nytt <b>',why:'Ny sida'}}");
html=run("panelId='news|new';newsPanel()[1]");has(html,'Att godkänna','data-act="approve-all"','Fullt manus<ins>, diskussionen klar</ins>','Avsnitt 5 är skrivet.','data-value="t1|due,month"','<ins>mars','data-value="c|start,end"','data-value="c|notes"','Nytt &lt;b&gt;');
has(run('newsLine()'),'4 ändringar att godkänna');has(run("pageId='p';paperPage()"),'data-act="approve"','data-value="p|status"','data-value="t1|due,month"');has(run("appPanel(find('c'))[1]"),'data-value="c|notes"');lacks(run("shareBody('p')+shareBody('plan')"),'diskussionen klar','Flyttad');
assert.equal(run("JSON.stringify(answered(find('c'),['start','end'],true))"),JSON.stringify({start:day(90),end:day(92),proposed:{notes:{value:'Nytt <b>',why:'Ny sida'}}}));
assert.equal(run("JSON.stringify(answered(find('p'),['status'],false))"),'{"proposed":{}}');
assert.equal(run("compare('ett två tre','ett fyra tre')"),'ett <del>två</del> <ins>fyra</ins> tre');assert.equal(run("compare('','nytt')+compare('samma','samma')"),'<ins>nytt</ins>samma');
const long=Array.from({length:60},(_,i)=>'ord'+i).join(' ');has(run(`compare('${long} slut','${long} början')`),' … ',' <del>slut</del>');
run("panelId=pageId='';for(const r of db)delete r.proposed");
// A task for later stays out of Plan until the application is answered
run("db.push({id:'l1',kind:'task',title:'Boka tåget dit',status:'todo',due:addDays(12),articles:[],related:['c'],after:'c',outcome:'yes'},{id:'l2',kind:'task',title:'Sök nästa i stället',status:'todo',articles:[],related:['c'],after:'c',outcome:'no'})");
const inPlanNow=()=>['Boka tåget dit','Sök nästa'].map(t=>Number(run("innerWidth=700;unfolded.add('p');planPage()").includes(t))).join('');
assert.equal(inPlanNow(),'00');
html=run("appPanel(find('c'))[1]");has(html,'Blir aktuellt senare','Boka tåget dit','<small>Om det blir ja</small>','<small>Om det blir nej</small>','data-after="yes"');
run("opened.add('l1')");has(run("appPanel(find('c'))[1]"),'data-act="wake"','data-value="l1|deadline"');run("opened.delete('l1')");
lacks(run("opened.add('t5');commonPage()"),'data-after=','data-act="wake"');run("opened.delete('t5')");lacks(run("appPanel(find('g'))[1]"),'data-after="yes"');
run("saved=find('c').status;find('c').status='accepted'");assert.equal(inPlanNow(),'10');run("find('c').status='rejected'");assert.equal(run("openTasks([find('l1'),find('l2')]).map(t=>t.id).join()+afterText(find('l1'))"),'l2Behövs inte längre: Uppsala');
run("innerWidth=1440;find('c').status=saved;unfolded.delete('p');db=db.filter(r=>!/^l\\d$/.test(r.id))");
// Tasks have their names on the timeline as long as there is room, then they are dots
{const names=n=>run(`(track([],[],1400,Array.from({length:${n}},(_,i)=>({id:'e'+i,kind:'task',title:'Uppgift nummer '+i,status:'todo',due:addDays(30+i),articles:[],related:[]}))).match(/class="name /g)||[]).length`);
 assert.equal(names(5),5);assert.equal(names(9),6);}
// Where a task belongs is changed in the window, not in Plan
run("innerWidth=700;opened.add('t1');unfolded.add('p')");lacks(run('planPage()'),'Hör till');has(run('planPage()'),'data-value="t1|deadline"');has(run("pageId='p';paperPage()"),'Hör till');run("innerWidth=1440;pageId='';opened.delete('t1');unfolded.delete('p')");
// A task can be a deadline, with the mark and the name that the deadline of an application has
run("db.push(...[1,2,3,4].map(n=>({id:'d'+n,kind:'task',title:n<4?'Steg '+n:'Specialnumret',status:'todo',due:addDays(20+n*20),deadline:n===4,articles:['p'],related:[],version:1})))");
html=run("articleLane(find('p'),1400)");has(html,'>Specialnumret</span>','class="due"');
assert.equal(run("datedTrack(find('d4'),1400).includes('class=\"due\"')&&!datedTrack(find('d1'),1400).includes('class=\"due\"')"),true);
assert.equal(run("inCalendar={deadlines:true};calendarEvents().filter(e=>/^d\\d/.test(e.key)).map(e=>e.key).join()"),'d4-task');
run("inCalendar={};db=db.filter(r=>!/^d\\d$/.test(r.id))");
// Links that open an LLM carry the folder and the text, and nothing without a folder
assert.equal(run("withLLM('Hej')"),'');has(run("path='/a b/å';withLLM('Gör & hej')"),'claude://code/new?q=G%C3%B6r%20%26%20hej&amp;folder=%2Fa%20b%2F%C3%A5','codex://new?prompt=');run("path=''");
// Only what is chosen goes to the calendar
assert.equal(run('calendarTicks()+calendarEvents().length'),'0');
assert.equal(run("inCalendar={deadlines:true};calendarEvents().map(e=>e.key).join()"),'c-due');
assert.equal(run("inCalendar={dated:true};calendarEvents().map(e=>e.title).join()"),'Rita tabellen <b>');
run("find('c').status='to-attend'");assert.deepEqual(run("inCalendar={trips:true,deadlines:true};calendarEvents().map(e=>[e.key,e.start,e.end].join()).join()"),['c-trip',day(100),day(103)].join());
run("find('c').status='to-apply';inCalendar={}");

// A last day that went by is told until it is answered, but never on a shared page
run("saved=JSON.stringify(find('c'));Object.assign(find('c'),{due:'"+day(-30)+"',start:'"+day(-5)+"',end:'"+day(-2)+"'})");
assert.equal(run("missed(find('c'))&&!finished(find('c'))"),true);
has(run('planPage()'),'gick ut');lacks(run("filter={kind:''};applyPage()"),'Genomförda');
lacks(run("shareBody('plan')+shareBody('p')"),'deadline var','gick ut','late');
run("find('c').status='accepted'");has(run('applyPage()'),'Genomförda: 1');run("Object.assign(find('c'),JSON.parse(saved))");

// Close to today the last day is written before the answer
html=run(`datedTrack({id:'x',kind:'conference',title:'Nära',due:'${day(6)}',decision:'${day(12)}'},500)`);
has(html.replace(/title="[^"]*"/,''),run(`pretty('${day(6)}')`));

// Journals: a revision has a last day, and the article follows
run(`find('p').journals=[{name:'Tidskrift A',status:'revision',date:'${day(14)}',url:''},{name:'Tidskrift B',status:'rejected',url:''}]`);
has(run('planPage()'),'Revidering: Tidskrift A');
has(run("shareBody('p')"),'Tidskrift A (Revidering)');lacks(run("shareBody('p')"),'klar senast','Tidskrift B');
assert.equal(run("JSON.stringify([stageAfter(find('p'),find('p').journals,'revision'),stageAfter({stage:'with-journal'},[{status:'rejected'}],'rejected'),stageAfter({stage:'idea'},[{status:'considered'}],'considered')])"),'[{"stage":"with-journal"},{"stage":"in-progress"},{}]');
run("find('p').journals=[]");

// Earlier versions: one for each sitting, and the longest if the text was cleared
const past=run(`JSON.stringify(sittings([['A','08:00'],['Ab','08:01'],['Abc','08:02'],['x','08:03'],['Ny','12:00']].map(([d,t])=>({recorded:'2026-12-21T'+t+':00Z',record:{description:d}})),'description','Ny').map(v=>v.text))`);
assert.equal(past,'["x","Abc"]');

// What leaves the computer: no tasks, notes, documents, refusals or hidden applications
for(const id of ['plan','p']){
  html=run(`shareBody('${id}')`);
  has(html,'Vad händer med priset?','Uppsala (Ska söka)','<p>Pågår</p>','Fullt manus');
  lacks(html,'Rita tabellen','Privat tanke','Nejkonferensen','Manus','Resebudget','Dold idé','Sommarkursen','krockar');
}
has(run('logo()'),'data-act="weather"','Ta fram solen','class="rain"','class="sun"','class="marks"');has(run('sunny=true;logo()'),'class="logo sunny"','Fäll upp paraplyet');run('sunny=false');
// Tasks, notes and names are there only when they are ticked, on that page alone
run("var drawPanel=()=>{};find('p').coauthors='Maja Lind';includePiece('p','tasks',true);includePiece('p','notes',true);includePiece('p','coauthors',true);includePiece('p','applications',false)");
html=run("shareBody('p')");has(html,'Rita tabellen','Privat tanke','Maja Lind','class="dot"');lacks(html,'Uppsala','Nejkonferensen','Resebudget');
lacks(run("shareBody('plan')"),'Rita tabellen','Privat tanke','Maja Lind');
has(run("sharePanel('p').join('')"),'data-piece="notes" data-id="p" checked','data-piece="applications" data-id="p" >');
run("included={};delete find('p').coauthors");
// An idea with a long text: everything in the window over the timeline and on its own page
run("Object.assign(find('q'),{shared:true,description:'Inledningen.\\n\\nMetod\\nMetoden i detalj.',journals:[{name:'Tidskrift A',status:'considered',url:'https://example.org'},{name:'Nejtidskriften',status:'rejected',url:''}]})");
html=run("shareBody('plan')");has(html,'<p>Inledningen.</p>','>Idé<','class="item"','<dialog class="window"','class="whole"','<p>Idé</p>','Metoden i detalj.','Tidskrift A (Tänkbar)');lacks(html,'Nejtidskriften','example.org');
html=run("shareBody('q')");has(html,'<h3>Metod</h3>','Metoden i detalj.','Tidskrifter','Tidskrift A');lacks(html,'Nejtidskriften');
html=run("planPage()");has(html,'Dold idé');lacks(html,'Inledningen.');
has(run("pageId='q';paperPage()"),'Nejtidskriften','data-journal="1"','newjournal');
run("Object.assign(find('q'),{shared:false,description:'',journals:[]})");
run("find('c').hidden=true");lacks(run("shareBody('plan')")+run("shareBody('p')"),'Uppsala');run("find('c').hidden=false");

// What is only considered comes along when it is ticked, apart from what is decided
{const kept=run('JSON.stringify(db)');
 run(`db.push(...[['v1','Tankekonferensen','p',{due:'${day(30)}'}],['v2','Fristående mötet','',{due:'${day(40)}'}],['v3','Dolda mötet','p',{hidden:true}],['v4','Datumlösa mötet','',{}]].map(([id,title,paper,more])=>({id,kind:'conference',title,status:'interested',paper,articles:[],related:[],version:1,...more})))`);
 lacks(run("shareBody('plan')+shareBody('p')"),'Tankekonferensen','Fristående','Dolda mötet','Datumlösa','Övervägs');
 run("includePiece('plan','considering',true);includePiece('p','considering',true)");
 html=run("shareBody('plan')");has(html,'<h3>Övervägs</h3>','Tankekonferensen (Intresserad), deadline','conference faint"','<small>Fristående mötet</small>','<small>Datumlösa mötet, utan datum</small>');lacks(html,'Dolda mötet','Nejkonferensen');
 html=run("shareBody('p')");has(html,'Tankekonferensen (Intresserad)');lacks(html,'Fristående','Datumlösa','Dolda mötet');
 run('included={};db='+kept);}

// What was sent already can be marked so at once in the window
{const kept=run('JSON.stringify(db)');
 run("db.push({id:'w',kind:'grant',title:'Skickad',status:'interested',articles:[],related:[],version:1})");
 has(run("appPanel(find('w'))[1]"),'data-value="w|applied"');lacks(run('applyPage()'),'data-value="w|applied"');has(run('applyPage()'),'<option value="applied"');
 run('db='+kept);}

// The empty plan: how to use an LLM, and the ordinary fields. It gives way to the plan, and comes back only when all is gone.
run("full=db;db=[];view='plan';folder='~/paraplui'");
assert.equal(run('welcoming()'),true);
// What waits is never said to be decided, and why a call fits is told on its line
{const kept=run('JSON.stringify(db)');
 run(`db=[{id:'k',kind:'conference',title:'Bestämd',status:'to-apply',due:'${day(20)}'},{id:'l',kind:'grant',title:'Väntande bidrag',status:'undecided',due:'${day(30)}',related:['k']}].map(r=>({articles:[],related:[],...r}))`);
 let page=run('applyPage()');lacks(page,'Du har tagit ställning till allt','Att ta ställning till');has(page,'sub unanswered');
 run("db.push({id:'m',kind:'conference',title:'Utan datum',status:'undecided',articles:[],related:[],description:'Ett möte.',notes:'Kostar: 1\\nVarför: en session om ljud.'})");
 page=run('applyPage()');has(page,'Att ta ställning till','Utan datum','<span class="why">en session om ljud.</span>');lacks(page,'Du har tagit ställning till allt','data-fold="loose"');
 run("find('m').notes='';find('l').status=find('m').status='declined'");has(run('applyPage()'),'Du har tagit ställning till allt');
 run('db='+kept);}
html=run('welcomePage()');has(html,'id="newpaper"','id="quickadd"','newtask','~/paraplui','<li>');lacks(html,'Visa planen');has(html,'data-act="example"');
run("db=full");assert.equal(run('welcoming()'),false);
run('greeting=true');assert.equal(run('welcoming()'),true);has(run('welcomePage()'),'Prisstudie','Uppsala','Rita tabellen &lt;b&gt;','Visa planen');
// Read again later, it is only the steps
run('again=true');lacks(run('welcomePage()'),'Prisstudie','newpaper');run('greeting=again=false');

// A month is drawn as a band, and what someone else has to do is told under the title
run("db.push({id:'m',kind:'task',title:'Väntar på Maja',status:'todo',waiting:true,articles:['p'],related:[],version:1},{id:'n',kind:'task',title:'Hela utkastet',status:'todo',due:addDays(60),month:true,articles:['p'],related:[],version:1})");
html=run('planPage()');has(html,'class="waits"','Väntar på Maja','class="mon ','Hela utkastet');lacks(html,'Väntar: Väntar');
lacks(run("shareBody('plan')"),'Maja','Hela utkastet');
// What has no date stands under the title and never on the line of something else
run("db.push({id:'u',kind:'grant',title:'Odaterad fond',status:'interested',paper:'p',articles:[],related:[],version:1})");
html=run("articleLane(find('p'),900)");has(html.split('class="t"')[0],'class="loose"','Odaterad fond, utan datum');lacks(html.split('class="t"')[1],'Odaterad');
run("db=db.filter(r=>!['m','n','u'].includes(r.id))");
// A conference and the grant that would pay for it, on one line of time
run("find('g').decision=addDays(101);find('c').decision=addDays(40)");
for(const id of ['c','g'])has(run(`appPanel(find('${id}')).join('')`),'Datumen tillsammans','Uppsalabidraget, deadline','Uppsala, börjar','stänger innan du vet','kommer först när resan','data-act="untrip"');
run("delete find('g').decision;delete find('c').decision");
// What is shared can differ from what is pinned
run("find('p').onpage=false;find('q').onpage=true;find('q').discuss='Håller idén?'");
html=run("shareBody('plan')");has(html,'Dold idé','Håller idén?');lacks(html,'Fullt manus');
has(run("sharePanel('plan').join('')"),'data-set="onpage"','data-field="discuss"');
run("delete find('p').onpage;delete find('q').onpage;delete find('q').discuss");
// Accepted lies between the journal and the printed article
assert.equal(run("JSON.stringify([stageAfter({stage:'with-journal'},[{status:'accepted'}],'accepted'),stageAfter({stage:'accepted'},[{status:'accepted'}],'considered')])"),'[{"stage":"accepted"},{}]');
// What the LLM did, with the dates before and after
run("news=[{id:'c',kind:'conference',title:'Uppsala',added:false,changed:{due:['2027-01-10','2027-01-17'],notes:['a','b']}},{id:'g',kind:'grant',title:'Uppsalabidraget',added:true,changed:{}}];agent=5;seen=3");
has(run('planPage()'),'Nytt från språkmodellen: 1 tillagda, 1 ändrade');has(run("newsPanel().join('')"),'10 jan. 2027 → 17 jan. 2027','<small>Villkor</small>');
run('seen=5');lacks(run('planPage()'),'Nytt från');
// The example is a whole plan, in every language, that never reaches the server
for(const lang of ['en','sv']){
  run(`language='${lang}';full=db;beginExample();db=invented`);
  html=run("moreOpen=true;planPage()+applyPage()+shareBody('plan')+db.filter(opp).map(r=>appPanel(r).join('')).join('')");has(html,'class="waits"','class="mon ');lacks(html,'undefined','NaN');
  assert.equal(run("db.every(r=>[...r.articles,...r.related,r.paper].filter(Boolean).every(find))"),true);
  run("example=false;moreOpen=false;db=full");
}

// Unsaved means typed here, never a stale page after someone else's edit
ctx.fields=[{dataset:{id:'p',field:'notes'},value:'gammal',defaultValue:'gammal'},{dataset:{id:'p',field:'title'},value:'ny',defaultValue:'gammal'}];
run("document.querySelectorAll=()=>fields");
assert.equal(run('unsaved().length'),1);
console.log('Plan, article, applications and dates OK');
