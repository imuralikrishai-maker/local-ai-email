const $=s=>document.querySelector(s), e=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'), page=$('section'),dialog=$('dialog'),content=$('#content'),input=$('input')
let s,view='Daily briefing',selected=new Set(),generation=0
const icons=['M3 12h18M5 16h14M8 20h8M7 12a5 5 0 1 1 10 0M12 2v2M3 5l2 2M21 5l-2 2','M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z','M20 11v10H3V4h12M8 11l4 4 10-12','M3 5h18v14H3zM3 5l9 8 9-8','M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M1 21a7 7 0 0 1 14 0M16 5q7 4 0 7M17 15q5 1 5 6','M3 3h16v17H3zM7 8h8M7 12h8M7 16h5','M2 7h20v4H2zM4 11v10h16V11M10 15h4','M12 2v12M7 9l5 5 5-5M4 15v6h16v-6']
const views=['Daily briefing','Priority inbox','Tasks','Unified inbox','Senders','Newsletters','Cleanup','Accounts']
const btn=(a,t,c='')=>`<button class="${c}" data-a="${e(a)}">${t}</button>`
async function api(op,opts={}){
 const r=await fetch('/api',{method:'POST',headers:{'X-Daymail':'1'},body:JSON.stringify({op,revision:s?.revision,account:s?.account,...opts})})
 const data=await r.json();if(data.error)throw Error(data.error);return data
}
window.onunhandledrejection=ev=>{(dialog.open?content:$('#notice')).append(ev.reason.message||'Check the local server.')}
function popup(title,body){content.innerHTML='<h2>'+e(title)+'</h2>'+body;dialog.showModal()}
$('#close').onclick=()=>dialog.close()
function info(){
 $('#mode').textContent=s.mode==='Sample'?'Sample mode':'Read only'
 $('#connect').textContent=s.saved.length||s.legacy?(s.account?'Sync mailbox':'Sync all'):'Add account'
 $('#connect').disabled=s.busy
 $('#status').textContent=[s.status,!s.ready?'Model offline':s.count?s.count+' local jobs pending':''].filter(Boolean).join(' · ')
 $('.foot').innerHTML=(s.ready?'🟢 Local AI ready':'○ AI offline')+'<br>Qwen 3.5 · 4B &nbsp; / &nbsp; 4K<br>Read-only access'
}
let refreshId=0
$('#manage').onclick=()=>go(views[7])
$('#filter').onchange=ev=>refresh(ev.target.value,view===views[7]?views[3]:view)
async function refresh(account='',next=views[3]){
 const id=++refreshId
 const data=await api('state',{account})
 if(id!==refreshId)return
 s=data;info()
 const filter=$('#filter')
 filter.replaceChildren(new Option('All inboxes · '+s.choices.reduce((n,a)=>n+a.count,0),''),
 ...s.choices.map(a=>new Option(a.provider+' · '+a.address+' ('+a.count+')',a.id)))
 filter.value=s.account;filter.disabled=s.busy
 selected=new Set(s.approved);go(next)
 if(s.busy)setTimeout(()=>{if(id===refreshId)refresh(account,next)},1500)
}
function list(items,clean=false){
 return '<div class=box>'+ (items.map(x=>{
 const name=x.sender.split('<')[0].replaceAll('"','').trim()||x.sender
 const time=new Date(x.ts*1000), today=time.toDateString()===new Date().toDateString()
 return `<div class=row>${clean?`<input class=check aria-label="Select ${e(x.subject)}" type=checkbox value="${x.id}" ${selected.has(x.id)?'checked':''}>`:`<span class=dot>${x.unread?'●':''}</span>`}
 <span class=avatar style="background:${['#f6d8bc','#dce9df','#dedff1','#f2e3be'][s.rows.indexOf(x)%4]}">${e(name.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase())}</span>
 <span class="sender clip">${e(name)}</span><button class=grow style="text-align:left;padding:0" data-a="mail${x.id}"><span class="mobile muted clip">${e(name)}</span><strong class=clip>${e(x.subject)}</strong><span class="clip muted">${e(x.body)}</span><span class="origin clip ${x.provider==='Outlook'?'ms':''}">${e(x.provider)} · ${e(x.address)}</span></button>
 ${x.due?'<span class=pill>'+e(x.due)+'</span>':''}<time>${today?time.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):time.toLocaleDateString([],{month:'short',day:'numeric'})}</time></div>`
 }).join('')||'<p style="padding:15px">No matching messages.</p>')+'</div>'
}
const hills=`<svg viewBox="0 0 380 200" preserveAspectRatio="none" aria-hidden="true"><circle cx="239" cy="93" r=" sixty" fill="#ee9964"/><path fill="#d6c59d" d="M0 200Q121 68 236 122T380 80V200"/><path fill="#88a391" d="M40 200Q118 162 229 138T380 37V200"/><path fill="#416e62" d="M99 200Q136 165 265 158T380 95V200"/><path fill="#214d44" d="M230 200Q351 174 380 137V200"/><path stroke="#274e43" stroke-width="2" fill="none" d="M90 60q10-3 16 6 4-11 15-11M137 37q7 0 11 5 4-8 13-8"/></svg>`.replace(' sixty','60')
function go(v){
 view=v;generation++;input.value='';$('#notice').textContent=''
 const all=s.rows,pri=all.filter(x=>x.priority),tasks=all.filter(x=>x.task),news=all.filter(x=>x.news)
 const sets=[pri,pri,tasks,all,all,news,news],i=views.indexOf(v)
 $('nav').innerHTML=views.map((t,j)=>btn(t,`<svg viewBox="0 0 24 24"><path d="${icons[j]}"/></svg>${t}`+([1,2,3,5].includes(j)?'<b>'+sets[j].length+'</b>':''),t===v?'on':'')).join('')
 $('.date').textContent=new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})
 $('h1').textContent=i===3&&s.account?'Inbox':v
 if(i===0)page.innerHTML=`<div class=hero>${hills}<small>Inbox overview</small><h2>${pri.length} priority · ${tasks.length} to do</h2><p>${all.filter(x=>x.unread).length} unread across ${all.length} recent messages</p>${btn('brief','✧ &nbsp; Generate briefing','primary')}</div><div class="flex between"><h2>Needs attention</h2>${btn(views[1],'View all →')}</div>`+list(pri.slice(0,5))
 else if(i===4||i===5)page.innerHTML=Object.entries(Object.groupBy(sets[i],x=>x.sender)).sort((a,b)=>b[1].length-a[1].length).map(([name,items])=>`<details class=box><summary style="cursor:pointer;padding:18px">${e(name)} · ${items.length}</summary>${list(items)}</details>`).join('')||'No senders yet.'
 else if(i===6)page.innerHTML='<p>Review newsletter candidates. Approval saves a checklist on this Mac. Make any mailbox changes in the original mailbox.</p>'+btn('all','Select all')+btn('none','Clear')+btn('review','Review selection','primary')+'<p id=approved>'+s.approved.length+' approved locally</p>'+list(news,true)
 else if(i===7)setup()
 else page.innerHTML='<div class=muted>'+(['','Based on requests, stars and Gmail importance.','Possible requests and date phrases. Confirm deadlines in the original message.','Up to 50 recent messages per mailbox · newest first'][i])+'</div>'+list(sets[i])
}
function setup(){
 page.innerHTML=`<p>Connect each address separately. Sync reads up to 50 recent inbox messages per account. Your local model sees only the selected inboxes.</p>
 ${s.saved.map(a=>`<div class="box flex wrap" style="padding:16px"><div class=grow>${e(a.provider)}<strong class=clip>${e(a.address)}</strong></div>${btn('sync:'+a.id,'Sync')}${btn('remove:'+a.id,'Disconnect')}</div>`).join('')}
 <div class=box style="padding:22px"><h3>Gmail</h3>
 <details ${s.configured?'':'open'}><summary>Google setup · ${s.configured?'Client found':'Client needed'}</summary><ol>
 <li>Enable the Gmail API in <a href="https://console.cloud.google.com/apis/library/gmail.googleapis.com" target="_blank" rel=noopener>Google Cloud</a>. Set up Branding and Audience. For external testing, add every Gmail address as a test user.</li>
 <li>Add gmail.readonly in Data Access. Under <a href="https://console.cloud.google.com/auth/clients" target="_blank" rel=noopener>Clients</a>, create a Desktop app and download its JSON.</li>
 <li>In Finder press ⇧⌘G and open <code>~/.daymail-starter/</code>. Move the file there as <code>credentials.json</code>. Reuse it for each Google address.</li></ol></details><br>
 ${btn('gmail','＋ Add Gmail','primary')}</div>
 <div class=box style="padding:22px"><h3>Outlook & Microsoft 365</h3>
 <details ${s.ms?'':'open'}><summary>Microsoft setup · ${s.ms?'Application ID saved':'Application ID needed'}</summary><ol>
 <li>In <a href="https://entra.microsoft.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade" target="_blank" rel=noopener>Microsoft Entra</a>, register an app supporting any organizational directory and personal Microsoft accounts.</li>
 <li>Under Authentication add the Mobile and desktop applications platform with redirect URI <code>http://localhost</code>. Enable public client flows. Use Microsoft Graph delegated permissions Mail.Read and User.Read. Work accounts may need administrator consent.</li>
 <li>Paste the Application (client) ID below. No client secret is needed.</li></ol>
 <div class="flex wrap"><input type=text id=msid maxlength=36 placeholder="Application (client) ID" aria-label="Microsoft application ID" style="padding:10px;width:min(350px,100%)">${btn('saveID','Save ID')}</div></details><br>
 ${btn('outlook','＋ Add Outlook','primary')}</div>
 <p>Read-only access. Tokens, AI results and approvals are stored in a private Mac folder without extra encryption. Disconnect removes the selected local sign-in and clears cached AI responses across accounts. Revoke remote access separately with your provider.</p>${btn('reset','Reset all local accounts')}</div>`
}
$('#connect').onclick=()=>s.saved.length||s.legacy?sync(null,s.account):go(views[7])
async function sync(provider,id){await api('sync',{provider,id});await refresh(provider?'':s.account,views[3])}
const link=x=>s.mode==='Sample'?'Sample message':x.provider==='Outlook'?(x.thread?`<a target="_blank" rel="noopener noreferrer" href="${e(x.thread)}">Open in Outlook ↗</a>`:'Open your Outlook inbox'):`<a target="_blank" rel="noopener noreferrer" href="https://mail.google.com/mail/u/?authuser=${encodeURIComponent(x.address)}#all/${encodeURIComponent(x.thread)}">Open in Gmail ↗</a>`
async function ai(op,opts){
 const {key}=await api(op,opts)
 for(;;){
 const result=await api('poll',{key})
 if(result.failed)throw Error('Local inference failed. Relaunch Daymail and try again.')
 if(result.answer)return result.answer
 await new Promise(r=>setTimeout(r,950))
 }
}
document.onchange=ev=>{if(ev.target.matches('.check'))selected[ev.target.checked?'add':'delete'](ev.target.value)}
document.onclick=async ev=>{
 const a=ev.target.closest('[data-a]')?.dataset.a
 if(!a)return
 if(views.includes(a))return go(a)
 if(a==='gmail'||a==='outlook')return sync(a==='gmail'?'Gmail':'Outlook')
 if(a==='saveID'){await api('msid',{value:$('#msid').value.trim()});return refresh(s.account,views[7])}
 if(a.startsWith('sync:'))return sync(null,a.slice(5))
 if(a.startsWith('remove:')&&confirm('Disconnect this account locally and clear all cached AI replies?')){await api('remove',{id:a.slice(7)});return refresh('',views[7])}
 if(a==='reset'&&confirm('Disconnect all mailboxes and clear results and approvals?')){await api('reset');return refresh()}
 if(a==='brief'||a.startsWith('draft')){
 const draft=a!=='brief'
 popup(draft?'Local draft':'Daily briefing','<p class=muted>AI suggestion · Verify details before use</p><div id=result>Working locally… You can close this window.</div>')
 const target=$('#result')
 const value=await ai(draft?'draft':'brief',{id:a.slice(5)})
 target.innerHTML=draft?'<textarea aria-label="Draft reply"></textarea>'+btn('copy','Copy reply','primary'):'<pre></pre>'
 if(draft)target.firstChild.value=value
 else target.firstChild.textContent=value.replace(/^\* +/gm,'• ').replaceAll('**','')
 }
 if(a==='copy'){await navigator.clipboard.writeText($('textarea').value);ev.target.textContent='Copied'}
 if(a.startsWith('mail')){
 const x=s.rows.find(x=>x.id===a.slice(4))
 popup(x.subject,`<p>${e(x.provider)} · ${e(x.address)}</p><p>${e(x.sender)}</p><time>${new Date(x.ts*1000).toLocaleString()}</time><pre>${e(x.body)}</pre><div class="flex wrap">${btn('draft'+x.id,'✧ Draft reply','primary')}${link(x)}</div>`)
 }
 if(a==='all'||a==='none')document.querySelectorAll('.check').forEach(c=>{if(c.checked!==(a==='all'))c.click()})
 if(a==='review')popup('Review cleanup',s.rows.filter(x=>selected.has(x.id)).map(x=>'<p>'+e(x.address)+' · '+e(x.subject)+' · '+link(x)+'</p>').join('')+'<p>Replace your local checklist with these '+selected.size+' messages? All mailboxes stay unchanged.</p>'+btn('approve','Approve locally','primary'))
 if(a==='approve'){await api('approve',{ids:[...selected]});s.approved=[...selected];dialog.close();go(view)}
}
input.oninput=()=>{
 const q=input.value.trim().toLowerCase()
 if(!q)return go(view)
 generation++;$('h1').textContent='Search results'
 page.innerHTML='Keyword matches · Press Enter for natural language search'+list(s.rows.filter(x=>[x.subject,x.sender,x.body].join(' ').toLowerCase().includes(q)))
}
$('form').onsubmit=async ev=>{
 ev.preventDefault()
 if(!input.value.trim())return input.focus()
 const g=++generation
 page.textContent='Searching locally with Qwen…'
 const ids=[]
 for(let offset=0;offset<s.rows.length;offset+=25){
 const out=await ai('search',{query:input.value,offset})
 if(g!==generation)return
 const batch=JSON.parse(out.match(/\[[\d,\s]*\]/)?.[0]||'[]')
 ids.push(...batch.filter(n=>n>=0&&n<25).map(n=>n+offset))
 }
 const q=input.value.toLowerCase()
 const terms=['money pay paying paid payment invoice bill receipt refund cost price','meeting meet calendar schedule appointment availability dates offsite','trip travel flight hotel booking vacation','deadline due urgent today tomorrow'].filter(group=>group.split(' ').some(w=>q.split(/\W+/).includes(w))).flatMap(group=>group.split(' '))
 const related=s.rows.filter((x,i)=>!ids.includes(i)&&terms.some(w=>(x.subject+' '+x.body).toLowerCase().split(/\W+/).includes(w)))
 page.innerHTML='AI matches from recent message excerpts'+list(s.rows.filter((x,i)=>ids.includes(i)))+(related.length?'Related keyword matches'+list(related):'')
}
refresh()
