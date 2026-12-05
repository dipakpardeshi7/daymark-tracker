/* Daymark stores one plain JSON document locally. Optional cloud sync uses Supabase Auth and RLS. */
const STORAGE_KEY = 'daymark-v1';
const CLOUD = { url: '', anonKey: '' }; // Fill in after creating the private Supabase project.
const $ = (selector) => document.querySelector(selector);
const today = () => dateKey(new Date());
const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const parseDate = (key) => { const [y,m,d] = key.split('-').map(Number); return new Date(y,m-1,d); };
const addDays = (key,n) => { const date=parseDate(key); date.setDate(date.getDate()+n); return dateKey(date); };
const prettyDate = (key, options={month:'short',day:'numeric',year:'numeric'}) => parseDate(key).toLocaleDateString(undefined,options);
const escapeHtml = (value='') => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const id = () => crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
const blank = () => ({goals:[],tasks:[],templates:[],categories:[],deleted:{}});
let data;
try { data = {...blank(),...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')}; } catch { data=blank(); }
let page='dashboard', selectedDate=today(), pendingRange='all', pendingGoal='', pendingPriority='', auth=null, editing=null, reporting=null, syncTimer, syncInFlight;
const touch = (item) => { item.updatedAt=new Date().toISOString(); return item; };
const goalById = (goalId) => data.goals.find(g=>g.id===goalId);
const goalName = (goalId) => goalById(goalId)?.title || 'No goal';
const completed = (task) => Boolean(task.completedAt);
const taskDate = (task) => task.date;
const dateTasks = (key) => data.tasks.filter(t=>t.date===key).sort((a,b)=>Number(completed(a))-Number(completed(b)) || priorityValue(b.priority)-priorityValue(a.priority));
const priorityValue = (p) => ({High:3,Medium:2,Low:1}[p]||0);
const percent = (tasks) => tasks.length ? Math.round(tasks.filter(completed).length/tasks.length*100) : 0;
const hours = (tasks) => tasks.reduce((n,t)=>n+Number(t.report?.hours || 0),0);
const formatHours = (n) => `${Number(n.toFixed(2))}h`;
const formatDuration = (minutes) => { const total=Math.max(0,Number(minutes)||0); const h=Math.floor(total/60), m=total%60; return `${h?h+'h':''}${h&&m?' ':''}${m||!h?m+'m':''}`; };
const option = (value,label,current) => `<option value="${escapeHtml(value)}" ${value===current?'selected':''}>${escapeHtml(label)}</option>`;
const goalOptions = (current='',allLabel='No goal') => option('',allLabel,current)+data.goals.map(g=>option(g.id,g.title,current)).join('');
const taskCategory = (task) => task.category || (task.kind==='learning'?'Learning':'General');
const taskCategories = () => [...new Set(['General','Learning',...(data.categories||[]),...data.tasks.map(taskCategory),...data.templates.map(taskCategory)])];
const taskCategoryOptions = (current) => taskCategories().map(category=>option(category,category==='Learning'?'Learning — report required':category,current)).join('')+option('__new__','+ Add new category','');

function save() {
  localStorage.setItem(STORAGE_KEY,JSON.stringify(data));
  $('#sync-status').textContent = auth ? 'Syncing…' : 'Saved on this device';
  if(auth && CLOUD.url) { clearTimeout(syncTimer); syncTimer=setTimeout(syncCloud,600); }
}
function recurrenceApplies(template,key) {
  if(key<template.start || (template.end && key>template.end)) return false;
  if((template.skippedDates||[]).includes(key)) return false;
  const day=parseDate(key).getDay();
  if(template.frequency==='daily') return true;
  if(template.frequency==='weekly') return (template.days||[]).includes(day);
  if(template.frequency==='custom') return Math.round((parseDate(key)-parseDate(template.start))/86400000)%Math.max(1,Number(template.interval)||1)===0;
  return false;
}
function materialize(until=today()) {
  let changed=false;
  for(const template of data.templates) {
    let key=template.start, limit=0;
    while(key<=until && limit++<3660) {
      if(recurrenceApplies(template,key) && !data.tasks.some(t=>t.templateId===template.id && t.date===key)) {
        data.tasks.push(touch({id:`${template.id}:${key}`,templateId:template.id,title:template.title,description:template.description,goalId:template.goalId,date:key,minutes:template.minutes,kind:template.kind,category:taskCategory(template),priority:template.priority,completedAt:null,report:null})); changed=true;
      }
      key=addDays(key,1);
    }
  }
  if(changed) save();
}
function setPage(next) {
  page=next;
  document.querySelectorAll('[data-page]').forEach(button=>button.classList.toggle('active',button.dataset.page===page));
  $('.main-content').classList.toggle('study-mode',page==='study');
  const names={dashboard:'Dashboard',goals:'My Goals',tasks:'Daily Tasks',pending:'Pending Tasks',calendar:'Calendar',progress:'My Progress',study:'Study'};
  $('#page-title').textContent=names[page];
  $('#page-subtitle').textContent=page==='dashboard'?new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'}):({goals:'Keep your bigger goals in view',tasks:'Plan the work that moves you forward',pending:'Pick up where you left off',calendar:'Browse your work, day by day',progress:'A clear view of your learning',study:'Subjects, topics, and exercises'}[page]);
  $('#header-add').hidden=page==='goals'||page==='study';
  if(page!=='study') materialize(page==='calendar'||page==='tasks'?selectedDate:today());
  render();
}
function stat(label,value,note,icon='◈') { return `<div class="card stat-card"><span class="stat-icon">${icon}</span><div class="stat-label">${label}</div><div class="stat-value">${value}</div><div class="stat-note">${note}</div></div>`; }
function empty(title,body,action='') { return `<div class="empty"><strong>${title}</strong>${body}${action?`<div style="margin-top:16px">${action}</div>`:''}</div>`; }
function taskRow(t) {
  const overdue=!completed(t)&&t.date<today()?Math.round((parseDate(today())-parseDate(t.date))/86400000):0;
  return `<div class="list-row"><div class="row-main"><input class="check" type="checkbox" data-complete="${t.id}" ${completed(t)?'checked':''} aria-label="${completed(t)?'Reopen':'Complete'} ${escapeHtml(t.title)}"><div><h3>${escapeHtml(t.title)} ${t.templateId?'<span class="badge">↻ Recurring</span>':''}</h3><p>${escapeHtml(goalName(t.goalId))} · ${prettyDate(t.date)} · ${formatDuration(t.minutes)}${overdue?` · <span style="color:#c44a55">${overdue} day${overdue===1?'':'s'} overdue</span>`:''}</p></div></div><div class="row-actions"><span class="badge ${(t.priority||'Medium').toLowerCase()}">${escapeHtml(t.priority||'Medium')}</span><span class="badge">${escapeHtml(taskCategory(t))}</span><button class="text-button" data-edit-task="${t.id}">Edit</button><button class="text-button" data-delete-task="${t.id}" aria-label="Delete task">×</button></div></div>`;
}
function taskList(tasks,emptyText='No tasks for this date.',action='') { return tasks.length?`<div class="card panel list">${tasks.map(taskRow).join('')}</div>`:empty('All clear',emptyText,action); }
function dashboard() {
  const tasks=dateTasks(today()), done=tasks.filter(completed).length, active=data.goals.filter(g=>g.status==='Active');
  const completion=percent(tasks), planned=tasks.reduce((sum,task)=>sum+(Number(task.minutes)||0),0);
  const summary=tasks.length?`${tasks.length-done} task${tasks.length-done===1?'':'s'} left today. Keep your momentum going.`:'Add your first task and build your momentum.';
  return `<section class="orbit-hero"><div class="orbit-hero-copy"><span class="orbit-kicker">✦ YOUR DAILY MOMENTUM</span><h2>Your day, in focus.</h2><p>${summary}</p></div><div class="orbit-ring" style="--progress:${completion}%" role="img" aria-label="${completion}% of today’s tasks complete"><div><strong>${completion}%</strong><span>complete</span></div></div></section><div class="stats-grid orbit-dashboard-stats">${stat('Tasks today',tasks.length,`${done} completed · ${tasks.length-done} pending`,'☑')}${stat('Focus time planned',formatDuration(planned),'Across today’s tasks','◴')}${stat('Goals in motion',active.length,'Active goals','◎')}</div><div class="layout-two"><section><div class="section-heading"><h2>Today’s focus</h2><button class="text-button" data-go="tasks">View all</button></div>${taskList(tasks,'Add your first task to get started.',`<button class="button primary small" data-new-task>+ New task</button>`)}</section><section><div class="section-heading"><h2>Active goals</h2><button class="text-button" data-go="goals">View all</button></div><div class="card panel list">${active.length?active.slice(0,4).map(g=>`<div class="list-row"><div class="row-main"><span class="badge active">◎</span><div><h3>${escapeHtml(g.title)}</h3><p>${escapeHtml(g.category||'Personal')} · Target ${prettyDate(g.target)}</p></div></div><span class="badge ${(g.priority||'Medium').toLowerCase()}">${escapeHtml(g.priority||'Medium')}</span></div>`).join(''):empty('No active goals','Create a goal to guide your daily tasks.',`<button class="button primary small" data-new-goal>+ New goal</button>`)}</div></section></div>`;
}
function goalsPage() { return `<div class="section-heading" style="margin-top:0"><h2>${data.goals.length} goal${data.goals.length===1?'':'s'}</h2><button class="button primary" data-new-goal>+ New goal</button></div>${data.goals.length?`<div class="goal-grid">${data.goals.map(g=>`<article class="card goal-card"><span class="badge ${g.status==='Completed'?'completed':g.status==='On Hold'?'hold':'active'}">${escapeHtml(g.status)}</span> <span class="badge ${(g.priority||'Medium').toLowerCase()}">${escapeHtml(g.priority||'Medium')} priority</span><h3>${escapeHtml(g.title)}</h3><p>${escapeHtml(g.description||'No description')}</p><footer><small>${escapeHtml(g.category||'Personal')} · ${prettyDate(g.start)}–${prettyDate(g.target)}</small><div class="row-actions"><button class="text-button" data-edit-goal="${g.id}">Edit</button><button class="text-button" data-delete-goal="${g.id}">Delete</button></div></footer></article>`).join('')}</div>`:empty('Your goals start here','Add a goal and connect tasks to it.',`<button class="button primary small" data-new-goal>+ New goal</button>`)}`; }
function dateToolbar() { return `<div class="toolbar"><div class="date-controls"><button class="button secondary small" data-shift-date="-1" aria-label="Previous day">←</button><strong>${prettyDate(selectedDate,{weekday:'short',month:'short',day:'numeric',year:'numeric'})}</strong><button class="button secondary small" data-shift-date="1" aria-label="Next day">→</button></div><input type="date" id="date-picker" value="${selectedDate}" aria-label="Select date"><button class="button secondary small" data-today>Today</button></div>`; }
function tasksPage() { return `${dateToolbar()}<div class="section-heading"><h2>Tasks for this day</h2><button class="button primary small" data-new-task>+ New task</button></div>${taskList(dateTasks(selectedDate))}${data.templates.length?`<div class="section-heading"><h2>Recurring schedules</h2></div><div class="card panel list">${data.templates.map(t=>`<div class="list-row"><div class="row-main"><div><h3>${escapeHtml(t.title)}</h3><p>${t.frequency==='daily'?'Every day':t.frequency==='weekly'?'Selected weekdays':`Every ${t.interval} days`} from ${prettyDate(t.start)}</p></div></div><button class="text-button" data-delete-template="${t.id}">Stop schedule</button></div>`).join('')}</div>`:''}`; }
function pendingPage() {
  const now=today(), yesterday=addDays(now,-1), startWeek=addDays(now,-parseDate(now).getDay());
  const pending=data.tasks.filter(t=>!completed(t)).filter(t=>pendingRange==='today'?t.date===now:pendingRange==='yesterday'?t.date===yesterday:pendingRange==='week'?t.date>=startWeek&&t.date<=addDays(startWeek,6):true).filter(t=>!pendingGoal||t.goalId===pendingGoal).filter(t=>!pendingPriority||t.priority===pendingPriority).sort((a,b)=>a.date.localeCompare(b.date)||priorityValue(b.priority)-priorityValue(a.priority));
  return `<div class="filters">${[['today','Today'],['yesterday','Yesterday'],['week','This week'],['all','All pending']].map(([value,label])=>`<button class="filter-chip ${pendingRange===value?'active':''}" data-range="${value}">${label}</button>`).join('')}</div><div class="toolbar"><select id="pending-goal" aria-label="Filter by goal">${goalOptions(pendingGoal,'All goals')}</select><select id="pending-priority" aria-label="Filter by priority">${option('','All priorities',pendingPriority)}${['High','Medium','Low'].map(p=>option(p,p,pendingPriority)).join('')}</select></div><div class="section-heading"><h2>${pending.length} pending task${pending.length===1?'':'s'}</h2></div>${taskList(pending,'Nothing pending in this view.')}`;
}
function reportCard(t) { const r=t.report; return `<article class="card report-card"><h4>${escapeHtml(t.title)} <span class="badge">${formatHours(Number(r.hours))}</span></h4><p><strong>Learned:</strong> ${escapeHtml(r.learned)}</p><p><strong>Topics:</strong> ${escapeHtml(r.topics)}</p>${r.exercises?`<p><strong>Practice:</strong> ${escapeHtml(r.exercises)}</p>`:''}${r.difficulties?`<p><strong>Difficulties:</strong> ${escapeHtml(r.difficulties)}</p>`:''}${r.tomorrow?`<p><strong>Next:</strong> ${escapeHtml(r.tomorrow)}</p>`:''}</article>`; }
function calendarPage() { const tasks=dateTasks(selectedDate), reports=tasks.filter(t=>t.report); return `${dateToolbar()}<div class="stats-grid">${stat('Tasks',tasks.length,'Planned','☑')}${stat('Completed',tasks.filter(completed).length,'Finished','✓')}${stat('Pending',tasks.filter(t=>!completed(t)).length,'Remaining','◷')}${stat('Learning reports',reports.length,'Submitted','▤')}</div><div class="section-heading"><h2>Tasks</h2></div>${taskList(tasks)}<div class="section-heading"><h2>Learning reports</h2></div>${reports.length?reports.map(reportCard).join(''):empty('No reports','Completed learning tasks will appear here.')}`; }
function progressPage() {
  const now=today(), weekStart=addDays(now,-parseDate(now).getDay()), monthStart=now.slice(0,7)+'-01', learned=data.tasks.filter(t=>t.report), daily=learned.filter(t=>t.date===now), weekly=learned.filter(t=>t.date>=weekStart&&t.date<=now), monthly=learned.filter(t=>t.date>=monthStart&&t.date<=now), days=Array.from({length:7},(_,i)=>addDays(now,i-6));
  const max=Math.max(1,...days.map(d=>hours(learned.filter(t=>t.date===d))));
  const reportDates=[...new Set(learned.map(t=>t.date))].sort().reverse();
  return `<div class="stats-grid">${stat('Goals completed',data.goals.filter(g=>g.status==='Completed').length,'All time','◎')}${stat('Tasks completed',data.tasks.filter(completed).length,'All time','✓')}${stat('Total study time',formatHours(hours(learned)),'Logged in reports','◴')}${stat('Today’s completion',`${percent(dateTasks(now))}%`,'Planned tasks','↗')}</div><div class="layout-two"><section><div class="section-heading"><h2>Study hours</h2></div><div class="card panel"><div class="stats-grid" style="grid-template-columns:repeat(3,1fr)">${[['Today',daily],['This week',weekly],['This month',monthly]].map(([label,items])=>`<div><div class="stat-label">${label}</div><div class="stat-value" style="font-size:1.35rem">${formatHours(hours(items))}</div></div>`).join('')}</div><h3 style="margin-top:26px">Last 7 days</h3><div class="chart-bars">${days.map(d=>`<div class="bar-col"><div class="bar" style="height:${Math.max(2,hours(learned.filter(t=>t.date===d))/max*115)}px" title="${prettyDate(d)}: ${formatHours(hours(learned.filter(t=>t.date===d)))}"></div>${prettyDate(d,{weekday:'short'})}</div>`).join('')}</div></div></section><section><div class="section-heading"><h2>Learning history</h2></div>${reportDates.length?reportDates.map(d=>`<h3 style="font-size:.85rem;color:#65738c;margin:14px 0 0">${prettyDate(d)}</h3>${learned.filter(t=>t.date===d).map(reportCard).join('')}`).join(''):empty('No learning history yet','Complete a learning task and submit its report.')}</section></div>`;
}
function render() { $('#content').innerHTML=page==='study'?'<iframe id="study-frame" class="study-frame" title="Study subjects and exercises" src="study/index.html?embedded=1&v=2" loading="eager"></iframe>':({dashboard,goals:goalsPage,tasks:tasksPage,pending:pendingPage,calendar:calendarPage,progress:progressPage}[page])(); }

function openEditor(type,item=null) {
  editing={type,id:item?.id||null};
  $('#editor-kicker').textContent=type==='goal'?'GOAL MANAGEMENT':'DAILY PLANNING';
  $('#editor-title').textContent=`${item?'Edit':'New'} ${type}`;
  $('#editor-save').textContent=item?'Save changes':`Create ${type}`;
  if(type==='goal') $('#editor-fields').innerHTML=`<div class="form-grid"><label class="wide">Goal title<input name="title" required maxlength="120" value="${escapeHtml(item?.title||'')}"></label><label class="wide">Description<textarea name="description">${escapeHtml(item?.description||'')}</textarea></label><label>Start date<input name="start" type="date" required value="${item?.start||today()}"></label><label>Target completion date<input name="target" type="date" required value="${item?.target||today()}"></label><label>Category<input name="category" maxlength="60" placeholder="AI Learning" value="${escapeHtml(item?.category||'')}"></label><label>Status<select name="status">${['Active','Completed','On Hold'].map(s=>option(s,s,item?.status||'Active')).join('')}</select></label><label>Priority<select name="priority">${['High','Medium','Low'].map(p=>option(p,p,item?.priority||'Medium')).join('')}</select></label></div>`;
  else $('#editor-fields').innerHTML=`<div class="form-grid"><label class="wide">Task title<input name="title" required maxlength="120" value="${escapeHtml(item?.title||'')}"></label><label class="wide">Description<textarea name="description">${escapeHtml(item?.description||'')}</textarea></label><label>Associated goal<select name="goalId">${goalOptions(item?.goalId)}</select></label><label>Task date<input name="date" type="date" required value="${item?.date||selectedDate}"></label><div class="time-fields"><label>Estimated hours<input name="estimateHours" type="number" min="0" max="24" step="1" required value="${Math.floor((Number(item?.minutes??60))/60)}"></label><label>Estimated minutes<input name="estimateMinutes" type="number" min="0" max="59" step="1" required value="${(Number(item?.minutes??60))%60}"></label></div><label>Priority<select name="priority">${['High','Medium','Low'].map(p=>option(p,p,item?.priority||'Medium')).join('')}</select></label><label>Task category<select name="category" id="task-category">${taskCategoryOptions(item?taskCategory(item):'General')}</select></label><label class="wide" id="new-category-field" hidden>New category name<input name="newCategory" maxlength="60" placeholder="e.g. Admin, Health, Work"></label>${item?'':`<label>Schedule<select name="frequency" id="frequency">${option('once','One-time','once')}${option('daily','Every day','once')}${option('weekly','Selected weekdays','once')}${option('custom','Every N days','once')}</select></label><div class="wide" id="recurrence-fields"></div>`}</div>`;
  $('#editor-dialog').showModal();
  $('#editor-fields input[name="title"]').focus();
}
function recurrenceFields() { const f=$('#frequency')?.value, box=$('#recurrence-fields'); if(!box)return; box.innerHTML=f==='weekly'?`<label>Repeat on weekdays</label><div class="toolbar">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((day,i)=>`<label style="white-space:nowrap"><input type="checkbox" name="weekday" value="${i}" style="width:auto;margin-right:5px">${day}</label>`).join('')}</div><label>End date (optional)<input name="end" type="date"></label>`:f==='custom'?`<label>Repeat every N days<input name="interval" type="number" min="1" max="365" value="2" required></label><label>End date (optional)<input name="end" type="date"></label>`:f==='daily'?`<label>End date (optional)<input name="end" type="date"></label>`:''; }
function completeTask(task) { if(completed(task)) { task.completedAt=null; task.report=null; touch(task);save();render();return; } if(task.kind==='learning') { reporting=task.id; $('#report-title').textContent=task.title; $('#report-form').reset(); $('#report-dialog').showModal(); return; } task.completedAt=new Date().toISOString(); touch(task);save();render(); }
function submitEditor(event) {
  event.preventDefault(); const form=event.currentTarget, values=Object.fromEntries(new FormData(form).entries());
  if(editing.type==='goal') { if(values.target<values.start) return alert('Target date must be on or after the start date.'); const goal=touch({id:editing.id||id(),title:values.title.trim(),description:values.description.trim(),start:values.start,target:values.target,category:values.category.trim(),status:values.status,priority:values.priority}); if(editing.id) Object.assign(goalById(editing.id),goal); else data.goals.push(goal); }
  else { const estimatedHours=Number(values.estimateHours), estimatedMinutes=Number(values.estimateMinutes); if(!Number.isInteger(estimatedHours)||!Number.isInteger(estimatedMinutes)||estimatedHours<0||estimatedHours>24||estimatedMinutes<0||estimatedMinutes>59||estimatedHours*60+estimatedMinutes>1440) return alert('Enter a time from 0 hours 0 minutes to 24 hours 0 minutes.'); let category=values.category; if(category==='__new__') { const name=values.newCategory?.trim(); if(!name) return alert('Enter a name for the new category.'); category=taskCategories().find(c=>c.toLowerCase()===name.toLowerCase())||name; if(!taskCategories().includes(category)) data.categories.push(category); } const task={title:values.title.trim(),description:values.description.trim(),goalId:values.goalId,date:values.date,minutes:estimatedHours*60+estimatedMinutes,priority:values.priority,category,kind:category==='Learning'?'learning':'general'}; if(editing.id) { const old=data.tasks.find(t=>t.id===editing.id); if(old.templateId && old.date!==task.date){ const template=data.templates.find(t=>t.id===old.templateId); if(template){template.skippedDates=[...(template.skippedDates||[]),old.date];touch(template);} } if(old.completedAt && task.kind==='learning' && !old.report) old.completedAt=null; Object.assign(old,touch(task)); } else if(values.frequency==='once') data.tasks.push(touch({id:id(),...task,templateId:null,completedAt:null,report:null})); else { const days=[...form.querySelectorAll('[name="weekday"]:checked')].map(input=>Number(input.value)); if(values.frequency==='weekly'&&!days.length)return alert('Select at least one weekday.'); if(values.end&&values.end<values.date)return alert('End date must be on or after the task date.'); data.templates.push(touch({id:id(),...task,start:values.date,end:values.end||'',frequency:values.frequency,days,interval:Number(values.interval)||1,skippedDates:[]})); materialize(values.date>today()?values.date:today()); } }
  save(); $('#editor-dialog').close(); render();
}
function deleteTask(taskId) { const task=data.tasks.find(t=>t.id===taskId); if(!task || !confirm(`Delete “${task.title}”${task.templateId?' for this date':''}?`))return; if(task.templateId){const template=data.templates.find(t=>t.id===task.templateId);if(template){template.skippedDates=[...(template.skippedDates||[]),task.date];touch(template);}} data.deleted[taskId]=new Date().toISOString();data.tasks=data.tasks.filter(t=>t.id!==taskId); save();render(); }
function deleteGoal(goalId) { const goal=goalById(goalId); if(!goal||!confirm(`Delete “${goal.title}”? Its tasks will remain without an associated goal.`))return; data.deleted[goalId]=new Date().toISOString();data.goals=data.goals.filter(g=>g.id!==goalId); data.tasks.forEach(t=>{if(t.goalId===goalId){t.goalId='';touch(t);}}); data.templates.forEach(t=>{if(t.goalId===goalId){t.goalId='';touch(t);}}); save();render(); }
function deleteTemplate(templateId) { const template=data.templates.find(t=>t.id===templateId); if(!template||!confirm(`Stop the recurring schedule for “${template.title}”? Existing daily tasks will remain.`))return; data.deleted[templateId]=new Date().toISOString();data.templates=data.templates.filter(t=>t.id!==templateId); save();render(); }

// Supabase is optional until the owner supplies a project URL and publishable key.
function cloudReady(){return Boolean(CLOUD.url&&CLOUD.anonKey);}
async function cloudRequest(path,options={}) { const response=await fetch(`${CLOUD.url}${path}`,{...options,headers:{apikey:CLOUD.anonKey,'Content-Type':'application/json',...(auth?{Authorization:`Bearer ${auth.access_token}`}:{}),...options.headers},body:options.body?JSON.stringify(options.body):undefined}); if(!response.ok){const problem=await response.json().catch(()=>({}));throw new Error(problem.msg||problem.message||problem.error_description||`Sync failed (${response.status})`);} return response.status===204?null:response.json(); }
function mergeData(local,remote) {
  const merged=blank();
  merged.categories=[...new Set([...(remote.categories||[]),...(local.categories||[])])];
  for(const [key,value] of Object.entries({...remote.deleted,...local.deleted}))
    merged.deleted[key]=[local.deleted?.[key],remote.deleted?.[key]].filter(Boolean).sort().at(-1);
  for(const type of ['goals','tasks','templates']) {
    const byId=new Map();
    for(const item of [...(remote[type]||[]),...(local[type]||[])]) {
      const previous=byId.get(item.id);
      if(!previous || (item.updatedAt||'')>=(previous.updatedAt||'')) byId.set(item.id,item);
    }
    merged[type]=[...byId.values()].filter(item=>!merged.deleted[item.id] || merged.deleted[item.id]<(item.updatedAt||'')).sort((a,b)=>a.id.localeCompare(b.id));
  }
  return merged;
}
async function refreshAuth() {
  if(!auth?.expires_at || auth.expires_at*1000>Date.now()+60000) return;
  const response=await fetch(`${CLOUD.url}/auth/v1/token?grant_type=refresh_token`,{method:'POST',headers:{apikey:CLOUD.anonKey,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:auth.refresh_token})});
  if(!response.ok) throw new Error('Your sync session expired. Sign in again.');
  auth=await response.json();
  sessionStorage.setItem('daymark-auth',JSON.stringify(auth));
}
async function syncCloud({send=true}={}) {
  if(!auth || !cloudReady()) return {ok:false,message:'Connect your sync account first.'};
  if(syncInFlight) return syncInFlight;
  let needsAnotherPass=false;
  syncInFlight=(async()=>{
    try {
      await refreshAuth();
      const rows=await cloudRequest(`/rest/v1/tracker_data?user_id=eq.${encodeURIComponent(auth.user.id)}&select=content`);
      const remote=rows[0]?.content||blank();
      const before=JSON.stringify(mergeData(data,data));
      const merged=mergeData(data,remote);
      if(send && (!rows.length || JSON.stringify(merged)!==JSON.stringify(mergeData(remote,remote)))) {
        await cloudRequest('/rest/v1/tracker_data?on_conflict=user_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates'},body:{user_id:auth.user.id,content:merged,updated_at:new Date().toISOString()}});
      }
      const final=mergeData(data,merged);
      needsAnotherPass=JSON.stringify(final)!==JSON.stringify(merged);
      data=final;
      localStorage.setItem(STORAGE_KEY,JSON.stringify(data));
      materialize(today());render();
      $('#sync-status').textContent='Synced across devices';
      const message=send?'Tracker updated across devices.':before!==JSON.stringify(final)?'Latest data loaded onto this device.':'This device already has the latest available data.';
      return {ok:true,changed:before!==JSON.stringify(final),message};
    } catch(e) { $('#sync-status').textContent='Sync failed';console.error(e);const message=e.message||'Sync failed. Try again.';return {ok:false,message}; }
  })();
  try { return await syncInFlight; } finally { syncInFlight=null;if(needsAnotherPass)setTimeout(syncCloud,0); }
}
function showSync() { $('#sync-content').innerHTML=cloudReady()?auth?`<p class="notice">Signed in as ${escapeHtml(auth.user.email)}. Changes sync automatically while the tracker is open.</p><div class="modal-actions"><button class="button danger" id="sign-out">Sign out</button></div>`:`<p class="help">Sign in with the same account on your laptop and phone to share tasks and reports.</p><form id="sync-form" class="sync-form"><label>Email<input name="email" type="email" required autocomplete="email"></label><label>Password<input name="password" type="password" required minlength="6" autocomplete="current-password"></label><p id="sync-error" class="error"></p><button class="button primary" type="submit">Sign in & sync</button></form>`:`<p class="notice">Cross-device sync needs a hosted data service. The tracker currently saves on this device. Connect a Supabase project to enable account sign-in and automatic sync.</p>`; $('#sync-dialog').showModal(); }
async function signIn(event) { event.preventDefault(); const form=new FormData(event.currentTarget); $('#sync-error').textContent=''; try { auth=await cloudRequest('/auth/v1/token?grant_type=password',{method:'POST',body:{email:form.get('email'),password:form.get('password')}}); sessionStorage.setItem('daymark-auth',JSON.stringify(auth)); await syncCloud(); $('#sync-dialog').close(); } catch(e) { $('#sync-error').textContent=e.message; } }
async function restoreAuth() { if(!cloudReady())return; try { auth=JSON.parse(sessionStorage.getItem('daymark-auth')||'null'); if(auth)await syncCloud(); }catch {auth=null;sessionStorage.removeItem('daymark-auth');$('#sync-status').textContent='Sign in to sync';} }

