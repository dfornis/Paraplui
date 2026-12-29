'use strict';
/* The words of the interface. English is written in the code, and every other language is a file
   in languages/ with the English text to the left. {0} and {1} are filled in, and may trade places. */
const languages={en:{name:'English',locale:'en-GB',today:['today'],tomorrow:['tomorrow'],on:['on','by','this'],
 // "In February" is a whole month, and a task that begins like this lies with someone else.
 during:['in','during','by'],waiting:['waiting for','awaiting'],why:['why:'],
 // "Every Friday" is not one plain day, and "Chapter 3/4" is a place in a text.
 // The words around a date that say nothing without it, parts of a month, and time counted from today.
 trail:['by','before','on','due','the','latest'],partOf:['at the beginning of','in the beginning of','in the end of','in the middle of','at the end of','by the end of','early in','late in','mid','early','late'],
 weeks:['week','wk'],drafts:['draft','paper','manuscript','version','model','code','data','dataset'],nextOne:['next'],nextWeek:['next week'],
 ahead:['in','within'],units:{day:['day','days'],week:['week','weeks'],month:['month','months']},numbers:['one','two','three','four','five','six','seven','eight','nine','ten'],clock:['at','kl','kl.'],
 notOne:['every','next','last','until','till','from','and'],
 places:['chapter','ch.','table','tab.','figure','fig.','section','sec.','part','step','page','p.','no.','number','version','v.','round','article','paper','task','model','appendix','equation','eq.'],words:{'Accepted (article)':'Accepted'}}};
let language='en';
function chooseLanguage(){
 let kept='';
 try{kept=localStorage.getItem('phd-language')||''}catch{}
 const own=typeof navigator==='undefined'?[]:navigator.languages||[];
 language=[kept,...own.map(l=>l.slice(0,2).toLowerCase())].find(l=>languages[l])||'en';
 if(typeof document!=='undefined'&&document.documentElement)document.documentElement.lang=language;
}
const speech=()=>languages[language];
const tr=(text,...values)=>(speech().words[text]??text).replace(/\{(\d)\}/g,(m,i)=>values[i]??m);
const count=(n,one,many)=>tr(n===1?one:many,n);
