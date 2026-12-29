'use strict';
/* An example plan to look at and try things in. Everything in it is made up, the dates follow the calendar,
   and it lives in this window only: nothing is sent to the server or saved. */
let example=false,invented=[],drafts={};
const wasExample=()=>{try{return sessionStorage.getItem('phd-example')==='1'}catch{return false}};
function rememberExample(on){try{on?sessionStorage.setItem('phd-example','1'):sessionStorage.removeItem('phd-example')}catch{}}
function beginExample(){
 example=true;drafts={};tried={};rememberExample(true);
 invented=exampleRecords().map((r,i)=>({articles:[],related:[],shared:false,position:i*1024,...r,version:1}));
 for(const r of invented)drafts[r.id]=[r];
}
async function startExample(){
 closePickers(null);beginExample();greeting=again=false;filter={kind:''};
 await reload();go('');window.scrollTo(0,0);
}
async function leaveExample(){
 example=false;rememberExample(false);
 await reload();greeting=!planned();go('');window.scrollTo(0,0);
}
const exampleBar=()=>example?`<div class="notice"><span class="grow"><b>${tr('An example')}</b> ${tr('The PhD student is made up. An LLM has read what the student chose to share, noted what is left to do and found conferences and grants. The student has chosen among them. Click and change as you like, nothing is saved.')}</span>${act(tr('Leave the example'),'leave-example','','btn')}</div>`:'';
// Answers the way the server does, from memory.
async function pretend(route,body){
 if(route==='state')return {records:invented.map(r=>({...r})),folder,agent:0};
 if(route==='history')return {versions:drafts[body.id].map(record=>({record,recorded:new Date().toISOString()}))};
 if(route==='save'){
   const {record}=body,n=invented.findIndex(r=>r.id===record.id),old=invented[n]||{articles:[],related:[],shared:false,version:0,id:'example-'+(invented.length+1)};
   const saved={...old,...record,id:old.id,version:old.version+1};
   if(n<0)invented.push(saved);else invented[n]=saved;
   (drafts[saved.id]||=[]).push(saved);
   return {...saved};
 }
 throw Error(tr('This works in your own plan, but not in the example.'));
}
/* The contents. A language without texts of its own shows the English ones. */
function exampleRecords(){
 const say=(en,sv)=>({en,sv})[language]||en,on=addDays;
 const inMonth=n=>{const d=asDate(on(n));return {due:iso(new Date(d.getFullYear(),d.getMonth()+1,0,12)),month:true}};
 const article=(id,r)=>({id,kind:'article',...r}),task=(id,to,title,r={})=>({id,kind:'task',title,status:'todo',articles:to?[to]:[],...r}),checked=say('Checked with the organiser ','Kontrollerat hos arrangören ')+pretty(on(-12))+'.';
 return [
 article('ex-shade',{title:say('Who gets shade? Tree cover and heat in Nordic cities','Vem får skugga? Träd och värme i nordiska städer'),stage:'in-progress',status:say('Full draft, discussion missing','Fullt utkast, diskussionen saknas'),shared:true,proposed:{status:{value:say('Full draft, discussion begun','Fullt utkast, diskussionen påbörjad'),why:say('The latest file has two paragraphs under Discussion.','Den senaste filen har två stycken under Diskussion.')}},coauthors:'Maja Lind, Tomás Rey',
  discuss:say('Is it enough to compare four cities?','Räcker det att jämföra fyra städer?'),
  description:say(`We ask whether tree cover in Nordic cities is spread evenly between richer and poorer neighbourhoods, and what the difference means on hot days.

Earlier studies come mostly from cities in North America, where housing has been divided in other ways. We combine laser scans of trees in four cities with temperature loggers and register data on income for 612 neighbourhoods, and compare neighbourhoods of the same age and density.

In three of the four cities the poorest fifth of the neighbourhoods has about a third less shade at noon. The difference is largest in areas built between 1960 and 1975. We also see that new trees since 2010 have mostly been planted where there was shade already.

What remains is to discuss why the fourth city differs, and to test how sensitive the results are to how a neighbourhood is drawn.`,
`Vi frågar om träden i nordiska städer är jämnt fördelade mellan rikare och fattigare områden, och vad skillnaden betyder under varma dagar.

Tidigare studier kommer mest från nordamerikanska städer, där bostäderna har delats upp på andra sätt. Vi kombinerar laserskanningar av träd i fyra städer med temperaturloggar och registerdata om inkomst för 612 områden, och jämför områden med samma ålder och täthet.

I tre av de fyra städerna har den fattigaste femtedelen av områdena ungefär en tredjedel mindre skugga mitt på dagen. Skillnaden är störst i områden som byggdes mellan 1960 och 1975. Vi ser också att nya träd sedan 2010 mest har planterats där det redan fanns skugga.

Det som återstår är att diskutera varför den fjärde staden skiljer sig, och att pröva hur känsliga resultaten är för hur områdena avgränsas.`),
  journals:[{name:say('Journal of Urban Climates','Tidskrift för stadsklimat'),status:'considered',url:''},{name:'Nordic Geography Letters',status:'considered',url:''}]}),
 article('ex-warn',{title:say('Heat warnings and emergency visits among older people','Värmevarningar och akutbesök bland äldre'),stage:'with-journal',status:say('Second round, minor changes','Andra omgången, mindre ändringar'),shared:true,coauthors:'Maja Lind',
  description:say('We study whether official heat warnings lead to fewer emergency visits among people over 75, by comparing days just above and just below the limit for a warning.','Vi undersöker om officiella värmevarningar leder till färre akutbesök bland personer över 75 år, genom att jämföra dagar strax över och strax under gränsen för en varning.'),
  journals:[{name:say('Health and Place Review','Hälsa och plats'),status:'revision',date:on(38),url:''}]}),
 article('ex-sleep',{title:say('Sleeping through hot nights: a diary study','Att sova i värmen: en dagboksstudie'),stage:'in-progress',status:say('Collecting data, 31 of 45 taking part','Samlar data, 31 av 45 deltar'),shared:true,
  description:say('We ask how people who live in small flats handle hot nights, and what keeps them from doing what they know would help.','Vi frågar hur människor i små lägenheter hanterar varma nätter, och vad som hindrar dem från att göra det som de vet skulle hjälpa.')}),
 article('ex-review',{title:say('What counts as a heatwave? A review of definitions','Vad räknas som en värmebölja? En översikt av definitioner'),stage:'accepted',status:say('In production','I produktion'),coauthors:'Tomás Rey',journals:[{name:say('Climate Concepts','Klimatbegrepp'),status:'accepted',url:''}]}),
 article('ex-roofs',{title:say('Cool roofs or street trees? What a cooler city costs','Kalla tak eller gatuträd? Vad en svalare stad kostar'),stage:'idea',status:say('One page of notes','En sida anteckningar')}),
 task('ex-t1','ex-shade',say('Waiting for comments from Maja','Väntar på kommentarer från Maja'),{waiting:true}),
 task('ex-t2','ex-shade',say('Rewrite the discussion','Skriv om diskussionen'),{due:on(9),status:'half-done'}),
 task('ex-t3','ex-shade',say('Send to all co-authors','Skicka till alla medförfattare'),inMonth(50)),
 task('ex-t4','ex-shade',say('Submit to a journal','Skicka till tidskrift'),inMonth(112)),
 task('ex-t5','ex-shade',say('Test another way to draw the neighbourhoods','Pröva en annan avgränsning av områdena'),{status:'suggested',notes:say('The draft says “robustness to be added” in section 5.','I utkastet står det ”robusthet läggs till” i avsnitt 5.')}),
 task('ex-t6','ex-warn',say('Answer reviewer 2','Svara granskare 2'),{due:on(17),deadline:true}),
 task('ex-t7','ex-sleep',say('Waiting for the ethics board to answer','Väntar på svar från etikprövningen'),{waiting:true}),
 task('ex-t8','ex-sleep',say('Recruit the last participants','Hitta de sista deltagarna'),{due:on(30)}),
 task('ex-t9','ex-sleep',say('Describe how the diaries are coded','Beskriv hur dagböckerna kodas'),{status:'suggested',notes:say('The method section is empty after the first paragraph.','Metodavsnittet är tomt efter första stycket.')}),
 task('ex-t10','',say('Book a meeting with my supervisor','Boka ett möte med handledaren'),{due:on(5)}),
 task('ex-t11','',say('Text for the mid-term review','Text till halvtidsseminariet'),inMonth(80)),
 {id:'ex-ghent',description:say('A yearly meeting for research on heat, water and greenery in cities. Three days of talks and posters, with city planners among the audience.','Ett årligt möte för forskning om värme, vatten och grönska i städer. Tre dagar med föredrag och affischer, och med stadsplanerare i publiken.'),kind:'conference',title:say('City Climate Days, Ghent','Stadsklimatdagarna, Gent'),country:say('Belgium','Belgien'),status:'to-apply',paper:'ex-shade',opens:on(-20),due:on(34),decision:on(76),start:on(182),end:on(185),certainty:'confirmed',
  notes:say('Why: one session is about shade and fair cities.\nWho can apply: anyone, with a lower fee for PhD students.\nCosts: 240 euros, travel not included.\nNeeded: an abstract of 300 words.\n','Varför: en session handlar om skugga och rättvisa städer.\nVem kan söka: alla, med lägre avgift för doktorander.\nKostnad: 240 euro, resan ingår inte.\nKrav: abstract på 300 ord.\n')+checked},
 task('ex-t12','',say('Write the abstract for Ghent','Skriv abstract till Gent'),{due:on(24),related:['ex-ghent']}),
 task('ex-t13','',say('Book the train to Ghent','Boka tåget till Gent'),{related:['ex-ghent'],after:'ex-ghent',outcome:'yes'}),
 {id:'ex-travel',description:say('A small foundation that pays for travel to conferences where PhD students present their own work.','En liten stiftelse som betalar resor till konferenser där doktorander presenterar egen forskning.'),kind:'grant',title:say('Norrby travel grant','Norrbystiftelsens resestipendium'),status:'interested',paper:'ex-shade',related:['ex-ghent'],opens:on(20),due:on(62),decision:on(140),certainty:'confirmed',
  notes:say('Why: pays for trips to conferences where you present.\nWho can apply: PhD students in their second year or later.\nCovers: up to 1,200 euros for travel and hotel, not the fee.\nNeeded: an abstract that has been sent in. It does not have to be accepted yet.\n','Varför: betalar resor till konferenser där du presenterar.\nVem kan söka: doktorander från och med andra året.\nTäcker: högst 12 000 kronor för resa och hotell, inte avgiften.\nKrav: ett inskickat abstract. Det behöver inte vara antaget än.\n')+checked},
 {id:'ex-tampere',description:say('A symposium on how the places where people live affect their health, with one session at a time.','Ett symposium om hur platsen där människor bor påverkar hälsan, med en session i taget.'),kind:'conference',title:say('Symposium on Health and Place, Tampere','Symposium om hälsa och plats, Tammerfors'),country:'Finland',status:'applied',paper:'ex-warn',due:on(-15),decision:on(28),start:on(150),end:on(152),certainty:'confirmed',notes:checked},
 {id:'ex-bologna',description:say('A course of ten days in methods for data with a place, with lectures in the morning and work on your own data after lunch.','En kurs på tio dagar i metoder för data med en plats, med föreläsningar på morgonen och arbete med egna data efter lunch.'),kind:'school',title:say('Summer school in spatial statistics, Bologna','Sommarskola i rumslig statistik, Bologna'),country:say('Italy','Italien'),status:'interested',opens:on(12),due:on(70),decision:on(105),start:on(228),end:on(238),certainty:'confirmed',
  notes:say('Why: covers the models you use for the neighbourhoods.\nWho can apply: PhD students in any field.\nCosts: 600 euros with housing.\n','Varför: tar upp modellerna som du använder för områdena.\nVem kan söka: doktorander i alla ämnen.\nKostnad: 600 euro med boende.\n')+checked},
 {id:'ex-field',kind:'grant',title:say('Brage Society fieldwork grant','Bragesällskapets fältstipendium'),status:'undecided',opens:on(-6),due:on(21),decision:on(88),certainty:'confirmed',
  notes:say('Why: could pay for the last interviews in the diary study.\nCovers: up to 2,000 euros.\n','Varför: kan betala de sista intervjuerna i dagboksstudien.\nTäcker: högst 20 000 kronor.\n')+checked},
 {id:'ex-lisbon',kind:'conference',title:'Urban Health Forum, '+say('Lisbon','Lissabon'),country:'Portugal',status:'undecided',proposed:{due:{value:on(59),why:say('This year’s call is out, with a later deadline.','Årets utlysning är ute, med en senare deadline.')},certainty:{value:'confirmed',why:''}},due:on(52),start:on(205),end:on(207),certainty:say('Date from last year','Datum från förra året'),notes:say('Why: a track on older people and heat. This year’s call has not been published.','Varför: ett spår om äldre och värme. Årets utlysning är inte ute.')},
 {id:'ex-stay',kind:'grant',title:say('Almqvist Fund, research stay abroad','Almqvistfonden, utlandsvistelse'),status:'undecided',opens:on(40),due:on(98),decision:on(160),certainty:'confirmed',notes:say('Why: pays for one to three months at another university.\nNeeded: an invitation from the host.\n','Varför: betalar en till tre månader vid ett annat lärosäte.\nKrav: en inbjudan från värden.\n')+checked},
 {id:'ex-groningen',kind:'school',title:say('Autumn school in causal methods, Groningen','Höstskola i kausala metoder, Groningen'),country:say('The Netherlands','Nederländerna'),status:'undecided',due:on(120),start:on(262),end:on(267),certainty:'check-terms',notes:say('Why: the method in the article on heat warnings.\nTo check: if students from abroad can apply for the lower fee.','Varför: metoden i artikeln om värmevarningar.\nAtt kolla upp: om utländska doktorander kan få den lägre avgiften.')},
 {id:'ex-oslo',kind:'conference',title:say('Winter Meeting on Weather Data, Oslo','Vintermöte om väderdata, Oslo'),country:say('Norway','Norge'),status:'declined',due:on(15),start:on(60),end:on(61),certainty:'confirmed'},
 ];
}
