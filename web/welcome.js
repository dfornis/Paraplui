'use strict';
/* The first meeting with an empty plan: how to fill it with an LLM, and next to it the same
   fields as in the rest of the app. The steps can be read again from the settings. */
const planned=()=>db.some(active);
// It stays while the plan is being filled, until the person moves on or reloads.
let greeting=false,again=false;
const welcoming=()=>view==='plan'&&(greeting||!planned());

function welcomePage(){
 const papers=manual(of('article')),calls=byDate(db.filter(r=>opp(r)&&active(r))),tasks=openTasks(db.filter(r=>r.kind==='task'));
 const paper=r=>`<div class="line">${act(esc(r.title),'home',r.id,'text grow')}${choose(r,'stage',tr('Status'),Object.entries(stageNames),stageOf(r),'quietselect')}</div>`;
 const call=r=>`<div class="line">${act(esc(r.title),'panel',r.id,'text grow')}<time>${pretty(r.due)||span(r)}</time>${statusChoice(r)}</div>`;
 const task=r=>`<div class="line"><span class="grow">${esc(r.title)}</span><time>${pretty(r.due)}</time>${papers.length?choose(r,'paper',tr('Belongs to'),homes(),home(r),'quietselect'):''}</div>`;
 const steps=`<ol>
 <li><b>${tr('Open the folder')}</b>${tr('Open {0} as a project in Codex, Claude Code or Antigravity. It already has instructions for the plan. Choose a strong model with a high reasoning level.',`<span class="folder">${esc(folder)}</span>`)}${example?'':`<p class="with">${withLLM(tr('Help me get started with the plan.'))}</p>`}</li>
 <li><b>${tr('Describe your research')}</b>${tr('Tell it your field, topics and methods, your university and country, when you expect to finish and what your funding covers. The more you tell it, the better the first search can match your interests with actual grants and conferences. It saves what you say, and you can add more later.')}</li>
 <li><b>${tr('Add abstracts or parts of manuscripts')}</b>${tr('The point is to show the LLM what you are working on. Share only as much as you are comfortable with, but enough for it to understand the direction of your research. A few lines about each article will often do. Paste the text or put files in the folder my-plan/documents, say how far you have come, and ask it to add the articles.')}<small>${tr('What it reads is sent to the company behind the program: OpenAI for Codex, Anthropic for Claude Code and Google for Antigravity. In the settings you can choose if they may use it to improve their models.')}</small></li>
 <li><b>${tr('Search for conferences and grants')}</b>${tr('Ask it to search for conferences, summer schools and grants that suit you and your research. It also looks up when applications open, close and are answered. This can take a while.')}</li>
 <li><b>${tr('Look through the plan')}</b>${tr('See if the articles, tasks, conferences and grants look right. Change things yourself in the app, or tell the LLM what is wrong or missing.')}</li>
 <li><b>${tr('Make the app your own')}</b>${tr('You can change Paraplui however you like. Ask the LLM to add, change or remove features to suit the way you work. Your own content is kept apart from the code and is not affected.')}</li></ol>
 ${planned()?act(tr('Show the plan')+icon('next',13),'page','','btn solid'):''}`;
 const byHand=()=>`<details class="fold" data-fold="byhand" ${papers.length||calls.length||tasks.length?'open':''}><summary>${tr('Or add something yourself')}</summary>
 <section><h3>${tr('Article')}</h3>${papers.map(paper).join('')}
 <form id="newpaper" class="line">${icon('plus',13)}<input id="newpaper-title" name="title" placeholder="${esc(tr('Working title'))}" aria-label="${esc(tr('New article'))}" autocomplete="off"></form></section>
 <section><h3>${tr('Conference, summer school or grant')}</h3>${calls.map(call).join('')}
 <form id="quickadd" class="line">${icon('plus',13)}<input id="quickadd-title" name="title" placeholder="${esc(tr('Link or name'))}" aria-label="${esc(tr('Link or name'))}" autocomplete="off"><select name="kind" class="quietselect" aria-label="${esc(tr('Type'))}">${['conference','school','grant'].map(k=>opt(k,types[k],'')).join('')}</select><label>${tr('Deadline')} <input type="date" name="due"></label></form></section>
 <section><h3>${tr('Task')}</h3>${tasks.map(task).join('')}${newTask('common')}</section></details>`;
 return `<div class="welcome"><h1>${tr('Set up your plan with an LLM')}</h1>
 <p class="soft">${tr('Paraplui keeps your articles, conferences, grants and deadlines on one timeline. You tell an LLM what you are working on. It searches for you and fills in the plan, and you decide what stays. Take one step at a time, or write steps 2 to 4 in the same message.')}</p>
 <div class="two"><div>${steps}</div><aside><h2>${tr('See what it can look like')}</h2><p>${tr('A made-up PhD student with five articles, and the conferences and grants that the LLM has found. You can click and change everything.')}</p>${act(tr('Open the example plan')+icon('next',13),'example','','btn')}${again?'':byHand()}</aside></div></div>`;
}
