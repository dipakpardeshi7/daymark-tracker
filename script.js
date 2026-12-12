/* Daymark keeps a local backup. On the Cloudflare platform, accounts sync through a same-origin API. */
const STORAGE_KEY = 'daymark-v1';
const CLOUD = window.DAYMARK_CLOUD || { url: '', anonKey: '' }; // Public project settings only; never put a service-role key here.
const PLATFORM = Boolean(window.DAYMARK_PLATFORM);
if(PLATFORM)document.documentElement.classList.add('platform-loading');
const $ = (selector) => document.querySelector(selector);
const today = () => dateKey(new Date());
const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const parseDate = (key) => { const [y,m,d] = key.split('-').map(Number); return new Date(y,m-1,d); };
const addDays = (key,n) => { const date=parseDate(key); date.setDate(date.getDate()+n); return dateKey(date); };
const prettyDate = (key, options={month:'short',day:'numeric',year:'numeric'}) => parseDate(key).toLocaleDateString(undefined,options);
const escapeHtml = (value='') => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const id = () => crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
const blank = () => ({goals:[],tasks:[],templates:[],notes:[],categories:[],deleted:{},study:null});
let data;
try { data = {...blank(),...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')}; } catch { data=blank(); }
if(!Array.isArray(data.notes))data.notes=[];
let page='dashboard', selectedDate=today(), pendingRange='all', pendingGoal='', pendingPriority='', auth=null, editing=null, reporting=null, syncTimer, syncInFlight, studySubjectId='', githubActivity=null, platformRevision=0, platformGoogle=false, needsPlatformPass=false, adminStudents=null, adminSelected=null, adminError='';
const touch = (item) => { item.updatedAt=new Date().toISOString(); return item; };
const goalById = (goalId) => data.goals.find(g=>g.id===goalId);
const goalName = (goalId) => goalById(goalId)?.title || 'No goal';
const completed = (task) => Boolean(task.completedAt);
const skipped = (task) => Boolean(task.skippedAt);
const actionable = (task) => !skipped(task);
const taskDate = (task) => task.date;
const dateTasks = (key) => data.tasks.filter(t=>t.date===key).sort((a,b)=>Number(skipped(a))-Number(skipped(b)) || Number(completed(a))-Number(completed(b)) || priorityValue(b.priority)-priorityValue(a.priority));
const priorityValue = (p) => ({High:3,Medium:2,Low:1}[p]||0);
const percent = (tasks) => {const planned=tasks.filter(actionable);return planned.length ? Math.round(planned.filter(completed).length/planned.length*100) : 0;};
const hours = (tasks) => tasks.reduce((n,t)=>n+Number(t.report?.hours || 0),0);
const formatHours = (n) => `${Number(n.toFixed(2))}h`;
const formatDuration = (minutes) => { const total=Math.max(0,Number(minutes)||0); const h=Math.floor(total/60), m=total%60; return `${h?h+'h':''}${h&&m?' ':''}${m||!h?m+'m':''}`; };
const option = (value,label,current) => `<option value="${escapeHtml(value)}" ${value===current?'selected':''}>${escapeHtml(label)}</option>`;
const goalOptions = (current='',allLabel='No goal') => option('',allLabel,current)+data.goals.map(g=>option(g.id,g.title,current)).join('');
const taskCategory = (task) => task.category || (task.kind==='learning'?'Learning':'General');
const taskCategories = () => [...new Set(['General','Learning',...(data.categories||[]),...data.tasks.map(taskCategory),...data.templates.map(taskCategory)])];
const taskCategoryOptions = (current) => taskCategories().map(category=>option(category,category==='Learning'?'Learning — report required':category,current)).join('')+option('__new__','+ Add new category','');

function save() {
  try{localStorage.setItem(STORAGE_KEY,JSON.stringify(data));}catch{alert('Daymark could not save changes. Export a backup before closing this page.');return;}
  $('#sync-status').textContent = auth ? 'Syncing…' : 'Saved on this device';
  if(auth && (PLATFORM || CLOUD.url)) { clearTimeout(syncTimer); syncTimer=setTimeout(syncCloud,900); }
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
        data.tasks.push(touch({id:`${template.id}:${key}`,templateId:template.id,title:template.title,description:template.description,goalId:template.goalId,date:key,minutes:template.minutes,kind:template.kind,category:taskCategory(template),priority:template.priority,mustDo:Boolean(template.mustDo),completedAt:null,skippedAt:null,report:null})); changed=true;
      }
      key=addDays(key,1);
    }
  }
  if(changed) save();
}
function routePath(){return `#/${page}${page==='study'&&studySubjectId?`/${encodeURIComponent(studySubjectId)}`:['tasks','pending','calendar','notes'].includes(page)?`/${selectedDate}`:''}`;}
function writeRoute(replace=false){const path=routePath();if(location.hash===path)return;try{history[replace?'replaceState':'pushState'](null,'',path);}catch{location.hash=path;}}
function readRoute(){const parts=location.hash.replace(/^#\//,'').split('/');const allowed=['dashboard','goals','tasks','pending','calendar','notes','progress','study','learn','challenges','profile','settings','admin'];const next=allowed.includes(parts[0])?parts[0]:'dashboard';if(['tasks','pending','calendar','notes'].includes(next)&&/^\d{4}-\d{2}-\d{2}$/.test(parts[1]||'')&&dateKey(parseDate(parts[1]))===parts[1])selectedDate=parts[1];try{studySubjectId=next==='study'?decodeURIComponent(parts[1]||''):'';}catch{studySubjectId='';}return next;}
function setPage(next,fromRoute=false) {
  if(next==='admin'&&auth&&!auth.isAdmin)next='dashboard';
  page=next;
  document.querySelectorAll('[data-page]').forEach(button=>button.classList.toggle('active',button.dataset.page===page));
  $('.main-content').classList.toggle('study-mode',page==='study');
  $('.main-content').classList.toggle('learning-mode',page==='learn'||page==='challenges');
  const names={dashboard:'Dashboard',goals:'My Goals',tasks:'Daily Tasks',pending:'Pending Tasks',calendar:'Calendar',notes:'Daily Notes',progress:'My Progress',study:'Study',learn:'Learning Path',challenges:'Challenges',profile:'My Profile',settings:'Settings',admin:'Admin'};
  $('#page-title').textContent=names[page];
  $('#page-subtitle').textContent=page==='dashboard'?new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'}):({goals:'Keep your bigger goals in view',tasks:'Plan the work that moves you forward',pending:'Pick up where you left off',calendar:'Browse your work, day by day',notes:'Record what you accomplished',progress:'A clear view of your learning',study:'Subjects, topics, and exercises',learn:'Learn JavaScript one chapter at a time',challenges:'Practice with blocks or code',profile:'Your account details',settings:'Manage your data and devices',admin:'View student progress and manage access'}[page]);
  $('#header-add').hidden=['goals','study','learn','challenges','profile','settings','admin'].includes(page);
  if(page!=='study') materialize(page==='calendar'||page==='tasks'?selectedDate:today());
  render();
  if(page==='admin'&&auth?.isAdmin&&!adminStudents)loadAdminStudents();
  if(!fromRoute)writeRoute();
}
function stat(label,value,note,icon='◈') { return `<div class="card stat-card"><span class="stat-icon">${icon}</span><div class="stat-label">${label}</div><div class="stat-value">${value}</div><div class="stat-note">${note}</div></div>`; }
function empty(title,body,action='') { return `<div class="empty"><strong>${title}</strong>${body}${action?`<div style="margin-top:16px">${action}</div>`:''}</div>`; }
function taskRow(t) {
  const overdue=!completed(t)&&!skipped(t)&&t.date<today()?Math.round((parseDate(today())-parseDate(t.date))/86400000):0;
  return `<div class="list-row ${skipped(t)?'task-skipped':''}"><div class="row-main"><input class="check" type="checkbox" data-complete="${escapeHtml(t.id)}" ${completed(t)?'checked':''} ${skipped(t)?'disabled':''} aria-label="${completed(t)?'Reopen':'Complete'} ${escapeHtml(t.title)}"><div><h3>${escapeHtml(t.title)} ${t.templateId?'<span class="badge">↻ Recurring</span>':''}${t.mustDo?'<span class="badge must-do">Must do</span>':''}${skipped(t)?'<span class="badge">Rest day / skipped</span>':''}</h3><p>${escapeHtml(goalName(t.goalId))} · ${prettyDate(t.date)} · ${formatDuration(t.minutes)}${overdue?` · <span style="color:#ff9fa8">${overdue} day${overdue===1?'':'s'} overdue</span>`:''}</p></div></div><div class="row-actions"><span class="badge ${(t.priority||'Medium').toLowerCase()}">${escapeHtml(t.priority||'Medium')}</span><span class="badge">${escapeHtml(taskCategory(t))}</span>${t.templateId?`<button class="text-button" data-skip-task="${escapeHtml(t.id)}">${skipped(t)?'Unskip':'Skip today'}</button>`:''}<button class="text-button" data-edit-task="${escapeHtml(t.id)}">Edit</button><button class="text-button" data-delete-task="${escapeHtml(t.id)}" aria-label="Delete task">×</button></div></div>`;
}
function taskList(tasks,emptyText='No tasks for this date.',action='') { return tasks.length?`<div class="card panel list">${tasks.map(taskRow).join('')}</div>`:empty('All clear',emptyText,action); }
function readStudy(){try{const study=JSON.parse(localStorage.getItem('daymark-study-v1')||'null');return study&&Array.isArray(study.subjects)&&Array.isArray(study.topics)&&Array.isArray(study.sessions)?study:null;}catch{return null;}}
function studyReminder(){
  const study=studyForReport(),linked=new Set(study.sessions.map(session=>session.sourceTaskId).filter(Boolean));
  const minutes=study.sessions.filter(session=>session.date===today()).reduce((sum,session)=>sum+(Number(session.minutes)||0),0)+data.tasks.filter(task=>task.report&&!linked.has(task.id)&&(task.report.date||task.date)===today()).reduce((sum,task)=>sum+Math.round(Number(task.report.hours||0)*60),0);
  const due=study.topics.filter(topic=>{const dates=[topic.reviewedAt,...study.sessions.filter(s=>s.topicId===topic.id).map(s=>s.date)].filter(Boolean).sort();return dates.length&&addDays(dates.at(-1),3)<=today();});
  const checked=githubActivity?.checked_date===today()?githubActivity:null;
  const repositories=checked?.repositories||[],active=repositories.filter(repo=>repo.pushes>0).length;
  const activity=checked?`<p>10 PM GitHub check: ${active} of ${repositories.length} submitted repos had push activity today.</p>`:'';
  return `<section class="card study-reminder"><div><span class="eyebrow">KEEP YOUR SKILLS MOVING</span><h2>Study today</h2><p>${minutes?`${formatDuration(minutes)} logged today`:'No study time logged today'} · ${due.length} topic${due.length===1?'':'s'} ready for revision</p>${activity}</div><button class="button secondary" data-go="study">Open Study ↗</button></section>`;
}
function dashboard() {
  const tasks=dateTasks(today()).filter(actionable), done=tasks.filter(completed).length, active=data.goals.filter(g=>g.status==='Active');
  const completion=percent(tasks), planned=tasks.reduce((sum,task)=>sum+(Number(task.minutes)||0),0);
  const summary=tasks.length?`${tasks.length-done} task${tasks.length-done===1?'':'s'} left today. Keep your momentum going.`:'Add your first task and build your momentum.';
  return `<section class="orbit-hero"><div class="orbit-hero-copy"><span class="orbit-kicker">✦ YOUR DAILY MOMENTUM</span><h2>Your day, in focus.</h2><p>${summary}</p></div><div class="orbit-ring" style="--progress:${completion}%" role="img" aria-label="${completion}% of today’s tasks complete"><div><strong>${completion}%</strong><span>complete</span></div></div></section><div class="stats-grid orbit-dashboard-stats">${stat('Tasks today',tasks.length,`${done} completed · ${tasks.length-done} pending`,'☑')}${stat('Focus time planned',formatDuration(planned),'Across today’s tasks','◴')}${stat('Goals in motion',active.length,'Active goals','◎')}</div><div class="layout-two"><section><div class="section-heading"><h2>Today’s focus</h2><button class="text-button" data-go="tasks">View all</button></div>${taskList(tasks,'Add your first task to get started.',`<button class="button primary small" data-new-task>+ New task</button>`)}</section><section><div class="section-heading"><h2>Active goals</h2><button class="text-button" data-go="goals">View all</button></div><div class="card panel list">${active.length?active.slice(0,4).map(g=>`<div class="list-row"><div class="row-main"><span class="badge active">◎</span><div><h3>${escapeHtml(g.title)}</h3><p>${escapeHtml(g.category||'Personal')} · Target ${prettyDate(g.target)}</p></div></div><span class="badge ${(g.priority||'Medium').toLowerCase()}">${escapeHtml(g.priority||'Medium')}</span></div>`).join(''):empty('No active goals','Create a goal to guide your daily tasks.',`<button class="button primary small" data-new-goal>+ New goal</button>`)}</div></section></div>${studyReminder()}`;
}
function goalCard(g) {
  const linked=data.tasks.filter(task=>task.goalId===g.id),done=linked.filter(completed).length;
  return `<article class="card goal-card"><span class="badge ${g.status==='Completed'?'completed':g.status==='On Hold'?'hold':'active'}">${escapeHtml(g.status)}</span> <span class="badge ${(g.priority||'Medium').toLowerCase()}">${escapeHtml(g.priority||'Medium')} priority</span><h3>${escapeHtml(g.title)}</h3><p>${escapeHtml(g.description||'No description')}</p><div class="goal-details"><span>${escapeHtml(g.category||'Personal')}</span><span>Started ${prettyDate(g.start)}</span><span>Target ${prettyDate(g.target)}</span><span>Created ${g.createdAt?prettyDate(g.createdAt.slice(0,10)):'before date tracking'}</span>${g.status==='Completed'?`<span>Finished ${g.completedAt?prettyDate(g.completedAt.slice(0,10)):'before date tracking'}</span>`:''}<span>${done} of ${linked.length} linked tasks done</span></div><footer><button class="button ${g.status==='Completed'?'secondary':'primary'} small" data-toggle-goal="${escapeHtml(g.id)}">${g.status==='Completed'?'Undo mark as done':'✓ Mark as done'}</button><div class="row-actions"><button class="text-button" data-edit-goal="${escapeHtml(g.id)}">Edit</button><button class="text-button" data-delete-goal="${escapeHtml(g.id)}">Delete</button></div></footer></article>`;
}
function goalsPage() {
  const active=data.goals.filter(g=>g.status!=='Completed'),done=data.goals.filter(g=>g.status==='Completed');
  return `<div class="section-heading" style="margin-top:0"><h2>My goals</h2><button class="button primary" data-new-goal>+ New goal</button></div><div class="section-heading"><h2>Active and on hold · ${active.length}</h2></div>${active.length?`<div class="goal-grid">${active.map(goalCard).join('')}</div>`:empty('No active goals','Add a goal or reopen a completed one.')}<div class="section-heading"><h2>Completed goals · ${done.length}</h2></div>${done.length?`<div class="goal-grid">${done.sort((a,b)=>(b.completedAt||'').localeCompare(a.completedAt||'')).map(goalCard).join('')}</div>`:empty('No completed goals yet','Finished goals will appear here with their dates and details.')}`;
}
function toggleGoal(goalId) {
  const goal=goalById(goalId);if(!goal)return;
  if(goal.status==='Completed'){goal.status='Active';goal.completedAt=null;}
  else {const pending=data.tasks.filter(t=>t.goalId===goalId&&!completed(t)&&!skipped(t)).length;if(pending&&!confirm(`${pending} linked task${pending===1?' is':'s are'} still open. Mark this goal as done anyway?`))return;goal.status='Completed';goal.completedAt=new Date().toISOString();}
  touch(goal);save();render();
}
function dateToolbar() { return `<div class="toolbar"><div class="date-controls"><button class="button secondary small" data-shift-date="-1" aria-label="Previous day">←</button><strong>${prettyDate(selectedDate,{weekday:'short',month:'short',day:'numeric',year:'numeric'})}</strong><button class="button secondary small" data-shift-date="1" aria-label="Next day">→</button></div><input type="date" id="date-picker" value="${selectedDate}" aria-label="Select date"><button class="button secondary small" data-today>Today</button></div>`; }
function tasksPage() { return `${dateToolbar()}<div class="section-heading"><h2>Tasks for this day</h2><button class="button primary small" data-new-task>+ New task</button></div>${taskList(dateTasks(selectedDate))}${data.templates.length?`<div class="section-heading"><h2>Recurring schedules</h2></div><div class="card panel list">${data.templates.map(t=>`<div class="list-row"><div class="row-main"><div><h3>${escapeHtml(t.title)}</h3><p>${t.frequency==='daily'?'Every day':t.frequency==='weekly'?'Selected weekdays':`Every ${t.interval} days`} from ${prettyDate(t.start)}</p></div></div><button class="text-button" data-delete-template="${t.id}">Stop schedule</button></div>`).join('')}</div>`:''}`; }
function pendingPage() {
  const now=today(), yesterday=addDays(now,-1), startWeek=addDays(now,-parseDate(now).getDay());
  const pending=data.tasks.filter(t=>!completed(t)&&!skipped(t)).filter(t=>pendingRange==='date'?t.date===selectedDate:pendingRange==='today'?t.date===now:pendingRange==='yesterday'?t.date===yesterday:pendingRange==='week'?t.date>=startWeek&&t.date<=addDays(startWeek,6):true).filter(t=>!pendingGoal||t.goalId===pendingGoal).filter(t=>!pendingPriority||t.priority===pendingPriority).sort((a,b)=>a.date.localeCompare(b.date)||priorityValue(b.priority)-priorityValue(a.priority));
  return `${dateToolbar()}<div class="filters">${[['date','Selected date'],['today','Today'],['yesterday','Yesterday'],['week','This week'],['all','All pending']].map(([value,label])=>`<button class="filter-chip ${pendingRange===value?'active':''}" data-range="${value}">${label}</button>`).join('')}</div><div class="toolbar"><select id="pending-goal" aria-label="Filter by goal">${goalOptions(pendingGoal,'All goals')}</select><select id="pending-priority" aria-label="Filter by priority">${option('','All priorities',pendingPriority)}${['High','Medium','Low'].map(p=>option(p,p,pendingPriority)).join('')}</select></div><div class="section-heading"><h2>${pending.length} pending task${pending.length===1?'':'s'}${pendingRange==='date'?` · ${prettyDate(selectedDate)}`:''}</h2></div>${taskList(pending,'Nothing pending in this view.')}`;
}
function reportCard(t) { const r=t.report; return `<article class="card report-card"><h4>${escapeHtml(t.title)} <span class="badge">${formatHours(Number(r.hours))}</span></h4><p><strong>Learned:</strong> ${escapeHtml(r.learned)}</p><p><strong>Topics:</strong> ${escapeHtml(r.topics)}</p>${r.exercises?`<p><strong>Practice:</strong> ${escapeHtml(r.exercises)}</p>`:''}${r.difficulties?`<p><strong>Difficulties:</strong> ${escapeHtml(r.difficulties)}</p>`:''}${r.tomorrow?`<p><strong>Next:</strong> ${escapeHtml(r.tomorrow)}</p>`:''}</article>`; }
function monthCalendar(){
  const first=selectedDate.slice(0,7)+'-01',start=parseDate(first),end=new Date(start.getFullYear(),start.getMonth()+1,0),last=dateKey(end);
  materialize(last);
  const cells=Array.from({length:start.getDay()},()=>'<span class="calendar-spacer"></span>');
  for(let day=1;day<=end.getDate();day++){
    const key=dateKey(new Date(start.getFullYear(),start.getMonth(),day)),items=dateTasks(key),planned=items.filter(actionable),pending=planned.filter(t=>!completed(t));
    const state=planned.length?(pending.length?(key<=today()?'missed':'upcoming'):'done'):(items.some(skipped)?'rest':'empty');
    const mustMissed=pending.some(t=>t.mustDo&&key<today());
    cells.push(`<button type="button" class="calendar-day ${state} ${mustMissed?'must-missed':''} ${key===selectedDate?'selected':''}" data-calendar-date="${key}" aria-label="${prettyDate(key)}: ${planned.length?`${planned.length-pending.length} of ${planned.length} tasks done`:items.length?'Rest day or skipped':'No tasks'}"><strong>${day}</strong><small>${planned.length?`${planned.length-pending.length}/${planned.length}`:items.length?'Skip':''}</small></button>`);
  }
  return `<div class="card month-calendar"><div class="month-calendar-head"><button class="button secondary small" data-month-shift="-1" aria-label="Previous month">←</button><h2>${start.toLocaleDateString(undefined,{month:'long',year:'numeric'})}</h2><button class="button secondary small" data-month-shift="1" aria-label="Next month">→</button></div><div class="calendar-grid">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(day=>`<span class="calendar-weekday">${day}</span>`).join('')}${cells.join('')}</div><p class="calendar-legend"><span class="legend-dot done"></span> All done <span class="legend-dot missed"></span> Pending <span class="legend-dot upcoming"></span> Upcoming <span class="legend-dot rest"></span> Rest / skipped</p></div>`;
}
function calendarPage() { const tasks=dateTasks(selectedDate),planned=tasks.filter(actionable),reports=data.tasks.filter(t=>t.report&&(t.report.date||t.date)===selectedDate); return `${monthCalendar()}${dateToolbar()}<div class="stats-grid">${stat('Tasks',planned.length,'Planned','☑')}${stat('Completed',planned.filter(completed).length,'Finished','✓')}${stat('Pending',planned.filter(t=>!completed(t)).length,'Remaining','◷')}${stat('Learning reports',reports.length,'Submitted','▤')}</div><div class="section-heading"><h2>Tasks for ${prettyDate(selectedDate)}</h2></div>${taskList(tasks)}<div class="section-heading"><h2>Learning reports</h2></div>${reports.length?reports.map(reportCard).join(''):empty('No reports','Completed learning tasks will appear here.')}`; }
function notesPage(){
  const entries=data.notes.filter(note=>note.date===selectedDate).sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||''));
  return `${dateToolbar()}<div class="section-heading"><h2>Daily notes · ${prettyDate(selectedDate)}</h2><button class="button primary small" data-new-note>+ Add note</button></div>${entries.length?`<div class="notes-list">${entries.map(note=>`<article class="card note-card"><p>${escapeHtml(note.body)}</p><div class="note-meta">${note.goalId?`<span>Goal: ${escapeHtml(goalName(note.goalId))}</span>`:''}${note.taskId?`<span>Task: ${escapeHtml(data.tasks.find(t=>t.id===note.taskId)?.title||'Removed task')}</span>`:''}<span>${note.createdAt?new Date(note.createdAt).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'}):''}</span></div><div class="note-actions"><button class="text-button" data-edit-note="${escapeHtml(note.id)}">Edit</button><button class="text-button" data-delete-note="${escapeHtml(note.id)}">Delete</button></div></article>`).join('')}</div>`:empty('No notes for this day','Record what you worked on, including work linked to a goal or task.',`<button class="button primary small" data-new-note>+ Add note</button>`)}`;
}
function openNoteEditor(note=null){
  $('#note-title').textContent=note?'Edit daily note':'New daily note';
  $('#note-form').dataset.noteId=note?.id||'';
  $('#note-fields').innerHTML=`<div class="form-grid"><label>Date<input name="date" type="date" required value="${escapeHtml(note?.date||selectedDate)}"></label><label>Goal (optional)<select name="goalId">${goalOptions(note?.goalId||'','No goal')}</select></label><label class="wide">Task (optional)<select name="taskId">${option('','No task',note?.taskId||'')}${data.tasks.filter(t=>t.date===(note?.date||selectedDate)||t.id===note?.taskId).map(t=>option(t.id,t.title,note?.taskId||'')).join('')}</select></label><label class="wide">What did you do?<textarea name="body" required maxlength="5000">${escapeHtml(note?.body||'')}</textarea></label></div>`;
  $('#note-dialog').showModal();
}
function saveNote(event){event.preventDefault();const values=Object.fromEntries(new FormData(event.currentTarget).entries());const body=values.body.trim();if(!body)return;const existing=data.notes.find(note=>note.id===event.currentTarget.dataset.noteId);const note=touch({id:existing?.id||id(),date:values.date,goalId:values.goalId||'',taskId:values.taskId||'',body,createdAt:existing?.createdAt||new Date().toISOString()});if(existing)Object.assign(existing,note);else data.notes.push(note);selectedDate=note.date;save();$('#note-dialog').close();render();}
function deleteNote(noteId){const note=data.notes.find(item=>item.id===noteId);if(!note||!confirm('Delete this daily note?'))return;data.deleted[noteId]=new Date().toISOString();data.notes=data.notes.filter(item=>item.id!==noteId);save();render();}
function downloadBackup(prefix='daymark-backup'){
  const payload={format:'daymark-full-backup-v1',exportedAt:new Date().toISOString(),tracker:data,study:readStudy()};
  const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download=`${prefix}-${today()}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function restoreBackup(file){
  if(!file)return;
  try{
    const payload=JSON.parse(await file.text());
    if(payload.format!=='daymark-full-backup-v1'||!payload.tracker||!['goals','tasks','templates'].every(key=>Array.isArray(payload.tracker[key]))||!payload.tracker.deleted||typeof payload.tracker.deleted!=='object')throw Error('This is not a valid full Daymark backup.');
    if(payload.study&&!['subjects','topics','exercises','sessions'].every(key=>Array.isArray(payload.study[key])))throw Error('The Study section in this backup is invalid.');
    if(!confirm('Restore this backup? It will replace the tracker and Study data saved in this browser.'))return;
    downloadBackup('daymark-before-restore');
    const next={...blank(),...payload.tracker,notes:Array.isArray(payload.tracker.notes)?payload.tracker.notes:[]};
    localStorage.setItem(STORAGE_KEY,JSON.stringify(next));
    if(payload.study)localStorage.setItem('daymark-study-v1',JSON.stringify(payload.study));else localStorage.removeItem('daymark-study-v1');
    data=next;setPage('dashboard');alert('Backup restored. A copy of your previous data was downloaded first.');
  }catch(error){alert(error.message||'Could not restore this backup.');}
  finally{$('#restore-file').value='';}
}
function progressPage() {
  const now=today(),weekStart=addDays(now,-parseDate(now).getDay()),monthStart=now.slice(0,7)+'-01',learned=data.tasks.filter(t=>t.report),study=readStudy();
  const linked=new Set((study?.sessions||[]).map(session=>session.sourceTaskId).filter(Boolean));
  const sessions=[...(study?.sessions||[]),...learned.filter(task=>!linked.has(task.id)).map(task=>({date:task.report.date||task.date,minutes:Math.round(Number(task.report.hours||0)*60),summary:task.report.learned,sourceTaskId:task.id}))];
  const sum=items=>items.reduce((total,item)=>total+(Number(item.minutes)||0),0),days=Array.from({length:7},(_,i)=>addDays(now,i-6)),max=Math.max(1,...days.map(day=>sum(sessions.filter(s=>s.date===day))));
  const reportDates=[...new Set(learned.map(t=>t.report.date||t.date))].sort().reverse();
  return `<div class="stats-grid">${stat('Goals completed',data.goals.filter(g=>g.status==='Completed').length,'All time','◎')}${stat('Tasks completed',data.tasks.filter(completed).length,'All time','✓')}${stat('Total study time',formatDuration(sum(sessions)),'Sessions and learning reports','◴')}${stat('Today’s completion',`${percent(dateTasks(now))}%`,'Planned tasks','↗')}</div><div class="layout-two"><section><div class="section-heading"><h2>Study time</h2></div><div class="card panel"><div class="stats-grid" style="grid-template-columns:repeat(3,1fr)">${[['Today',sessions.filter(s=>s.date===now)],['This week',sessions.filter(s=>s.date>=weekStart&&s.date<=now)],['This month',sessions.filter(s=>s.date>=monthStart&&s.date<=now)]].map(([label,items])=>`<div><div class="stat-label">${label}</div><div class="stat-value" style="font-size:1.35rem">${formatDuration(sum(items))}</div></div>`).join('')}</div><h3 style="margin-top:26px">Last 7 days</h3><div class="chart-bars">${days.map(day=>`<div class="bar-col"><div class="bar" style="height:${Math.max(2,sum(sessions.filter(s=>s.date===day))/max*115)}px" title="${prettyDate(day)}: ${formatDuration(sum(sessions.filter(s=>s.date===day)))}"></div>${prettyDate(day,{weekday:'short'})}</div>`).join('')}</div></div><div class="section-heading"><h2>Recent sessions</h2></div>${sessions.length?sessions.sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8).map(s=>`<div class="card report-card"><strong>${prettyDate(s.date)} · ${formatDuration(s.minutes)}</strong><p>${escapeHtml(s.summary||'Study session')}</p></div>`).join(''):empty('No study time yet','Log a Study session or complete a learning task.')}</section><section><div class="section-heading"><h2>Learning reports</h2></div>${reportDates.length?reportDates.map(day=>`<h3 style="font-size:.85rem;color:#9ca9ca;margin:14px 0 0">${prettyDate(day)}</h3>${learned.filter(t=>(t.report.date||t.date)===day).map(reportCard).join('')}`).join(''):empty('No learning reports yet','Complete a learning task and submit its report.')}</section></div>`;
}
function githubActivityPanel(){
  if(!githubActivity)return '';
  const repositories=Array.isArray(githubActivity.repositories)?githubActivity.repositories:[];
  return `<section class="card panel github-activity"><div class="section-heading"><h2>GitHub activity · ${prettyDate(githubActivity.checked_date)}</h2></div><p class="muted">Checked at 10 PM. Repository pushes show activity, but do not prove who wrote the code.</p>${repositories.length?`<div class="list">${repositories.map(item=>`<div class="list-row"><div><strong>${escapeHtml(item.repo)}</strong><p>${item.status==='checked'?`${Number(item.pushes)||0} push${item.pushes===1?'':'es'} today`:escapeHtml(item.status||'Could not check')}</p></div></div>`).join('')}</div>`:'<p>No solved exercises have submitted repositories yet.</p>'}</section>`;
}
function profilePage(){
  if(!auth)return `<div class="card account-panel"><h2>Profile</h2><p class="muted">Sign in to see your account details.</p>${cloudReady()?'<button class="button primary" type="button" data-account>Sign in</button>':''}</div>`;
  const user=auth.user,joined=user.createdAt?new Date(user.createdAt).toLocaleDateString(undefined,{year:'numeric',month:'long',day:'numeric'}):'—';
  return `<div class="account-layout"><section class="card account-panel"><p class="eyebrow">YOUR ACCOUNT</p><div class="profile-head"><span class="profile-avatar">${escapeHtml((user.name||user.email||'?').trim().charAt(0).toUpperCase())}</span><div><h2>${escapeHtml(user.name||'Student')}</h2><p>${escapeHtml(user.email)}</p></div></div><form id="profile-form"><label>Display name<input name="name" type="text" required minlength="2" maxlength="100" autocomplete="name" value="${escapeHtml(user.name||'')}"></label><div class="profile-fields"><div><span>Email address</span><strong>${escapeHtml(user.email)}</strong></div><div><span>Account type</span><strong>${auth.isAdmin?'Administrator':'Student'}</strong></div><div><span>Joined</span><strong>${escapeHtml(joined)}</strong></div></div>${PLATFORM?'<button class="button primary" type="submit">Save profile</button>':'<p class="help">Profile editing is available on the student platform.</p>'}<p id="profile-message" class="help" role="status"></p></form></section>${auth.isAdmin&&PLATFORM?'<section class="card account-panel"><p class="eyebrow">ADMINISTRATION</p><h2>Student overview</h2><p class="muted">View student progress and manage invitations.</p><button class="button secondary" type="button" data-admin>Open admin area</button></section>':''}</div>`;
}
function settingsPage(){return `<div class="account-layout"><section class="card account-panel"><p class="eyebrow">YOUR DATA</p><h2>Backup and restore</h2><p class="muted">Keep a copy of your tracker or restore one from a JSON backup.</p><div class="settings-actions"><button class="button secondary" type="button" data-backup>↓ Download backup</button><button class="button secondary" type="button" data-restore>↑ Restore backup</button></div></section><section class="card account-panel"><p class="eyebrow">YOUR DEVICES</p><h2>Sync devices</h2><p class="muted">${auth?'Your account keeps your tracker up to date across devices.':'Sign in on each device to keep your tracker up to date.'}</p><div class="settings-actions"><button class="button primary" type="button" data-sync-now>${auth?'↗ Sync now':'Set up sync'}</button></div><p id="settings-message" class="help" role="status"></p></section></div>`;}
const adminDate=value=>value?new Date(value).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'—';
const adminDuration=minutes=>`${Math.floor((Number(minutes)||0)/60)}h ${String((Number(minutes)||0)%60).padStart(2,'0')}m`;
function adminRows(students){return students.map(student=>`<div class="admin-student-row"><span class="profile-avatar">${escapeHtml((student.name||student.email||'?').charAt(0).toUpperCase())}</span><div class="admin-student-main"><strong>${escapeHtml(student.name||student.email)}</strong><small>${escapeHtml(student.email)}</small></div><span class="badge ${student.revoked_at?'high':student.id?'low':''}">${student.revoked_at?'Access removed':student.id?'Registered':'Invited'}</span><span class="admin-last-sync">${student.last_sync?`Last sync ${adminDate(student.last_sync)}`:'No tracker data yet'}</span>${student.id?`<button class="button secondary small" type="button" data-admin-student="${escapeHtml(student.id)}">View progress</button>`:''}</div>`).join('')||'<p class="muted">No students yet. Add invited email addresses to get started.</p>';}
function adminPage(){
  if(!auth?.isAdmin)return '<div class="card account-panel">Admin access required.</div>';
  if(adminSelected){const {student,learning}=adminSelected;return `<div class="admin-page"><div class="settings-actions"><button class="button secondary" type="button" data-admin-back>← All students</button><button class="button secondary" type="button" data-admin-refresh>Refresh</button></div><section class="card account-panel admin-student-head"><p class="eyebrow">STUDENT PROGRESS</p><h2>${escapeHtml(student.name||student.email)}</h2><p class="muted">${escapeHtml(student.email)} · ${student.revoked_at?'Access removed':'Registered'} · Joined ${adminDate(student.joined_at)} · ${student.last_sync?`Last synced ${adminDate(student.last_sync)}`:'No tracker data yet'}</p></section><div class="stats-grid">${stat('Study subjects',learning.subjectCount,'Learning paths','✦')}${stat('Exercises solved',`${learning.solvedCount} / ${learning.exerciseCount}`,'Across all subjects','✓')}${stat('Study time',adminDuration(learning.studyMinutes),'Logged sessions','◴')}${stat('Goals and tasks',`${learning.goalCount} / ${learning.taskCount}`,'Created in tracker','◎')}</div><section class="card account-panel"><p class="eyebrow">LEARNING PATHS</p><h2>Subject progress</h2>${learning.subjects.length?learning.subjects.map(subject=>`<details class="admin-subject"><summary><strong>${escapeHtml(subject.title)}</strong><span>${subject.solvedCount} / ${subject.exerciseCount} solved · ${adminDuration(subject.studyMinutes)}</span></summary>${subject.topics.map(topic=>`<div class="admin-topic"><strong>${escapeHtml(topic.title)}</strong>${topic.exercises.length?topic.exercises.map(exercise=>`<div class="admin-exercise"><span>${escapeHtml(exercise.title)}</span><span class="badge">${escapeHtml(exercise.status||'To do')}</span>${safeAdminGitHub(exercise.submissionUrl)?`<a href="${escapeHtml(exercise.submissionUrl)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>`:''}</div>`).join(''):'<p class="muted">No exercises yet.</p>'}</div>`).join('')||'<p class="muted">No topics yet.</p>'}</details>`).join(''):'<p class="muted">No study subjects recorded yet.</p>'}</section><section class="card account-panel"><p class="eyebrow">RECENT ACTIVITY</p><h2>Study sessions</h2>${learning.recentSessions.length?learning.recentSessions.map(session=>`<div class="admin-session"><strong>${adminDate(session.date)} · ${adminDuration(session.minutes)} · ${escapeHtml(session.subject)}</strong><p>${escapeHtml(session.summary||'Study session')}</p></div>`).join(''):'<p class="muted">No study sessions logged yet.</p>'}</section></div>`;}
  const students=adminStudents||[],registered=students.filter(student=>student.id&&!student.revoked_at).length,invited=students.filter(student=>!student.id&&!student.revoked_at).length,revoked=students.filter(student=>student.revoked_at).length;
  return `<div class="admin-page"><div class="admin-intro"><div><p class="eyebrow">ADMIN WORKSPACE</p><h2>Students</h2><p class="muted">Track learning progress and manage who can join Daymark.</p></div><div class="settings-actions"><button class="button secondary" type="button" data-admin-refresh>↻ Refresh</button><button class="button primary" type="button" data-admin-invites>+ Manage invites</button></div></div><div class="stats-grid">${stat('Registered',registered,'Active student accounts','◉')}${stat('Invited',invited,'Awaiting registration','↗')}${stat('Access removed',revoked,'Revoked invites','×')}</div><section class="card account-panel"><div class="admin-list-head"><div><p class="eyebrow">STUDENT DIRECTORY</p><h2>All students</h2></div><label>Search students<input id="admin-search" type="search" placeholder="Name or email"></label></div><p id="admin-error" class="error" role="alert">${escapeHtml(adminError)}</p><div id="admin-student-list">${adminStudents?adminRows(students):'<p class="muted">Loading students…</p>'}</div></section></div>`;
}
function safeAdminGitHub(value){try{const url=new URL(value);return url.protocol==='https:'&&url.hostname==='github.com';}catch{return false;}}
async function loadAdminStudents(){try{const result=await platformRequest('/api/admin/students');adminStudents=result.students;adminError='';}catch(error){adminError=error.message;adminStudents=[];}if(page==='admin'&&!adminSelected)render();}
async function loadAdminStudent(studentId){try{const result=await platformRequest(`/api/admin/students/${encodeURIComponent(studentId)}`);adminSelected=result;adminError='';}catch(error){adminError=error.message;adminSelected=null;}if(page==='admin')render();}
function render() { $('#content').innerHTML=page==='study'?`<iframe id="study-frame" class="study-frame" title="Study subjects and exercises" src="study/index.html?embedded=1&v=3${studySubjectId?`&subject=${encodeURIComponent(studySubjectId)}`:''}" loading="eager"></iframe>`:page==='learn'||page==='challenges'?`<iframe id="learn-frame" class="learn-frame" title="${page==='learn'?'Learning Path':'Challenges'}" src="learn/${page==='learn'?'index.html#/learning-path':'challenges/index.html'}" loading="eager"></iframe>`:page==='progress'?`${githubActivityPanel()}${progressPage()}`:({dashboard,goals:goalsPage,tasks:tasksPage,pending:pendingPage,calendar:calendarPage,notes:notesPage,profile:profilePage,settings:settingsPage,admin:adminPage}[page])(); }

function openEditor(type,item=null) {
  editing={type,id:item?.id||null};
  $('#editor-kicker').textContent=type==='goal'?'GOAL MANAGEMENT':'DAILY PLANNING';
  $('#editor-title').textContent=`${item?'Edit':'New'} ${type}`;
  $('#editor-save').textContent=item?'Save changes':`Create ${type}`;
  if(type==='goal') $('#editor-fields').innerHTML=`<div class="form-grid"><label class="wide">Goal title<input name="title" required maxlength="120" value="${escapeHtml(item?.title||'')}"></label><label class="wide">Description<textarea name="description">${escapeHtml(item?.description||'')}</textarea></label><label>Start date<input name="start" type="date" required value="${item?.start||today()}"></label><label>Target completion date<input name="target" type="date" required value="${item?.target||today()}"></label><label>Category<input name="category" maxlength="60" placeholder="AI Learning" value="${escapeHtml(item?.category||'')}"></label><label>Status<select name="status">${['Active','Completed','On Hold'].map(s=>option(s,s,item?.status||'Active')).join('')}</select></label><label>Priority<select name="priority">${['High','Medium','Low'].map(p=>option(p,p,item?.priority||'Medium')).join('')}</select></label></div>`;
  else $('#editor-fields').innerHTML=`<div class="form-grid"><label class="wide">Task title<input name="title" required maxlength="120" value="${escapeHtml(item?.title||'')}"></label><label class="wide">Description<textarea name="description">${escapeHtml(item?.description||'')}</textarea></label><label>Associated goal<select name="goalId">${goalOptions(item?.goalId)}</select></label><label>Task date<input name="date" type="date" required value="${item?.date||selectedDate}"></label><div class="time-fields"><label>Estimated hours<input name="estimateHours" type="number" min="0" max="24" step="1" required value="${Math.floor((Number(item?.minutes??60))/60)}"></label><label>Estimated minutes<input name="estimateMinutes" type="number" min="0" max="59" step="1" required value="${(Number(item?.minutes??60))%60}"></label></div><label>Priority<select name="priority">${['High','Medium','Low'].map(p=>option(p,p,item?.priority||'Medium')).join('')}</select></label><label>Task category<select name="category" id="task-category">${taskCategoryOptions(item?taskCategory(item):'General')}</select></label><label class="wide" id="new-category-field" hidden>New category name<input name="newCategory" maxlength="60" placeholder="e.g. Admin, Health, Work"></label>${item?'':`<label>Schedule<select name="frequency" id="frequency">${option('once','One-time','once')}${option('daily','Every day','once')}${option('weekly','Selected weekdays','once')}${option('custom','Every N days','once')}</select></label><div class="wide" id="recurrence-fields"></div>`}</div>`;
  if(type==='task') $('#editor-fields .form-grid').insertAdjacentHTML('beforeend',`<label class="wide must-do-field"><input name="mustDo" type="checkbox" ${item?.mustDo?'checked':''}> Must do · highlight missed days in the calendar</label>`);
  $('#editor-dialog').showModal();
  $('#editor-fields input[name="title"]').focus();
}
function recurrenceFields() { const f=$('#frequency')?.value, box=$('#recurrence-fields'); if(!box)return; box.innerHTML=f==='weekly'?`<label>Repeat on weekdays</label><div class="toolbar">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((day,i)=>`<label style="white-space:nowrap"><input type="checkbox" name="weekday" value="${i}" style="width:auto;margin-right:5px">${day}</label>`).join('')}</div><label>End date (optional)<input name="end" type="date"></label>`:f==='custom'?`<label>Repeat every N days<input name="interval" type="number" min="1" max="365" value="2" required></label><label>End date (optional)<input name="end" type="date"></label>`:f==='daily'?`<label>End date (optional)<input name="end" type="date"></label>`:''; }
function studyForReport(){return readStudy()||{subjects:[{id:'javascript',title:'JavaScript',description:'JavaScript topics and practice.',order:1},{id:'typescript',title:'TypeScript',description:'Types and application code.',order:2},{id:'playwright',title:'Playwright',description:'Browser automation and testing.',order:3},{id:'jenkins',title:'Jenkins',description:'Build and delivery pipelines.',order:4}],topics:[],exercises:[],sessions:[],selectedSubjectId:'javascript',selectedTopicId:''};}
function renderReportTopics(){const study=studyForReport(),subjectId=$('#report-subject')?.value||'';$('#report-topics').innerHTML=option('','General study', '')+study.topics.filter(topic=>topic.subjectId===subjectId).map(topic=>option(topic.id,topic.title,'')).join('');}
function prepareReportStudy(){const study=studyForReport();$('#report-study-fields').innerHTML=`<p class="eyebrow">ADD TIME TO STUDY</p><p class="help">Actual time creates one Study entry. Choose a subject and topic when relevant; it will not count twice.</p><div class="form-grid"><label>Study subject<select name="studySubjectId" id="report-subject">${option('','General study','')}${study.subjects.map(subject=>option(subject.id,subject.title,'')).join('')}</select></label><label>Topic (optional)<select name="studyTopicId" id="report-topics"></select></label></div>`;renderReportTopics();}
function linkStudyReport(task){const study=studyForReport(),subjectId=task.report.studySubjectId||'',topicId=task.report.studyTopicId||'',minutes=Math.round(Number(task.report.hours)*60);study.sessions=study.sessions.filter(session=>session.sourceTaskId!==task.id&&session.id!==`task:${task.id}`);if(minutes>0)study.sessions.push({id:`task:${task.id}`,sourceTaskId:task.id,subjectId,topicId,date:task.report.date||today(),minutes,summary:task.report.learned,updatedAt:new Date().toISOString()});study.updatedAt=new Date().toISOString();localStorage.setItem('daymark-study-v1',JSON.stringify(study));}
function unlinkStudyReport(taskId){const study=readStudy();if(!study)return;study.sessions=study.sessions.filter(session=>session.sourceTaskId!==taskId&&session.id!==`task:${taskId}`);study.updatedAt=new Date().toISOString();localStorage.setItem('daymark-study-v1',JSON.stringify(study));}
function completeTask(task) { if(completed(task)) { if(task.kind==='learning')unlinkStudyReport(task.id);task.completedAt=null;task.report=null;touch(task);save();render();return; } if(task.kind==='learning') { reporting=task.id; $('#report-title').textContent=task.title; $('#report-form').reset();prepareReportStudy();$('#report-dialog').showModal();return; } task.completedAt=new Date().toISOString();touch(task);save();render(); }
function toggleSkipTask(taskId){const task=data.tasks.find(t=>t.id===taskId);if(!task||!task.templateId)return;task.skippedAt=skipped(task)?null:new Date().toISOString();if(task.skippedAt){if(task.report)unlinkStudyReport(task.id);task.completedAt=null;task.report=null;}touch(task);save();render();}
function submitEditor(event) {
  event.preventDefault(); const form=event.currentTarget, values=Object.fromEntries(new FormData(form).entries());
  if(editing.type==='goal') { if(values.target<values.start) return alert('Target date must be on or after the start date.'); const previous=editing.id?goalById(editing.id):null;const completedAt=values.status==='Completed'?(previous?.completedAt||new Date().toISOString()):null;const goal=touch({id:editing.id||id(),title:values.title.trim(),description:values.description.trim(),start:values.start,target:values.target,category:values.category.trim(),status:values.status,priority:values.priority,createdAt:previous?.createdAt||(!previous?new Date().toISOString():null),completedAt}); if(editing.id) Object.assign(goalById(editing.id),goal); else data.goals.push(goal); }
  else { const estimatedHours=Number(values.estimateHours), estimatedMinutes=Number(values.estimateMinutes); if(!Number.isInteger(estimatedHours)||!Number.isInteger(estimatedMinutes)||estimatedHours<0||estimatedHours>24||estimatedMinutes<0||estimatedMinutes>59||estimatedHours*60+estimatedMinutes>1440) return alert('Enter a time from 0 hours 0 minutes to 24 hours 0 minutes.'); let category=values.category; if(category==='__new__') { const name=values.newCategory?.trim(); if(!name) return alert('Enter a name for the new category.'); category=taskCategories().find(c=>c.toLowerCase()===name.toLowerCase())||name; if(!taskCategories().includes(category)) data.categories.push(category); } const task={title:values.title.trim(),description:values.description.trim(),goalId:values.goalId,date:values.date,minutes:estimatedHours*60+estimatedMinutes,priority:values.priority,category,kind:category==='Learning'?'learning':'general',mustDo:values.mustDo==='on'}; if(editing.id) { const old=data.tasks.find(t=>t.id===editing.id); if(old.templateId && old.date!==task.date){ const template=data.templates.find(t=>t.id===old.templateId); if(template){template.skippedDates=[...(template.skippedDates||[]),old.date];touch(template);} } if(old.completedAt && task.kind==='learning' && !old.report) old.completedAt=null; Object.assign(old,touch(task)); } else if(values.frequency==='once') data.tasks.push(touch({id:id(),...task,templateId:null,completedAt:null,report:null})); else { const days=[...form.querySelectorAll('[name="weekday"]:checked')].map(input=>Number(input.value)); if(values.frequency==='weekly'&&!days.length)return alert('Select at least one weekday.'); if(values.end&&values.end<values.date)return alert('End date must be on or after the task date.'); data.templates.push(touch({id:id(),...task,start:values.date,end:values.end||'',frequency:values.frequency,days,interval:Number(values.interval)||1,skippedDates:[]})); materialize(values.date>today()?values.date:today()); } }
  save(); $('#editor-dialog').close(); render();
}
function deleteTask(taskId) { const task=data.tasks.find(t=>t.id===taskId); if(!task || !confirm(`Delete “${task.title}”${task.templateId?' for this date':''}?`))return; if(task.templateId){const template=data.templates.find(t=>t.id===task.templateId);if(template){template.skippedDates=[...(template.skippedDates||[]),task.date];touch(template);}} if(task.report)unlinkStudyReport(taskId);data.deleted[taskId]=new Date().toISOString();data.tasks=data.tasks.filter(t=>t.id!==taskId); save();render(); }
function deleteGoal(goalId) { const goal=goalById(goalId); if(!goal||!confirm(`Delete “${goal.title}”? Its tasks will remain without an associated goal.`))return; data.deleted[goalId]=new Date().toISOString();data.goals=data.goals.filter(g=>g.id!==goalId); data.tasks.forEach(t=>{if(t.goalId===goalId){t.goalId='';touch(t);}}); data.templates.forEach(t=>{if(t.goalId===goalId){t.goalId='';touch(t);}}); save();render(); }
function deleteTemplate(templateId) { const template=data.templates.find(t=>t.id===templateId); if(!template||!confirm(`Stop the recurring schedule for “${template.title}”? Existing daily tasks will remain.`))return; data.deleted[templateId]=new Date().toISOString();data.templates=data.templates.filter(t=>t.id!==templateId); save();render(); }

// Supabase is optional until the owner supplies a project URL and publishable key.
function cloudReady(){return PLATFORM || Boolean(CLOUD.url&&CLOUD.anonKey);}
async function cloudRequest(path,options={}) { const response=await fetch(`${CLOUD.url}${path}`,{...options,headers:{apikey:CLOUD.anonKey,'Content-Type':'application/json',...(auth?{Authorization:`Bearer ${auth.access_token}`}:{}),...options.headers},body:options.body?JSON.stringify(options.body):undefined}); if(!response.ok){const problem=await response.json().catch(()=>({}));throw new Error(problem.msg||problem.message||problem.error_description||`Sync failed (${response.status})`);} return response.status===204?null:response.json(); }
async function platformRequest(path, options={}) {
  const response=await fetch(path,{method:options.method||'GET',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:options.body?JSON.stringify(options.body):undefined});
  const result=await response.json().catch(()=>({}));
  if(!response.ok){const error=new Error(result.error||result.message||`Request failed (${response.status})`);error.status=response.status;throw error;}
  return result;
}
function mergeData(local,remote) {
  const merged=blank();
  merged.categories=[...new Set([...(remote.categories||[]),...(local.categories||[])])];
  for(const [key,value] of Object.entries({...remote.deleted,...local.deleted}))
    merged.deleted[key]=[local.deleted?.[key],remote.deleted?.[key]].filter(Boolean).sort().at(-1);
  for(const type of ['goals','tasks','templates','notes']) {
    const byId=new Map();
    for(const item of [...(remote[type]||[]),...(local[type]||[])]) {
      const previous=byId.get(item.id);
      if(!previous || (item.updatedAt||'')>=(previous.updatedAt||'')) byId.set(item.id,item);
    }
    merged[type]=[...byId.values()].filter(item=>!merged.deleted[item.id] || merged.deleted[item.id]<(item.updatedAt||'')).sort((a,b)=>a.id.localeCompare(b.id));
  }
  merged.study=mergeStudy(local.study,remote.study);
  return merged;
}
function mergeStudy(local,remote){
  if(!local)return remote||null;if(!remote)return local;
  const primary=(local.updatedAt||'')>=(remote.updatedAt||'')?local:remote;
  const merged={...remote,...local,selectedSubjectId:primary.selectedSubjectId,selectedTopicId:primary.selectedTopicId,updatedAt:[local.updatedAt,remote.updatedAt].filter(Boolean).sort().at(-1)||''};
  merged.deleted={};
  for(const [id,when] of Object.entries({...remote.deleted,...local.deleted}))merged.deleted[id]=[local.deleted?.[id],remote.deleted?.[id]].filter(Boolean).sort().at(-1);
  for(const key of ['subjects','topics','exercises','sessions']){
    const byId=new Map();
    for(const [source,items] of [[remote,remote[key]],[local,local[key]]])for(const item of items||[]){
      const stamped={...item,updatedAt:item.updatedAt||source.updatedAt||''};
      const existing=byId.get(item.id);
      if(!existing||stamped.updatedAt>=existing.updatedAt)byId.set(item.id,stamped);
    }
    merged[key]=[...byId.values()].filter(item=>!merged.deleted[item.id]||merged.deleted[item.id]<item.updatedAt);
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
  if(PLATFORM)return syncPlatform({send});
  if(!auth || !cloudReady()) return {ok:false,message:'Connect your sync account first.'};
  if(syncInFlight) return syncInFlight;
  let needsAnotherPass=false;
  syncInFlight=(async()=>{
    try {
      await refreshAuth();
      const rows=await cloudRequest(`/rest/v1/tracker_data?user_id=eq.${encodeURIComponent(auth.user.id)}&select=content`);
      const remote=rows[0]?.content||blank();
      const local={...data,study:readStudy()};
      const before=JSON.stringify(mergeData(local,local));
      const merged=mergeData(local,remote);
      if(send && (!rows.length || JSON.stringify(merged)!==JSON.stringify(mergeData(remote,remote)))) {
        await cloudRequest('/rest/v1/tracker_data?on_conflict=user_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates'},body:{user_id:auth.user.id,content:merged,updated_at:new Date().toISOString()}});
      }
      const final=mergeData({...data,study:readStudy()},merged);
      needsAnotherPass=JSON.stringify(final)!==JSON.stringify(merged);
      data=final;
      localStorage.setItem(STORAGE_KEY,JSON.stringify(data));
      if(final.study)localStorage.setItem('daymark-study-v1',JSON.stringify(final.study));
      try { const checks=await cloudRequest(`/rest/v1/github_activity?user_id=eq.${encodeURIComponent(auth.user.id)}&select=checked_date,checked_at,repositories&order=checked_date.desc&limit=1`); githubActivity=checks[0]||null; } catch { githubActivity=null; }
      materialize(today());if(page!=='study')render();
      $('#sync-status').textContent='Synced across devices';
      const message=send?'Tracker updated across devices.':before!==JSON.stringify(final)?'Latest data loaded onto this device.':'This device already has the latest available data.';
      return {ok:true,changed:before!==JSON.stringify(final),message};
    } catch(e) { $('#sync-status').textContent='Sync failed';console.error(e);const message=e.message||'Sync failed. Try again.';return {ok:false,message}; }
  })();
  try { return await syncInFlight; } finally { syncInFlight=null;if(needsAnotherPass)setTimeout(syncCloud,0); }
}
async function syncPlatform({send=true}={}) {
  if(!auth)return {ok:false,message:'Sign in to sync.'};
  if(syncInFlight){needsPlatformPass=true;return syncInFlight;}
  syncInFlight=(async()=>{
    try {
      for(let attempt=0;attempt<3;attempt++){
        const snapshot=await platformRequest('/api/data');
        platformRevision=snapshot.revision;
        const local={...data,study:readStudy()}, remote=snapshot.content||blank();
        const merged=mergeData(local,remote);
        if(send && JSON.stringify(merged)!==JSON.stringify(remote)){
          try {const saved=await platformRequest('/api/data',{method:'PUT',body:{content:merged,revision:platformRevision}});platformRevision=saved.revision;}
          catch(error){if(error.status===409)continue;throw error;}
        }
        const final=mergeData({...data,study:readStudy()},merged);
        if(JSON.stringify(final)!==JSON.stringify(merged))needsPlatformPass=true;
        const studyChanged=JSON.stringify(readStudy())!==JSON.stringify(final.study);
        data=final;
        localStorage.setItem(STORAGE_KEY,JSON.stringify(data));
        if(final.study)localStorage.setItem('daymark-study-v1',JSON.stringify(final.study));
        if(studyChanged && page==='study')$('#study-frame')?.contentWindow?.postMessage({type:'daymark-study-refresh'},location.origin);
        materialize(today());if(page!=='study')render();
        $('#sync-status').textContent='Synced across devices';
        return {ok:true,message:'Tracker updated across devices.'};
      }
      throw new Error('Another device is updating. Try again.');
    }catch(error){$('#sync-status').textContent='Sync failed';return {ok:false,message:error.message};}
  })();
  try{return await syncInFlight;}finally{syncInFlight=null;if(needsPlatformPass){needsPlatformPass=false;setTimeout(()=>{if(auth)syncPlatform();},0);}}
}
async function restorePlatform(){
  try{
    const result=await platformRequest('/api/me');
    if(result.isAdmin){location.replace(result.adminPath);return;}
    const previous=localStorage.getItem('daymark-active-account');
    if(previous!==result.id){
      if(!previous && localStorage.getItem(STORAGE_KEY))localStorage.setItem('daymark-unclaimed-backup',JSON.stringify({tracker:data,study:readStudy()}));
      data=blank();localStorage.removeItem(STORAGE_KEY);localStorage.removeItem('daymark-study-v1');
    }
    localStorage.setItem('daymark-active-account',result.id);
    auth={user:{id:result.id,email:result.email,name:result.name,createdAt:result.createdAt},isAdmin:result.isAdmin};
    $('#admin-nav').hidden=!result.isAdmin;
    if(page==='admin'&&!result.isAdmin)setPage('dashboard');
    if(page==='admin'&&result.isAdmin){render();loadAdminStudents();}
    $('#logout-button').hidden=false;$('#mobile-logout').hidden=false;$('#account-email').hidden=false;$('#account-email').textContent=result.email;
    document.documentElement.classList.remove('platform-locked');
    const config=await platformRequest('/api/config');platformGoogle=config.google;
    const unclaimed=localStorage.getItem('daymark-unclaimed-backup');
    if(unclaimed && auth.isAdmin && confirm('This device has tracker data saved before accounts were enabled. Import it into your admin account?')){
      try{const old=JSON.parse(unclaimed);data=mergeData(data,{...blank(),...old.tracker,study:old.study||null});if(data.study)localStorage.setItem('daymark-study-v1',JSON.stringify(data.study));localStorage.removeItem('daymark-unclaimed-backup');}catch{alert('The older local data could not be imported. Your backup is still saved on this device.');}
    }
    await syncPlatform();
  }catch(error){auth=null;$('#admin-nav').hidden=true;document.documentElement.classList.add('platform-locked');if(!localStorage.getItem('daymark-active-account') && localStorage.getItem(STORAGE_KEY))localStorage.setItem('daymark-unclaimed-backup',JSON.stringify({tracker:data,study:readStudy()}));data=blank();localStorage.removeItem(STORAGE_KEY);localStorage.removeItem('daymark-study-v1');$('#sync-status').textContent='Sign in to sync';location.replace('/login.html');}
  finally{document.documentElement.classList.remove('platform-loading');}
}
function showSync() {
  if(PLATFORM){showPlatformAccount();return;}
  $('#sync-content').innerHTML=cloudReady()?auth?`<p class="notice">Signed in as ${escapeHtml(auth.user?.email||'your account')}. Goals, tasks, notes, and Study sync while this tracker is open.</p><div class="modal-actions"><button class="button danger" id="sign-out">Sign out</button></div>`:`<p class="help">Use the same account on your laptop and phone to keep both devices up to date.</p><div class="auth-grid"><form id="sync-form" class="sync-form"><h3>Sign in</h3><label>Email<input name="email" type="email" required autocomplete="email"></label><label>Password<input name="password" type="password" required minlength="8" autocomplete="current-password"></label><button class="button primary" type="submit">Sign in & sync</button></form><form id="register-form" class="sync-form"><h3>Create account</h3><label>Email<input name="email" type="email" required autocomplete="email"></label><label>Password<input name="password" type="password" required minlength="8" autocomplete="new-password"></label><button class="button secondary" type="submit">Register</button></form></div><div class="auth-google"><button class="button secondary" type="button" id="google-sign-in">Continue with Google</button></div><p id="sync-error" class="error" role="alert"></p><p id="sync-message" class="help" role="status"></p>`:`<p class="notice">Accounts are being prepared for Cloudflare hosting. This GitHub Pages version still saves on this device until the authentication project is connected.</p>`;
  $('#sync-dialog').showModal();
}
function showPlatformAccount(){
  if(!auth){location.href='/login.html';return;}
  $('#sync-content').innerHTML=`<p class="notice">Signed in as ${escapeHtml(auth.user.email)}. Your tracker syncs to this account.</p><div class="modal-actions">${auth.isAdmin?'<button class="button secondary" id="admin-panel" type="button">Manage students</button>':''}<button class="button danger" id="sign-out" type="button">Sign out</button></div><p id="sync-error" class="error" role="alert"></p>`;
  if(!$('#sync-dialog').open)$('#sync-dialog').showModal();
  $('#sync-dialog [data-close]').hidden=!auth;
}
async function showAdminPanel(){
  try{const result=await platformRequest('/api/admin/invites');
    $('#sync-content').innerHTML=`<div class="admin-panel"><p class="help">Add student email addresses. Each new student gets a one-time code that appears once; share it privately.</p><form id="admin-invite-form"><label>Student emails (one per line or comma separated)<textarea name="emails" required rows="5" placeholder="student@example.com"></textarea></label><button class="button primary" type="submit">Add students & generate codes</button></form><div id="admin-codes" class="notice" hidden></div><h3>Allowed students · ${result.invites.filter(row=>!row.revoked_at).length}</h3><div class="admin-list">${result.invites.map(row=>`<div class="admin-row"><span>${escapeHtml(row.email)} · ${row.revoked_at?'Revoked':row.used_at?'Registered':'Invited'}</span>${row.revoked_at?'':`<button class="button secondary" data-revoke="${escapeHtml(row.email)}" type="button">Remove access</button>`}</div>`).join('')||'<p>No students added yet.</p>'}</div><div class="modal-actions"><button class="button secondary" id="admin-back" type="button">Back</button></div><p id="sync-error" class="error" role="alert"></p></div>`;
  }catch(error){$('#sync-error').textContent=error.message;}
}
async function signOutPlatform(){try{await platformRequest('/api/auth/sign-out',{method:'POST'});}catch(error){alert(`Could not log out: ${error.message}`);return;}auth=null;data=blank();githubActivity=null;localStorage.removeItem(STORAGE_KEY);localStorage.removeItem('daymark-study-v1');localStorage.removeItem('daymark-active-account');location.replace('/login.html');}
async function signIn(event) { event.preventDefault(); const form=new FormData(event.currentTarget); $('#sync-error').textContent=''; try { if(PLATFORM){await platformRequest('/api/auth/sign-in/email',{method:'POST',body:{email:form.get('email'),password:form.get('password')}});await restorePlatform();if(auth)$('#sync-dialog').close();return;} auth=await cloudRequest('/auth/v1/token?grant_type=password',{method:'POST',body:{email:form.get('email'),password:form.get('password')}}); sessionStorage.setItem('daymark-auth',JSON.stringify(auth)); await syncCloud(); $('#sync-dialog').close(); } catch(e) { $('#sync-error').textContent=e.message; } }
async function registerAccount(event){event.preventDefault();const form=new FormData(event.currentTarget);$('#sync-error').textContent='';$('#sync-message').textContent='';try{if(PLATFORM){const email=String(form.get('email')).trim();if(email.toLowerCase()==='qaevolveofficial@gmail.com')await platformRequest('/api/admin/bootstrap',{method:'POST',body:{email,code:form.get('code')}});const result=await platformRequest('/api/register',{method:'POST',body:{name:form.get('name'),email,code:form.get('code'),password:form.get('password')}});$('#sync-message').textContent=result.message;return;}const result=await cloudRequest('/auth/v1/signup',{method:'POST',body:{email:form.get('email'),password:form.get('password')}});if(result.access_token){auth=result;sessionStorage.setItem('daymark-auth',JSON.stringify(auth));await syncCloud();$('#sync-dialog').close();}else $('#sync-message').textContent='Account created. Check your email for a confirmation link, then sign in.';}catch(error){$('#sync-error').textContent=error.message;}}
function googleSignIn(){if(!cloudReady())return;if(PLATFORM){platformRequest('/api/auth/sign-in/social',{method:'POST',body:{provider:'google',callbackURL:location.origin+location.pathname}}).then(result=>{if(result.url)location.href=result.url;}).catch(error=>{$('#sync-error').textContent=error.message;});return;}const redirect=`${location.origin}${location.pathname}`;location.href=`${CLOUD.url}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(redirect)}`;}
async function consumeOAuthRedirect(){if(!location.hash.startsWith('#access_token='))return false;const params=new URLSearchParams(location.hash.slice(1));const token=params.get('access_token'),refresh=params.get('refresh_token');history.replaceState(null,'',`${location.pathname}#/dashboard`);if(!token||!refresh)return false;auth={access_token:token,refresh_token:refresh,expires_at:Math.floor(Date.now()/1000)+Number(params.get('expires_in')||3600)};try{auth.user=await cloudRequest('/auth/v1/user');sessionStorage.setItem('daymark-auth',JSON.stringify(auth));await syncCloud();return true;}catch(error){auth=null;$('#sync-status').textContent='Sign in failed';return false;}}
async function restoreAuth() { if(PLATFORM){await restorePlatform();return;} if(!cloudReady())return; try { auth=JSON.parse(sessionStorage.getItem('daymark-auth')||'null'); if(auth)await syncCloud(); }catch {auth=null;sessionStorage.removeItem('daymark-auth');$('#sync-status').textContent='Sign in to sync';} }

$('#navigation').addEventListener('click',e=>{const button=e.target.closest('[data-page]');if(button)setPage(button.dataset.page);});
window.addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==$('#learn-frame')?.contentWindow||e.data?.type!=='daymark-learn-page')return;
  const next=e.data.page;
  if(!['learn','challenges'].includes(next)||page===next)return;
  page=next;
  document.querySelectorAll('[data-page]').forEach(button=>button.classList.toggle('active',button.dataset.page===page));
  $('#page-title').textContent=next==='learn'?'Learning Path':'Challenges';
  $('#page-subtitle').textContent=next==='learn'?'Learn JavaScript one chapter at a time':'Practice with blocks or code';
  writeRoute(true);
});
window.addEventListener('message',e=>{
  const frame=$('#study-frame');if(e.origin!==location.origin||e.source!==frame?.contentWindow)return;
  if(e.data?.type==='daymark-study-dialog'){frame.scrollIntoView({block:'start'});return;}
  if(e.data?.type==='daymark-study-route'){studySubjectId=e.data.subjectId||'';writeRoute();return;}
  if(e.data?.type==='daymark-study-changed'){if(auth){clearTimeout(syncTimer);syncTimer=setTimeout(syncCloud,900);}return;}
  if(e.data?.type==='daymark-study-height'){const height=Number(e.data.height);if(Number.isFinite(height)&&height>0)frame.style.height=`${Math.min(Math.max(height+2,500),50000)}px`;}
});
$('#content').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.go)setPage(b.dataset.go);
  else if(b.hasAttribute('data-backup'))downloadBackup();
  else if(b.hasAttribute('data-restore'))$('#restore-file').click();
  else if(b.hasAttribute('data-account'))showSync();
  else if(b.hasAttribute('data-admin'))setPage('admin');
  else if(b.hasAttribute('data-admin-invites')){showPlatformAccount();showAdminPanel();}
  else if(b.hasAttribute('data-admin-refresh')){adminStudents=null;adminSelected=null;render();loadAdminStudents();}
  else if(b.hasAttribute('data-admin-back')){adminSelected=null;render();}
  else if(b.dataset.adminStudent){adminSelected=null;$('#admin-student-list').innerHTML='<p class="muted">Loading progress…</p>';loadAdminStudent(b.dataset.adminStudent);}
  else if(b.hasAttribute('data-sync-now')){if(!auth){showSync();return;}b.disabled=true;syncCloud().then(result=>{const message=$('#settings-message');if(message)message.textContent=result.message;b.disabled=false;});}
  else if(b.hasAttribute('data-new-goal'))openEditor('goal');
  else if(b.hasAttribute('data-new-task'))openEditor('task');
  else if(b.dataset.toggleGoal)toggleGoal(b.dataset.toggleGoal);
  else if(b.dataset.skipTask)toggleSkipTask(b.dataset.skipTask);
  else if(b.hasAttribute('data-new-note'))openNoteEditor();
  else if(b.dataset.editNote)openNoteEditor(data.notes.find(note=>note.id===b.dataset.editNote));
  else if(b.dataset.deleteNote)deleteNote(b.dataset.deleteNote);
  else if(b.dataset.editGoal)openEditor('goal',goalById(b.dataset.editGoal));
  else if(b.dataset.editTask)openEditor('task',data.tasks.find(t=>t.id===b.dataset.editTask));
  else if(b.dataset.deleteGoal)deleteGoal(b.dataset.deleteGoal);
  else if(b.dataset.deleteTask)deleteTask(b.dataset.deleteTask);
  else if(b.dataset.deleteTemplate)deleteTemplate(b.dataset.deleteTemplate);
  else if(b.dataset.calendarDate){selectedDate=b.dataset.calendarDate;render();writeRoute();}
  else if(b.dataset.monthShift){const d=parseDate(selectedDate);d.setMonth(d.getMonth()+Number(b.dataset.monthShift),1);selectedDate=dateKey(d);render();writeRoute();}
  else if(b.dataset.shiftDate){selectedDate=addDays(selectedDate,Number(b.dataset.shiftDate));if(page==='pending')pendingRange='date';materialize(selectedDate);render();writeRoute();}
  else if(b.hasAttribute('data-today')){selectedDate=today();if(page==='pending')pendingRange='date';render();writeRoute();}
  else if(b.dataset.range){pendingRange=b.dataset.range;render();}
});
$('#content').addEventListener('change',e=>{const el=e.target;if(el.dataset.complete)completeTask(data.tasks.find(t=>t.id===el.dataset.complete));else if(el.id==='date-picker'){selectedDate=el.value;if(page==='pending')pendingRange='date';materialize(selectedDate);render();writeRoute();}else if(el.id==='pending-goal'){pendingGoal=el.value;render();}else if(el.id==='pending-priority'){pendingPriority=el.value;render();}});
$('#content').addEventListener('input',e=>{if(e.target.id==='admin-search'){const query=e.target.value.trim().toLowerCase(),list=$('#admin-student-list');if(list)list.innerHTML=adminRows((adminStudents||[]).filter(student=>`${student.name||''} ${student.email}`.toLowerCase().includes(query)));}});
$('#editor-fields').addEventListener('change',e=>{if(e.target.id==='frequency')recurrenceFields();else if(e.target.id==='task-category'){const field=$('#new-category-field');field.hidden=e.target.value!=='__new__';if(!field.hidden)field.querySelector('input').focus();}});
$('#editor-form').addEventListener('submit',submitEditor);
$('#report-study-fields').addEventListener('change',e=>{if(e.target.id==='report-subject')renderReportTopics();});
$('#report-form').addEventListener('submit',e=>{e.preventDefault();const task=data.tasks.find(t=>t.id===reporting),v=Object.fromEntries(new FormData(e.currentTarget).entries());if(!task)return;task.report={learned:v.learned.trim(),topics:v.topics.trim(),hours:Number(v.hours),exercises:v.exercises.trim(),difficulties:v.difficulties.trim(),tomorrow:v.tomorrow.trim(),studySubjectId:v.studySubjectId||'',studyTopicId:v.studyTopicId||'',date:today()};task.completedAt=new Date().toISOString();touch(task);try{linkStudyReport(task);}catch(error){alert('Your task was completed, but Study time could not be saved: '+error.message);}save();$('#report-dialog').close();render();});
$('#note-form').addEventListener('submit',saveNote);
$('#content').addEventListener('submit',async e=>{if(e.target.id!=='profile-form')return;e.preventDefault();const form=e.target,message=$('#profile-message'),button=form.querySelector('[type="submit"]'),name=String(new FormData(form).get('name')||'').trim();if(!PLATFORM||!auth)return;button.disabled=true;message.textContent='Saving…';try{const result=await platformRequest('/api/me',{method:'PATCH',body:{name}});auth.user.name=result.name;render();$('#profile-message').textContent='Profile saved. Your name will appear on your other devices.';}catch(error){message.textContent=error.message;button.disabled=false;}});
document.addEventListener('click',e=>{if(e.target.closest('[data-close]')){const dialog=e.target.closest('dialog');if(PLATFORM&&!auth&&dialog?.id==='sync-dialog')return;dialog.close();}});
$('#sync-dialog').addEventListener('cancel',e=>{if(PLATFORM&&!auth)e.preventDefault();});
$('#sync-dialog').addEventListener('close',()=>{if(page==='admin'&&auth?.isAdmin)loadAdminStudents();});
$('#header-add').addEventListener('click',()=>openEditor('task'));
$('#logout-button').addEventListener('click',signOutPlatform);
$('#mobile-logout').addEventListener('click',signOutPlatform);
$('#mobile-profile').addEventListener('click',()=>setPage('profile'));
$('#mobile-settings').addEventListener('click',()=>setPage('settings'));
$('#restore-file').addEventListener('change',e=>restoreBackup(e.target.files[0]));
$('#sync-content').addEventListener('submit',async e=>{if(e.target.id==='sync-form')signIn(e);else if(e.target.id==='register-form')registerAccount(e);else if(e.target.id==='admin-invite-form'){e.preventDefault();try{const result=await platformRequest('/api/admin/invites',{method:'POST',body:{emails:new FormData(e.target).get('emails')}});const box=$('#admin-codes');box.hidden=false;box.innerHTML=`<strong>Copy these codes now. They will not be shown again.</strong><textarea readonly rows="${Math.min(12,result.invites.length+1)}">${result.invites.map(row=>`${row.email},${row.code||'Already registered — Google or existing password sign-in'}`).join('\n')}</textarea><button class="button secondary" id="copy-admin-codes" type="button">Copy codes</button>`;}catch(error){$('#sync-error').textContent=error.message;}}});
$('#sync-content').addEventListener('click',async e=>{if(e.target.id==='google-sign-in')googleSignIn();else if(e.target.id==='sign-out'){if(PLATFORM){await signOutPlatform();return;}auth=null;githubActivity=null;sessionStorage.removeItem('daymark-auth');$('#sync-dialog').close();$('#sync-status').textContent='Saved on this device';render();}else if(e.target.id==='admin-panel')showAdminPanel();else if(e.target.id==='admin-back')showPlatformAccount();else if(e.target.id==='copy-admin-codes')navigator.clipboard?.writeText($('#admin-codes textarea').value);else if(e.target.dataset.revoke){if(!confirm(`Remove access for ${e.target.dataset.revoke}?`))return;try{await platformRequest('/api/admin/invites',{method:'DELETE',body:{email:e.target.dataset.revoke}});showAdminPanel();}catch(error){$('#sync-error').textContent=error.message;}}});
window.addEventListener('focus',()=>{if(auth)syncCloud();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&auth)syncCloud();});
setInterval(()=>{if(auth&&!document.hidden)syncCloud();},PLATFORM?600000:30000);
function navigateRoute(){const before=page,subject=studySubjectId,next=readRoute();if(before==='study'&&next==='study'&&$('#study-frame')){$('#study-frame').contentWindow?.postMessage({type:'daymark-study-navigate',subjectId:studySubjectId},location.origin);return;}setPage(next,true);}
window.addEventListener('popstate',navigateRoute);
window.addEventListener('hashchange',navigateRoute);
const oauthRedirect=location.hash.startsWith('#access_token=');
if(oauthRedirect)consumeOAuthRedirect();
setPage(readRoute(),true);writeRoute(true);
if(!oauthRedirect)restoreAuth();