$('#navigation').addEventListener('click',e=>{const button=e.target.closest('[data-page]');if(button)setPage(button.dataset.page);});
window.addEventListener('message',e=>{const frame=$('#study-frame');if(e.origin!==location.origin||e.source!==frame?.contentWindow)return;if(e.data?.type==='daymark-study-dialog'){frame.scrollIntoView({block:'start'});return;}if(e.data?.type!=='daymark-study-height')return;const height=Number(e.data.height);if(Number.isFinite(height)&&height>0)frame.style.height=`${Math.min(Math.max(height+2,500),50000)}px`;});
$('#content').addEventListener('click',e=>{const b=e.target.closest('button'); if(!b)return; if(b.dataset.go)setPage(b.dataset.go); else if(b.hasAttribute('data-new-goal'))openEditor('goal');else if(b.hasAttribute('data-new-task'))openEditor('task');else if(b.dataset.editGoal)openEditor('goal',goalById(b.dataset.editGoal));else if(b.dataset.editTask)openEditor('task',data.tasks.find(t=>t.id===b.dataset.editTask));else if(b.dataset.deleteGoal)deleteGoal(b.dataset.deleteGoal);else if(b.dataset.deleteTask)deleteTask(b.dataset.deleteTask);else if(b.dataset.deleteTemplate)deleteTemplate(b.dataset.deleteTemplate);else if(b.dataset.shiftDate){selectedDate=addDays(selectedDate,Number(b.dataset.shiftDate));materialize(selectedDate);render();}else if(b.hasAttribute('data-today')){selectedDate=today();render();}else if(b.dataset.range){pendingRange=b.dataset.range;render();}});
$('#content').addEventListener('change',e=>{const el=e.target;if(el.dataset.complete)completeTask(data.tasks.find(t=>t.id===el.dataset.complete));else if(el.id==='date-picker'){selectedDate=el.value;materialize(selectedDate);render();}else if(el.id==='pending-goal'){pendingGoal=el.value;render();}else if(el.id==='pending-priority'){pendingPriority=el.value;render();}});
$('#editor-fields').addEventListener('change',e=>{if(e.target.id==='frequency')recurrenceFields();else if(e.target.id==='task-category'){const field=$('#new-category-field');field.hidden=e.target.value!=='__new__';if(!field.hidden)field.querySelector('input').focus();}});
$('#editor-form').addEventListener('submit',submitEditor);
$('#report-form').addEventListener('submit',e=>{e.preventDefault();const task=data.tasks.find(t=>t.id===reporting),v=Object.fromEntries(new FormData(e.currentTarget).entries());task.report={learned:v.learned.trim(),topics:v.topics.trim(),hours:Number(v.hours),exercises:v.exercises.trim(),difficulties:v.difficulties.trim(),tomorrow:v.tomorrow.trim()};task.completedAt=new Date().toISOString();touch(task);save();$('#report-dialog').close();render();});
document.addEventListener('click',e=>{if(e.target.closest('[data-close]'))e.target.closest('dialog').close();});
$('#header-add').addEventListener('click',()=>openEditor('task'));
$('#header-sync').addEventListener('click',showSync);
$('#sync-button').addEventListener('click',showSync);
$('#sync-content').addEventListener('submit',e=>{if(e.target.id==='sync-form')signIn(e);});
$('#sync-content').addEventListener('click',e=>{if(e.target.id==='sign-out'){auth=null;sessionStorage.removeItem('daymark-auth');$('#sync-dialog').close();$('#sync-status').textContent='Saved on this device';}});
window.addEventListener('focus',()=>{if(auth)syncCloud();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&auth)syncCloud();});
setInterval(()=>{if(auth&&!document.hidden)syncCloud();},30000);
setPage('dashboard');
restoreAuth();

