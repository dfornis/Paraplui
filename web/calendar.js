'use strict';
/* Dates in Calendar on the Mac. The window of the app keeps a calendar of its own up to date with what is chosen here.
   It goes one way, and in a browser there is no such window and nothing to choose. */
const calendarParts=[['deadlines',tr('Deadlines and answers')],['trips',tr('Conferences and summer schools')],['dated',tr('To do')]];
let inCalendar={},told='',telling=0;
try{inCalendar=JSON.parse(localStorage.getItem('phd-calendar')||'{}')||{}}catch{}
const calendarApp=()=>window.webkit?.messageHandlers?.calendar;
const calendarTicks=()=>calendarApp()?`<h4>${tr('Calendar')}</h4><p class="soft">${tr('Puts what you have decided on in the Calendar app.')}</p>${calendarParts.map(([key,name])=>`<label><input type="checkbox" data-calendar="${key}" ${inCalendar[key]?'checked':''}>${name}</label>`).join('')}`:'';
function calendarEvents(){
 const list=[],add=(r,what,title,start,end=start)=>{if(start>=addDays(-365)&&start<=addDays(700))list.push({key:r.id+'-'+what,title,start,end:end&&end>=start?end:start})};
 if(inCalendar.deadlines){
   for(const r of db.filter(r=>opp(r)&&active(r))){
     if(r.status==='to-apply'&&r.due)add(r,'due',(roughDate(r)?tr('c.')+' ':'')+eventName(r)+', '+tr('deadline'),r.due);
     if(r.status==='applied'&&r.decision)add(r,'decision',eventName(r)+', '+tr('answer'),r.decision);
   }
   for(const a of of('article'))for(const j of revisions(a))add(a,'revision',j.title,j.due);
 }
 if(inCalendar.trips)for(const r of db.filter(r=>opp(r)&&active(r)&&['to-attend','accepted'].includes(r.status)&&r.start))add(r,'trip',r.title,r.start,r.end||r.start);
 for(const t of openTasks(db.filter(r=>r.kind==='task'&&r.due&&!r.month&&(inCalendar.dated||r.deadline&&inCalendar.deadlines))))add(t,'task',t.title,t.due);
 return list;
}
// Sent a moment after the last change, and only when something in it is new.
function tellCalendar(){
 if(!calendarApp()||example||!Object.values(inCalendar).some(Boolean))return;
 clearTimeout(telling);telling=setTimeout(()=>sendCalendar().catch(()=>{}),1500);
}
async function sendCalendar(){
 const events=calendarEvents(),text=JSON.stringify(events);
 if(text===told)return 'ok';
 const answer=await calendarApp().postMessage(events);
 if(answer==='ok')told=text;
 return answer;
}
async function chooseCalendar(key,on){
 const before={...inCalendar};
 inCalendar={...inCalendar,[key]:on};clearTimeout(telling);
 let answer='failed';
 try{answer=await sendCalendar()}catch{}
 // What is turned off stays off here, also when Calendar cannot be reached.
 if(answer!=='ok'&&on)inCalendar=before;
 try{localStorage.setItem('phd-calendar',JSON.stringify(inCalendar))}catch{}
 render();
 toast(answer==='ok'?tr(Object.values(inCalendar).some(Boolean)?'The calendar Paraplui is up to date.':'The dates are gone from Calendar.'):answer==='denied'?tr('Paraplui may not use Calendar. Allow it in System Settings, under Privacy & Security and Calendars.'):tr('Calendar could not be changed. Try again.'));
}
