// Run with node tests/languages.js. Every text of the interface has to exist in every language.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({});
vm.runInContext(fs.readFileSync('web/languages.js','utf8'),ctx);
const files=fs.readdirSync('web/languages');
for(const file of files)vm.runInContext(fs.readFileSync('web/languages/'+file,'utf8'),ctx);
const languages=vm.runInContext('languages',ctx),page=fs.readFileSync('web/index.html','utf8');
for(const file of files)assert.ok(page.includes('languages/'+file),file+' is missing in index.html');

// The texts inside tr(…) and count(…), also when one of two is chosen there.
const asked=new Set(['deadline','answer','starts']);
for(const file of fs.readdirSync('web').filter(f=>f.endsWith('.js')&&f!=='languages.js')){
 const code=fs.readFileSync('web/'+file,'utf8');
 for(const call of code.matchAll(/\b(?:tr|count)\(/g)){
   let depth=1,i=call.index+call[0].length;
   for(;depth;i++){
     if(code[i]==="'"){const end=code.indexOf("'",i+1);asked.add(code.slice(i+1,end));i=end}
     else if('([{'.includes(code[i]))depth++;
     else if(')]}'.includes(code[i]))depth--;
   }
 }
}
// Words in the same calls that are not shown to anyone.
const codes=['picked','plan','notes','numeric','long','https://','',',',', '];
for(const file of fs.readdirSync('organizer').filter(f=>['server.py','share.py','system.py','webname.py'].includes(f)))
 for(const m of fs.readFileSync('organizer/'+file,'utf8').matchAll(/(?:Problem\(|self\.error\(\d+, )"([^"]+)"/g))asked.add(m[1]);
const internal=[/^Invalid local host/,/^The request/,/^Send JSON/,/JSON/,/^Give the record/];
const holes=text=>(text.match(/\{\d\}/g)||[]).sort().join();
for(const [key,{name,words}] of Object.entries(languages)){
 for(const [text,translated] of Object.entries(words))assert.equal(holes(translated),holes(text),`${name}: ${text}`);
 if(key!=='en')assert.deepEqual([...asked].filter(t=>!codes.includes(t)&&!(t in words)&&!internal.some(r=>r.test(t))),[],'missing in '+name);
}
console.log('Languages OK: '+Object.values(languages).map(l=>l.name).join(', '));
