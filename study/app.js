const STORAGE_KEY = 'daymark-study-v1';
const STATUSES = ['To do', 'In progress', 'Solved'];
const $ = selector => document.querySelector(selector);
let state;
let editing = null;
let pendingImport = null;
let view = 'home';
let submittingExerciseId = '';

function uid(prefix) {
  return `${prefix}-${typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)}`;
}
function localDate(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function sampleData() {
  const subjects = [
    { id: 'javascript', title: 'JavaScript', description: 'Build strong fundamentals for interactive web apps.', order: 1 },
    { id: 'typescript', title: 'TypeScript', description: 'Learn types and safer application code.', order: 2 },
    { id: 'playwright', title: 'Playwright', description: 'Automate and test real browser journeys.', order: 3 },
    { id: 'jenkins', title: 'Jenkins', description: 'Practice build pipelines and continuous integration.', order: 4 }
  ];
  const topics = [
    { id: 'variables', title: 'Variables & data types', description: 'Understand values, let, const, strings, numbers, and booleans.', order: 1, resourceUrl: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Variables', reviewedAt: localDate(-6) },
    { id: 'conditions', title: 'Conditions & loops', description: 'Make decisions and repeat work with if, for, and while.', order: 2, resourceUrl: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Conditionals', reviewedAt: localDate(-4) },
    { id: 'arrays', title: 'Arrays & array methods', description: 'Store lists of values and practice map, filter, find, and reduce.', order: 3, resourceUrl: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Arrays', reviewedAt: localDate(-1) },
    { id: 'functions', title: 'Functions', description: 'Write reusable blocks of JavaScript and return results.', order: 4, resourceUrl: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Functions', reviewedAt: '' },
    { id: 'dom', title: 'DOM & events', description: 'Connect JavaScript to buttons, forms, and page content.', order: 5, resourceUrl: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/DOM_scripting', reviewedAt: '' },
    { id: 'ts-types', subjectId: 'typescript', title: 'Types & interfaces', description: 'Describe values and object shapes with TypeScript.', order: 1, resourceUrl: '', reviewedAt: '' },
    { id: 'pw-locators', subjectId: 'playwright', title: 'Locators & assertions', description: 'Find elements and verify browser behavior.', order: 1, resourceUrl: '', reviewedAt: '' },
    { id: 'jenkins-pipeline', subjectId: 'jenkins', title: 'Your first pipeline', description: 'Understand stages, steps, and a Jenkinsfile.', order: 1, resourceUrl: '', reviewedAt: '' }
  ];
  topics.forEach(topic => { if (!topic.subjectId) topic.subjectId = 'javascript'; });
  const make = (topicId, id, title, status, description, solution = '', githubUrl = '', notes = '') => ({ id, topicId, title, status, description, solution, githubUrl, notes, createdAt: localDate(-7) });
  const exercises = [
    make('variables','v1','Create a profile object','Solved','Create an object with name, age, and learning goal. Print each value.','const profile = { name: "Dipak", age: 25, goal: "Learn JavaScript" };\nconsole.log(profile.name);'),
    make('variables','v2','Convert minutes to hours','Solved','Given a number of minutes, calculate hours and remaining minutes.'),
    make('variables','v3','Compare two values','Solved','Compare two numbers and display which is larger.'),
    make('conditions','c1','Check a student grade','Solved','Return a grade based on a numeric score.'),
    make('conditions','c2','Print even numbers','Solved','Use a loop to print even numbers from 1 to 20.'),
    make('conditions','c3','FizzBuzz','Solved','Print numbers 1 to 30, replacing multiples of 3 or 5.'),
    make('conditions','c4','Nested loop grid','Solved','Print a 3 by 3 grid using nested loops.'),
    make('arrays','a1','Find the largest number','Solved','Write a function that returns the largest number from an array.', 'function largest(items) { return Math.max(...items); }', 'https://github.com/', 'Remember the empty-array case.'),
    make('arrays','a2','Remove duplicate values','Solved','Return a new array containing each value only once.'),
    make('arrays','a3','Filter even numbers','In progress','Given [1, 2, 3, 4, 5, 6], use filter() to return [2, 4, 6].'),
    make('arrays','a4','Map names to uppercase','To do','Convert an array of names to uppercase strings.'),
    make('arrays','a5','Calculate total price','To do','Use reduce() to add prices in a shopping cart.'),
    make('ts-types','ts1','Type a user profile','To do','Create a TypeScript type for a user profile.'),
    make('ts-types','ts2','Write a typed function','To do','Add parameter and return types to a function.'),
    make('pw-locators','pw1','Find a login button','To do','Use a role-based locator to find a login button.'),
    make('jenkins-pipeline','j1','Create a two-stage pipeline','To do','Add build and test stages to a Jenkinsfile.')
  ];
  const sessions = [
    { id: 's1', topicId: 'arrays', date: localDate(0), minutes: 50, summary: 'Practiced map and filter. Need another example of reduce.' },
    { id: 's2', topicId: 'conditions', date: localDate(-1), minutes: 80, summary: 'Completed loop exercises.' },
    { id: 's3', topicId: 'arrays', date: localDate(-3), minutes: 65, summary: 'Started array methods.' },
    { id: 's4', topicId: 'variables', date: localDate(-5), minutes: 75, summary: 'Reviewed data types.' }
  ];
  return { subjects, topics, exercises, sessions, selectedSubjectId: 'javascript', selectedTopicId: 'arrays' };
}
function initialData() {
  return {
    subjects: [
      { id: 'javascript', title: 'JavaScript', description: 'JavaScript topics and practice.', order: 1 },
      { id: 'typescript', title: 'TypeScript', description: 'Types and application code.', order: 2 },
      { id: 'playwright', title: 'Playwright', description: 'Browser automation and testing.', order: 3 },
      { id: 'jenkins', title: 'Jenkins', description: 'Build and delivery pipelines.', order: 4 }
    ], topics: [], exercises: [], sessions: [], selectedSubjectId: 'javascript', selectedTopicId: ''
  };
}
function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}
function validUrl(raw) {
  if (!String(raw || '').trim()) return '';
  try { const url = new URL(String(raw).trim()); return ['https:', 'http:'].includes(url.protocol) ? url.href : ''; } catch { return ''; }
}
function validGitHubUrl(raw) {
  const url = validUrl(raw);
  return url && ['github.com', 'www.github.com', 'gist.github.com'].includes(new URL(url).hostname.toLowerCase()) ? url : '';
}
function validSubmissionUrl(raw) {
  const url=validGitHubUrl(raw);
  if(!url)return '';
  const parsed=new URL(url),parts=parsed.pathname.split('/').filter(Boolean);
  return ['github.com','www.github.com'].includes(parsed.hostname.toLowerCase())&&parts.length>=2?url:'';
}
function formatDate(iso) {
  if (!iso) return '';
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
function formatMinutes(minutes) {
  const value = Number(minutes) || 0;
  return `${Math.floor(value / 60)}h ${String(value % 60).padStart(2, '0')}m`;
}
function topicExercises(topicId) { return state.exercises.filter(exercise => exercise.topicId === topicId); }
function topicById(id) { return state.topics.find(topic => topic.id === id); }
function subjectById(id) { return state.subjects.find(subject => subject.id === id); }
function sortedSubjects() { return [...state.subjects].sort((a, b) => Number(a.order) - Number(b.order) || a.title.localeCompare(b.title)); }
function subjectTopics(subjectId) { return state.topics.filter(topic => topic.subjectId === subjectId); }
function subjectExercises(subjectId) { const ids = new Set(subjectTopics(subjectId).map(topic => topic.id)); return state.exercises.filter(ex => ids.has(ex.topicId)); }
function subjectSessions(subjectId) { const ids = new Set(subjectTopics(subjectId).map(topic => topic.id)); return state.sessions.filter(session => session.subjectId === subjectId || ids.has(session.topicId)); }
function sortedTopics(subjectId = state.selectedSubjectId) { return subjectTopics(subjectId).sort((a, b) => Number(a.order) - Number(b.order) || a.title.localeCompare(b.title)); }
function inferredTechnology(title) {
  const key = String(title || '').trim().toLowerCase().replace(/\s+/g, '');
  return { typescript: 'TypeScript', playwright: 'Playwright', jenkins: 'Jenkins' }[key] || '';
}
function upgradeState(saved) {
  if (!Array.isArray(saved.subjects)) {
    saved.subjects = [{ id: 'javascript', title: 'JavaScript', description: 'JavaScript study path', order: 1 }];
    for (const topic of saved.topics) {
      const technology = inferredTechnology(topic.title);
      if (technology) {
        const id = technology.toLowerCase();
        if (!saved.subjects.some(subject => subject.id === id)) saved.subjects.push({ id, title: technology, description: '', order: saved.subjects.length + 1 });
        topic.subjectId = id;
      } else topic.subjectId = 'javascript';
    }
  }
  const fallback = saved.subjects.find(subject => subject.id === 'javascript')?.id || saved.subjects[0]?.id || '';
  for (const topic of saved.topics) if (!saved.subjects.some(subject => subject.id === topic.subjectId)) topic.subjectId = fallback;
  if (!saved.subjects.some(subject => subject.id === saved.selectedSubjectId)) saved.selectedSubjectId = saved.topics.find(topic => topic.id === saved.selectedTopicId)?.subjectId || fallback;
  return saved;
}
function save(contentChanged = true) {
  if (contentChanged) state.updatedAt = new Date().toISOString();
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); if (contentChanged && typeof window !== 'undefined' && window.parent !== window) window.parent.postMessage({ type: 'daymark-study-changed' }, location.origin); }
  catch { alert('The browser could not save your study data. Export a backup before closing the page.'); }
}
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.topics) && Array.isArray(saved.exercises) && Array.isArray(saved.sessions)) return upgradeState(saved);
  } catch { /* Invalid preview data starts with the sample. */ }
  return initialData();
}
function render() {
  if (!subjectById(state.selectedSubjectId)) state.selectedSubjectId = sortedSubjects()[0]?.id || '';
  if (topicById(state.selectedTopicId)?.subjectId !== state.selectedSubjectId) state.selectedTopicId = sortedTopics()[0]?.id || '';
  $('#home-view').hidden = view !== 'home';
  $('#subject-view').hidden = view !== 'subject';
  $('#page-title').textContent = view === 'home' ? 'Your study subjects' : subjectById(state.selectedSubjectId)?.title || 'Study subject';
  $('#page-subtitle').textContent = view === 'home' ? 'Every technology has its own topics and progress.' : 'Explore this subject’s topics, exercises, sessions, and revision.';
  const solved = state.exercises.filter(exercise => exercise.status === 'Solved').length;
  const total = state.exercises.length;
  const percent = total ? Math.round(solved / total * 100) : 0;
  $('#hero-percent').textContent = `${percent}%`;
  $('.ring').style.setProperty('--progress', `${percent}%`);
  const weekStart = new Date(); weekStart.setDate(weekStart.getDate() - 6); weekStart.setHours(0,0,0,0);
  const weekMinutes = state.sessions.filter(session => new Date(`${session.date}T00:00:00`) >= weekStart).reduce((sum, session) => sum + Number(session.minutes || 0), 0);
  $('#stats').innerHTML = `<div class="stat"><span class="stat-icon">◎</span><small>Study subjects</small><strong>${state.subjects.length}</strong><span>Separate technology paths</span></div><div class="stat"><span class="stat-icon teal">✓</span><small>Overall study progress</small><strong>${solved} / ${total}</strong><span>${percent}% of all exercises solved</span></div><div class="stat"><span class="stat-icon amber">◷</span><small>Study time · last 7 days</small><strong>${formatMinutes(weekMinutes)}</strong><span>Across all subjects</span></div><div class="stat"><span class="stat-icon rose">↻</span><small>Revision due</small><strong>${dueTopics().length}</strong><span>Across all subjects</span></div>`;
  $('#subject-grid').innerHTML = sortedSubjects().map((subject, index) => {
    const topics = subjectTopics(subject.id), exercises = subjectExercises(subject.id), done = exercises.filter(ex => ex.status === 'Solved').length;
    const subjectPercent = exercises.length ? Math.round(done / exercises.length * 100) : 0;
    const minutes = subjectSessions(subject.id).reduce((sum, session) => sum + Number(session.minutes || 0), 0);
    const initials = subject.title.split(/\s+/).map(word => word[0]).join('').slice(0, 2).toUpperCase();
    return `<div class="subject-card tone-${index % 4}" data-subject-id="${esc(subject.id)}"><button type="button" class="subject-drag-handle" data-drag-subject="${esc(subject.id)}" aria-label="Move ${esc(subject.title)}; use arrow keys or drag" title="Drag to reorder, or use arrow keys">⠿</button><button type="button" class="subject-card-open" data-action="open-subject" data-id="${esc(subject.id)}"><span class="subject-card-top"><span class="subject-glyph">${esc(initials)}</span><span class="subject-open">↗</span></span><strong>${esc(subject.title)}</strong><span class="subject-description">${esc(subject.description || 'Your own learning path')}</span><span class="subject-card-stats"><span>${topics.length} topics</span><span>${done} / ${exercises.length} exercises</span><span>${formatMinutes(minutes)} studied</span></span><span class="subject-progress"><i style="width:${subjectPercent}%"></i></span><span class="subject-percent">${subjectPercent}% exercises solved</span></button></div>`;
  }).join('') || '<div class="panel empty"><strong>No study subjects yet</strong>Use “New subject” to create your first technology path.</div>';
  const subject = subjectById(state.selectedSubjectId);
  const subjectEx = subject ? subjectExercises(subject.id) : [], subjectDone = subjectEx.filter(ex => ex.status === 'Solved').length;
  const subjectMinutes = subject ? subjectSessions(subject.id).reduce((sum, session) => sum + Number(session.minutes || 0), 0) : 0;
  $('#subject-heading').innerHTML = subject ? `<div><p class="eyebrow">STUDY SUBJECT</p><h2>${esc(subject.title)}</h2><p>${esc(subject.description || 'Add a description to explain what you want to learn.')}</p></div><div><button type="button" class="button secondary" data-action="edit-subject" data-id="${esc(subject.id)}">Edit</button><button type="button" class="button secondary" data-action="delete-subject" data-id="${esc(subject.id)}">Delete</button><button type="button" class="button primary" data-action="new-topic">+ New topic</button></div>` : '';
  $('#subject-stats').innerHTML = `<div class="stat"><small>Topics</small><strong>${subject ? subjectTopics(subject.id).length : 0}</strong><span>In this subject</span></div><div class="stat"><small>Exercises solved</small><strong>${subjectDone} / ${subjectEx.length}</strong><span>${subjectEx.length ? Math.round(subjectDone / subjectEx.length * 100) : 0}% complete</span></div><div class="stat"><small>Study time</small><strong>${formatMinutes(subjectMinutes)}</strong><span>All recorded sessions</span></div><div class="stat"><small>Revision due</small><strong>${subject ? dueTopics(subject.id).length : 0}</strong><span>Topics to revisit</span></div>`;
  $('#topic-list').innerHTML = sortedTopics().map((topic, index) => {
    const exercises = topicExercises(topic.id), done = exercises.filter(ex => ex.status === 'Solved').length;
    return `<button type="button" class="topic-row ${topic.id === state.selectedTopicId ? 'selected' : ''} ${exercises.length && done === exercises.length ? 'finished' : ''}" data-action="select-topic" data-id="${esc(topic.id)}"><span class="topic-mark">${exercises.length && done === exercises.length ? '✓' : String(index + 1).padStart(2, '0')}</span><span class="topic-copy"><strong>${esc(topic.title)}</strong><small>${done} of ${exercises.length} exercises solved</small></span><span class="topic-arrow">›</span></button>`;
  }).join('') || '<div class="empty"><strong>No topics yet</strong>Add the first topic for this subject.</div>';
  renderTopic(); renderSessions(); renderReview();
  if(typeof window!=='undefined'&&window.parent!==window)window.parent.postMessage({type:'daymark-study-route',subjectId:view==='subject'?state.selectedSubjectId:''},location.origin);
}
function renderTopic() {
  const topic = topicById(state.selectedTopicId);
  if (!topic) { $('#topic-detail').innerHTML = '<div class="empty"><strong>Choose a topic</strong>Topics and exercises will appear here.</div>'; return; }
  const exercises = topicExercises(topic.id), done = exercises.filter(ex => ex.status === 'Solved').length;
  const percent = exercises.length ? Math.round(done / exercises.length * 100) : 0;
  const link = validUrl(topic.resourceUrl);
  const lastStudy = [topic.reviewedAt, ...state.sessions.filter(session => session.topicId === topic.id).map(session => session.date)].filter(Boolean).sort().at(-1);
  $('#topic-detail').innerHTML = `<div class="detail-head"><div><p class="eyebrow">SELECTED TOPIC</p><h2>${esc(topic.title)}</h2><p>${esc(topic.description) || 'Add a short description of what you want to learn.'}</p></div><div class="detail-actions"><button type="button" class="text-action" data-action="edit-topic" data-id="${esc(topic.id)}">Edit</button><button type="button" class="text-action" data-action="delete-topic" data-id="${esc(topic.id)}">Delete</button></div></div><div class="topic-activity"><span>${lastStudy ? `Last studied or reviewed ${esc(formatDate(lastStudy))} · Next review ${esc(formatDate(addStudyDays(lastStudy, 3)))}` : 'No study logged yet'}</span><button type="button" class="button secondary" data-action="new-session" data-id="${esc(topic.id)}">+ Log study time</button><button type="button" class="button secondary" data-action="mark-reviewed" data-id="${esc(topic.id)}">↻ Mark reviewed today</button></div><div class="detail-progress"><div class="progress-track"><i style="width:${percent}%"></i></div><span>${done} of ${exercises.length} solved</span></div>${link ? `<a class="resource-link" href="${esc(link)}" target="_blank" rel="noopener noreferrer">Learning resource ↗</a>` : ''}<div class="section-rule"><h3>Exercises in this topic</h3><button type="button" class="text-action" data-action="new-exercise" data-id="${esc(topic.id)}">+ Add exercise</button></div>${exercises.map(ex => `<button type="button" class="exercise-row" data-action="view-exercise" data-id="${esc(ex.id)}"><span class="status-dot ${ex.status === 'Solved' ? 'solved' : ex.status === 'In progress' ? 'progress' : ''}">${ex.status === 'Solved' ? '✓' : ex.status === 'In progress' ? '◐' : ''}</span><span class="exercise-copy"><strong>${esc(ex.title)}</strong><small>${esc(ex.status)}${ex.githubUrl ? ' · GitHub link' : ''}${ex.notes ? ' · Notes' : ''}</small></span><span class="exercise-chevron">›</span></button>`).join('') || '<div class="empty"><strong>No exercises yet</strong>Add the first exercise to this topic.</div>'}<button type="button" class="add-line" data-action="new-exercise" data-id="${esc(topic.id)}">+ Add another exercise whenever you find one</button>`;
}
function addStudyDays(iso, days) { const [year, month, day] = iso.split('-').map(Number); const value = new Date(year, month - 1, day + days); return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`; }
function renderSessions() {
  $('#session-list').innerHTML = subjectSessions(state.selectedSubjectId).sort((a,b) => b.date.localeCompare(a.date)).slice(0,4).map(session => `<div class="session-row"><span class="session-date">${esc(formatDate(session.date))}</span><div><strong>${esc(topicById(session.topicId)?.title || 'General study')}</strong><p>${formatMinutes(session.minutes)} · ${esc(session.summary || 'Study session')}</p></div><button type="button" data-action="edit-session" data-id="${esc(session.id)}">Edit</button><button type="button" data-action="delete-session" data-id="${esc(session.id)}">Delete</button></div>`).join('') || '<div class="empty"><strong>No sessions yet</strong>Log what you studied and how long it took.</div>';
}
function dueTopics(subjectId = '') {
  const today = new Date(`${localDate()}T00:00:00`);
  return state.topics.filter(topic => !subjectId || topic.subjectId === subjectId).filter(topic => {
    const dates = [topic.reviewedAt, ...state.sessions.filter(session => session.topicId === topic.id).map(session => session.date)].filter(Boolean).sort();
    if (!dates.length) return false;
    return Math.floor((today - new Date(`${dates.at(-1)}T00:00:00`)) / 86400000) >= 3;
  });
}
function renderReview() {
  $('#review-list').innerHTML = dueTopics(state.selectedSubjectId).map(topic => `<div class="review-row"><span class="review-symbol">↻</span><div><strong>${esc(topic.title)}</strong><p>Ready to revisit</p></div><button type="button" data-action="mark-reviewed" data-id="${esc(topic.id)}">Mark reviewed</button></div>`).join('') || '<div class="note-box">Nothing due right now. Topics appear here 3 days after your last study session or review.</div>';
}
function field(label, name, value = '', type = 'text', extra = '', wide = false, hint = '') {
  const id = `field-${name}`;
  const control = type === 'textarea' ? `<textarea id="${id}" name="${name}" ${extra}>${esc(value)}</textarea>` : `<input id="${id}" name="${name}" type="${type}" value="${esc(value)}" ${extra}>`;
  return `<div class="field ${wide ? 'wide' : ''}"><label for="${id}">${label}</label>${control}${hint ? `<small>${hint}</small>` : ''}</div>`;
}
function openEditor(type, id = '') {
  editing = { type, id };
  $('#editor-error').textContent = '';
  let html = '', heading = '', kicker = '';
  if (type === 'subject') {
    const subject = subjectById(id) || { title: '', description: '', order: state.subjects.length + 1 };
    heading = id ? 'Edit study subject' : 'New study subject'; kicker = 'SEPARATE LEARNING PATH';
    html = field('Technology or subject name', 'title', subject.title, 'text', 'required maxlength="120" placeholder="e.g. Jenkins, TypeScript, Playwright"', true) + field('Description', 'description', subject.description, 'textarea', 'maxlength="2000"', true);
  } else if (type === 'topic') {
    const topic = topicById(id) || { subjectId: state.selectedSubjectId, title: '', description: '', resourceUrl: '', order: sortedTopics().length + 1 };
    heading = id ? 'Edit topic' : 'New topic'; kicker = 'SUBJECT ROADMAP';
    html = `<div class="field wide"><label for="field-subjectId">Study subject</label><select id="field-subjectId" name="subjectId">${sortedSubjects().map(subject => `<option value="${esc(subject.id)}" ${subject.id === topic.subjectId ? 'selected' : ''}>${esc(subject.title)}</option>`).join('')}</select><small>Choose where this topic belongs. You can move it later.</small></div>` + field('Topic title', 'title', topic.title, 'text', 'required maxlength="120"', true) + field('Description', 'description', topic.description, 'textarea', 'maxlength="2000"', true) + field('Order in subject', 'order', topic.order, 'number', 'min="1" max="999" required') + field('Learning resource URL', 'resourceUrl', topic.resourceUrl, 'url', 'placeholder="https://..."', true);
  } else if (type === 'exercise') {
    const ex = state.exercises.find(item => item.id === id) || { topicId: state.selectedTopicId, title: '', description: '', solution: '', githubUrl: '', notes: '', status: 'To do' };
    heading = id ? 'Edit exercise' : 'Add exercise'; kicker = 'PRACTICE';
    html = `<div class="field wide"><label for="field-topicId">Topic</label><select id="field-topicId" name="topicId">${sortedTopics().map(topic => `<option value="${esc(topic.id)}" ${topic.id === ex.topicId ? 'selected' : ''}>${esc(topic.title)}</option>`).join('')}</select></div>` + field('Exercise title', 'title', ex.title, 'text', 'required maxlength="160"', true) + field('Description / instructions', 'description', ex.description, 'textarea', 'maxlength="5000"', true) + field('GitHub link (optional)', 'githubUrl', ex.githubUrl, 'url', 'placeholder="https://github.com/..."', true, 'Use a link to this exercise’s file, folder, commit, or pull request.') + field('Your solution (optional)', 'solution', ex.solution, 'textarea', 'maxlength="15000"', true, 'Text or code. The detail view keeps this collapsed until you open it.') + field('Notes', 'notes', ex.notes, 'textarea', 'maxlength="5000"', true, 'What was difficult? What would you do differently next time?');
  } else {
    const session = state.sessions.find(item => item.id === id) || { topicId: state.selectedTopicId, date: localDate(), minutes: 30, summary: '' };
    heading = id ? 'Edit study session' : 'Log study session'; kicker = 'LEARNING JOURNAL';
    html = `<div class="field wide"><label for="field-topicId">Topic</label><select id="field-topicId" name="topicId">${sortedTopics().map(topic => `<option value="${esc(topic.id)}" ${topic.id === session.topicId ? 'selected' : ''}>${esc(topic.title)}</option>`).join('')}</select></div>` + field('Date', 'date', session.date, 'date', 'required') + field('Minutes studied', 'minutes', session.minutes, 'number', 'min="1" max="1440" required') + field('What did you learn?', 'summary', session.summary, 'textarea', 'maxlength="3000"', true);
  }
  $('#editor-kicker').textContent = kicker; $('#editor-heading').textContent = heading; $('#editor-fields').innerHTML = html; $('#editor-submit').textContent = id ? 'Save changes' : `Add ${type}`;
  $('#editor-dialog').showModal();
}
function saveEditor(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const get = key => String(form.get(key) || '').trim();
  const title = get('title');
  const urlKeys = editing.type === 'topic' ? ['resourceUrl'] : editing.type === 'exercise' ? ['githubUrl'] : [];
  for (const key of urlKeys) if (get(key) && !(key === 'githubUrl' ? validGitHubUrl(get(key)) : validUrl(get(key)))) { $('#editor-error').textContent = key === 'githubUrl' ? 'Use a github.com or gist.github.com link.' : 'Use an http:// or https:// link.'; return; }
  if (editing.type === 'subject') {
    if (!title) { $('#editor-error').textContent = 'Add a subject name.'; return; }
    if (state.subjects.some(subject => subject.id !== editing.id && subject.title.toLowerCase() === title.toLowerCase())) { $('#editor-error').textContent = 'A subject with this name already exists. Open that subject or choose another name.'; return; }
    const subject = { id: editing.id || uid('subject'), title, description: get('description'), order: subjectById(editing.id)?.order || state.subjects.length + 1 };
    if (editing.id) Object.assign(subjectById(editing.id), subject); else state.subjects.push(subject);
    state.selectedSubjectId = subject.id;
    state.selectedTopicId = sortedTopics(subject.id)[0]?.id || '';
    view = 'subject';
  } else if (editing.type === 'topic') {
    if (!title) { $('#editor-error').textContent = 'Add a topic title.'; return; }
    if (!subjectById(get('subjectId'))) { $('#editor-error').textContent = 'Choose a study subject.'; return; }
    const topic = { id: editing.id || uid('topic'), subjectId: get('subjectId'), title, description: get('description'), order: Number(get('order')) || sortedTopics(get('subjectId')).length + 1, resourceUrl: validUrl(get('resourceUrl')), reviewedAt: topicById(editing.id)?.reviewedAt || '' };
    if (editing.id) Object.assign(topicById(editing.id), topic); else state.topics.push(topic);
    state.selectedSubjectId = topic.subjectId;
    state.selectedTopicId = topic.id;
  } else if (editing.type === 'exercise') {
    if (!title || !topicById(get('topicId'))) { $('#editor-error').textContent = 'Choose a topic and add an exercise title.'; return; }
    const oldExercise = state.exercises.find(item => item.id === editing.id);
    const status = oldExercise?.status || 'To do';
    const ex = { id: editing.id || uid('exercise'), topicId: get('topicId'), title, description: get('description'), status, previousStatus: status === 'Solved' ? (oldExercise?.previousStatus || (oldExercise?.status !== 'Solved' ? oldExercise?.status : 'To do') || 'To do') : (oldExercise?.previousStatus || 'To do'), githubUrl: validGitHubUrl(get('githubUrl')), solution: get('solution'), notes: get('notes'), createdAt: oldExercise?.createdAt || localDate(), submissionUrl: oldExercise?.submissionUrl || '', submittedAt: oldExercise?.submittedAt || '' };
    if (editing.id) Object.assign(state.exercises.find(item => item.id === editing.id), ex); else state.exercises.push(ex);
    state.selectedSubjectId = topicById(ex.topicId).subjectId;
    state.selectedTopicId = ex.topicId;
  } else {
    if (!topicById(get('topicId')) || !get('date') || Number(get('minutes')) < 1 || Number(get('minutes')) > 1440) { $('#editor-error').textContent = 'Choose a topic, date, and time between 1 and 1440 minutes.'; return; }
    const session = { id: editing.id || uid('session'), topicId: get('topicId'), date: get('date'), minutes: Number(get('minutes')), summary: get('summary') };
    if (editing.id) Object.assign(state.sessions.find(item => item.id === editing.id), session); else state.sessions.push(session);
    state.selectedSubjectId = topicById(session.topicId).subjectId;
    state.selectedTopicId = session.topicId;
  }
  save(); render(); $('#editor-dialog').close();
}
function openExercise(id) {
  const ex = state.exercises.find(item => item.id === id);
  if (!ex) return;
  const link = validGitHubUrl(ex.githubUrl);
  const submission = validSubmissionUrl(ex.submissionUrl);
  const submissionBlock = submission ? `<div class="submitted-work"><strong>Your submitted code${ex.submittedAt?` · ${esc(formatDate(ex.submittedAt.slice(0,10)))}`:''}</strong><a href="${esc(submission)}" target="_blank" rel="noopener noreferrer">${esc(submission)} ↗</a></div>` : ex.status === 'Solved' ? '<div class="submitted-work"><strong>Completed before submission links were required</strong>Add your own GitHub link when you next submit this exercise.</div>' : '';
  $('#exercise-detail').innerHTML = `<div class="dialog-head"><div><p class="eyebrow">${esc(topicById(ex.topicId)?.title || 'EXERCISE')}</p><h2>${esc(ex.title)}</h2></div><button type="button" class="close-button" data-action="close-dialog" aria-label="Close">×</button></div><div class="detail-meta"><span>${esc(ex.status)}</span><span>Added ${esc(formatDate(ex.createdAt))}</span></div><div class="exercise-desc">${esc(ex.description || 'No instructions added yet.')}</div><div class="detail-section"><h3>GitHub code link</h3>${link ? `<a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Open exercise on GitHub ↗</a>` : '<p>No GitHub link yet.</p>'}</div><div class="detail-section"><h3>Your notes</h3><p>${esc(ex.notes || 'No notes yet. Add what you learned or what was difficult.')}</p></div><div class="detail-section"><h3>Solution</h3>${ex.solution ? `<details><summary>Show my solution</summary><pre>${esc(ex.solution)}</pre></details>` : '<p>No solution added yet.</p>'}</div>${submissionBlock}<div class="detail-bottom">${ex.status === 'To do' ? `<button type="button" class="button secondary" data-action="start-exercise" data-id="${esc(ex.id)}">Start exercise</button>` : ''}<button type="button" class="button ${ex.status === 'Solved' ? 'secondary' : 'primary'}" data-action="toggle-exercise-done" data-id="${esc(ex.id)}">${ex.status === 'Solved' ? 'Undo mark as done' : '✓ Mark as done'}</button><button type="button" class="button secondary" data-action="delete-exercise" data-id="${esc(ex.id)}">Delete</button><button type="button" class="button primary" data-action="edit-exercise" data-id="${esc(ex.id)}">Edit exercise</button></div>`;
  $('#exercise-dialog').showModal();
}
function setExerciseStatus(ex, status) {
  if (status === 'Solved' && ex.status !== 'Solved') ex.previousStatus = ex.status;
  ex.status = status;
  save(); render(); openExerciseAfterStatus(ex.id);
}
function openSubmission(ex){submittingExerciseId=ex.id;$('#submission-title').textContent=`Submit: ${ex.title}`;$('#submission-form').reset();$('#submission-url').value=ex.submissionUrl||'';$('#submission-error').textContent='';$('#exercise-dialog').close();$('#submission-dialog').showModal();}
function submitExercise(event){event.preventDefault();const ex=state.exercises.find(item=>item.id===submittingExerciseId);if(!ex)return;const url=validSubmissionUrl($('#submission-url').value);if(!url){$('#submission-error').textContent='Enter a GitHub repository, file, commit, or pull request link.';return;}if(!new FormData(event.currentTarget).has('pushed')){$('#submission-error').textContent='Confirm that you pushed your code first.';return;}ex.submissionUrl=url;ex.submittedAt=new Date().toISOString();ex.previousStatus=ex.status==='Solved'?(ex.previousStatus||'To do'):ex.status;ex.status='Solved';save();render();$('#submission-dialog').close();openExercise(ex.id);}
function saveSubjectOrder() {
  document.querySelectorAll('#subject-grid [data-subject-id]').forEach((card, index) => {
    const subject = subjectById(card.dataset.subjectId);
    if (subject) subject.order = index + 1;
  });
  save(); render();
}
function startSubjectDrag(event) {
  const handle = event.target.closest('[data-drag-subject]');
  if (!handle || event.button !== 0) return;
  const card = handle.closest('[data-subject-id]');
  handle.setPointerCapture(event.pointerId);
  card.classList.add('dragging');
  const move = moveEvent => {
    const target = document.elementFromPoint(moveEvent.clientX, moveEvent.clientY)?.closest('[data-subject-id]');
    if (!target || target === card || target.parentElement !== card.parentElement) return;
    const middle = target.getBoundingClientRect().top + target.getBoundingClientRect().height / 2;
    target.parentElement.insertBefore(card, moveEvent.clientY < middle ? target : target.nextElementSibling);
  };
  const finish = () => {
    card.classList.remove('dragging');
    handle.removeEventListener('pointermove', move);
    handle.removeEventListener('pointerup', finish);
    handle.removeEventListener('pointercancel', finish);
    saveSubjectOrder();
  };
  handle.addEventListener('pointermove', move);
  handle.addEventListener('pointerup', finish);
  handle.addEventListener('pointercancel', finish);
}
function moveSubjectByKey(event) {
  const handle = event.target.closest('[data-drag-subject]');
  if (!handle || !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  const card = handle.closest('[data-subject-id]');
  const cards = [...card.parentElement.children];
  const index = cards.indexOf(card);
  const next = index + (['ArrowUp', 'ArrowLeft'].includes(event.key) ? -1 : 1);
  if (next < 0 || next >= cards.length) return;
  card.parentElement.insertBefore(card, next < index ? cards[next] : cards[next].nextElementSibling);
  saveSubjectOrder();
  [...document.querySelectorAll('[data-drag-subject]')].find(item=>item.dataset.dragSubject===card.dataset.subjectId)?.focus();
}

function parseCsv(text) {
  const rows = []; let row = [], cell = '', quoted = false;
  text = String(text).replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') quoted = false; else cell += ch; }
    else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); if (row.some(value => value.trim())) rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (quoted) throw new Error('CSV has an unclosed quote.');
  row.push(cell); if (row.some(value => value.trim())) rows.push(row);
  if (!rows.length) throw new Error('The CSV file is empty.');
  const headers = rows.shift().map(key => key.trim().toLowerCase().replace(/\s+/g, '_'));
  return rows.map(values => Object.fromEntries(headers.map((key, index) => [key, String(values[index] || '').trim()])));
}
function rowsToData(rows) {
  const subjects = new Map(), topics = new Map(), exercises = [];
  for (const row of rows) {
    const topicId = row.topic_id || row.topicid;
    const title = row.topic_title || row.topic || '';
    const inferred = inferredTechnology(title);
    const existingTopic = state?.topics?.find(topic => topic.id === topicId);
    const subjectId = row.subject_id || existingTopic?.subjectId || (inferred ? inferred.toLowerCase() : 'javascript');
    const subjectTitle = row.subject_title || state?.subjects?.find(subject => subject.id === subjectId)?.title || inferred || (subjectId === 'javascript' ? 'JavaScript' : subjectId);
    if ((row.subject_id || row.subject_title || title) && !subjects.has(subjectId)) subjects.set(subjectId, { id: subjectId, title: subjectTitle, description: row.subject_description || '', order: row.subject_order || '' });
    if (topicId && title && !topics.has(topicId)) topics.set(topicId, { id: topicId, subjectId, title, description: row.topic_description || '', order: row.topic_order || '', resourceUrl: row.topic_resource_url || '' });
    if (row.exercise_title) exercises.push({ id: row.exercise_id || uid('exercise'), topicId, title: row.exercise_title, description: row.exercise_description || '', solution: row.exercise_solution || '', githubUrl: row.exercise_github_url || '', notes: row.exercise_notes || '', status: row.exercise_status || 'To do', submissionUrl: row.exercise_submission_url || '' });
  }
  return { subjects: [...subjects.values()], topics: [...topics.values()], exercises };
}
function parseXml(text) {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('The XML file is not well formed.');
  const subjects = [], topics = [], exercises = [];
  for (const node of doc.querySelectorAll('subject')) subjects.push({ id: node.getAttribute('id') || '', title: node.getAttribute('title') || '', description: node.getAttribute('description') || '', order: node.getAttribute('order') || '' });
  for (const node of doc.querySelectorAll('topic')) {
    const attr = (name, fallback = '') => node.getAttribute(name) || node.querySelector(`:scope > ${name}`)?.textContent?.trim() || fallback;
    const topicId = attr('id');
    const technology = inferredTechnology(attr('title'));
    const subjectId = attr('subject-id') || node.closest('subject')?.getAttribute('id') || (technology ? technology.toLowerCase() : 'javascript');
    if (!subjects.some(subject => subject.id === subjectId)) subjects.push({ id: subjectId, title: technology || (subjectId === 'javascript' ? 'JavaScript' : subjectId), description: '', order: '' });
    topics.push({ id: topicId, subjectId, title: attr('title'), description: attr('description'), order: attr('order'), resourceUrl: attr('resource-url') });
    for (const child of node.querySelectorAll(':scope > exercise')) {
      const exAttr = (name, fallback = '') => child.getAttribute(name) || child.querySelector(`:scope > ${name}`)?.textContent?.trim() || fallback;
      exercises.push({ id: exAttr('id') || uid('exercise'), topicId, title: exAttr('title'), description: exAttr('description'), solution: exAttr('solution'), githubUrl: exAttr('github-url'), notes: exAttr('notes'), status: exAttr('status', 'To do'), submissionUrl: exAttr('submission-url') });
    }
  }
  return { subjects, topics, exercises };
}
function normalizedRows(rows) { return rows.map(row => Object.fromEntries(Object.entries(row).map(([key, value]) => [String(key).trim().toLowerCase().replace(/\s+/g, '_'), String(value ?? '').trim()]))); }
function parseWorkbook(buffer) {
  if (typeof XLSX === 'undefined') throw new Error('Excel support could not load. Connect to the internet or use CSV or XML.');
  const workbook = XLSX.read(buffer, { type: 'array' });
  const subjectSheet = workbook.SheetNames.find(name => name.toLowerCase() === 'subjects');
  const topicSheet = workbook.SheetNames.find(name => name.toLowerCase() === 'topics');
  const exerciseSheet = workbook.SheetNames.find(name => name.toLowerCase() === 'exercises');
  if (!topicSheet || !exerciseSheet) throw new Error('Excel workbook needs sheets named Topics and Exercises.');
  const subjects = subjectSheet ? normalizedRows(XLSX.utils.sheet_to_json(workbook.Sheets[subjectSheet], { defval: '' })).map(row => ({ id: row.subject_id || row.id, title: row.title, description: row.description || '', order: row.order || '' })) : [];
  const topics = normalizedRows(XLSX.utils.sheet_to_json(workbook.Sheets[topicSheet], { defval: '' })).map(row => ({ id: row.topic_id || row.id, subjectId: row.subject_id || '', title: row.title, description: row.description || '', order: row.order || '', resourceUrl: row.resource_url || '' }));
  const exercises = normalizedRows(XLSX.utils.sheet_to_json(workbook.Sheets[exerciseSheet], { defval: '' })).map(row => ({ id: row.exercise_id || row.id || uid('exercise'), topicId: row.topic_id, title: row.title, description: row.description || '', solution: row.solution || '', githubUrl: row.github_url || '', notes: row.notes || '', status: row.status || 'To do', submissionUrl: row.submission_url || '' }));
  return { subjects, topics, exercises };
}
function validateImport(data) {
  if (!data || !Array.isArray(data.topics) || !Array.isArray(data.exercises)) throw new Error('Expected a topics list and an exercises list.');
  const subjects = (Array.isArray(data.subjects) ? data.subjects : []).map(subject => ({ id: String(subject.id || '').trim(), title: String(subject.title || '').trim(), description: String(subject.description || '').trim(), order: Number(subject.order) || 0 }));
  const topics = data.topics.map(topic => {
    const explicitSubjectId = String(topic.subjectId || '').trim();
    const inferred = inferredTechnology(topic.title);
    const subjectId = explicitSubjectId || (inferred ? inferred.toLowerCase() : 'javascript');
    if (!explicitSubjectId && !subjects.some(subject => subject.id === subjectId) && !(state?.subjects || []).some(subject => subject.id === subjectId)) subjects.push({ id: subjectId, title: inferred || 'JavaScript', description: '', order: 0 });
    return { id: String(topic.id || '').trim(), subjectId, title: String(topic.title || '').trim(), description: String(topic.description || '').trim(), order: Number(topic.order) || 0, resourceUrl: String(topic.resourceUrl || '').trim(), reviewedAt: String(topic.reviewedAt || '').trim() };
  });
  const exercises = data.exercises.map(ex => ({ id: String(ex.id || '').trim(), topicId: String(ex.topicId || '').trim(), title: String(ex.title || '').trim(), description: String(ex.description || '').trim(), solution: String(ex.solution || '').trim(), githubUrl: String(ex.githubUrl || '').trim(), notes: String(ex.notes || '').trim(), status: STATUSES.includes(ex.status) ? ex.status : 'To do', previousStatus: STATUSES.includes(ex.previousStatus) ? ex.previousStatus : 'To do', submissionUrl: String(ex.submissionUrl || '').trim(), submittedAt: String(ex.submittedAt || '').trim(), createdAt: String(ex.createdAt || '').trim() || localDate() }));
  const sessions = (Array.isArray(data.sessions) ? data.sessions : []).map(session => ({ id: String(session.id || '').trim(), topicId: String(session.topicId || '').trim(), subjectId: String(session.subjectId || '').trim(), sourceTaskId: String(session.sourceTaskId || '').trim(), date: String(session.date || '').trim(), minutes: Number(session.minutes) || 0, summary: String(session.summary || '').trim(), updatedAt: String(session.updatedAt || '').trim() }));
  const errors = [], subjectIds = new Set(), ids = new Set(), exIds = new Set(), sessionIds = new Set();
  for (const subject of subjects) {
    if (!subject.id || !subject.title) errors.push('Every subject needs an ID and title.');
    if (subjectIds.has(subject.id)) errors.push(`Duplicate subject ID: ${subject.id}`);
    subjectIds.add(subject.id);
  }
  for (const topic of topics) {
    if (!topic.id || !topic.title) errors.push('Every topic needs an ID and title.');
    if (ids.has(topic.id)) errors.push(`Duplicate topic ID: ${topic.id}`);
    ids.add(topic.id);
    if (!subjectIds.has(topic.subjectId) && !(state?.subjects || []).some(subject => subject.id === topic.subjectId)) errors.push(`Unknown subject ID for ${topic.title}: ${topic.subjectId}`);
    if (topic.resourceUrl && !validUrl(topic.resourceUrl)) errors.push(`Invalid resource URL for ${topic.title}.`);
  }
  for (const ex of exercises) {
    if (!ex.id || !ex.title || !ex.topicId) errors.push('Every exercise needs an ID, topic ID, and title.');
    if (exIds.has(ex.id)) errors.push(`Duplicate exercise ID: ${ex.id}`);
    exIds.add(ex.id);
    if (!ids.has(ex.topicId) && !(state?.topics || []).some(topic => topic.id === ex.topicId)) errors.push(`Unknown topic ID for ${ex.title}: ${ex.topicId}`);
    if (ex.githubUrl && !validGitHubUrl(ex.githubUrl)) errors.push(`Invalid GitHub URL for ${ex.title}.`);
    if (ex.submissionUrl && !validSubmissionUrl(ex.submissionUrl)) errors.push(`Invalid submission URL for ${ex.title}.`);
    if (ex.status === 'Solved' && !ex.submissionUrl) errors.push(`Solved exercise ${ex.title} needs the student's GitHub submission URL.`);
  }
  for (const session of sessions) {
    if (!session.id || !session.date || (!session.topicId && !session.sourceTaskId) || session.minutes < 1) errors.push('Every study session needs an ID, date, linked topic or task, and positive minutes.');
    if (sessionIds.has(session.id)) errors.push(`Duplicate session ID: ${session.id}`);
    sessionIds.add(session.id);
    if (session.topicId && !ids.has(session.topicId) && !(state?.topics || []).some(topic => topic.id === session.topicId)) errors.push(`Unknown topic ID for session ${session.id}: ${session.topicId}`);
  }
  if (!subjects.length && !topics.length && !exercises.length && !sessions.length) errors.push('The file has no subjects, topics, exercises, or sessions.');
  return { subjects, topics, exercises, sessions, errors: [...new Set(errors)] };
}
function mergeImport(data) {
  let addedSubjects = 0, updatedSubjects = 0, addedTopics = 0, updatedTopics = 0, addedExercises = 0, updatedExercises = 0, addedSessions = 0, updatedSessions = 0;
  for (const incoming of data.subjects) {
    const old = subjectById(incoming.id);
    if (old) { Object.assign(old, { title: incoming.title, description: incoming.description || old.description, order: incoming.order || old.order }); updatedSubjects++; }
    else { state.subjects.push({ ...incoming, order: incoming.order || state.subjects.length + 1 }); addedSubjects++; }
  }
  for (const incoming of data.topics) {
    const old = topicById(incoming.id);
    if (old) { Object.assign(old, { subjectId: incoming.subjectId, title: incoming.title, description: incoming.description || old.description, order: incoming.order || old.order, resourceUrl: incoming.resourceUrl || old.resourceUrl, reviewedAt: incoming.reviewedAt || old.reviewedAt }); updatedTopics++; }
    else { state.topics.push({ ...incoming, order: incoming.order || state.topics.length + 1 }); addedTopics++; }
  }
  for (const incoming of data.exercises) {
    const old = state.exercises.find(ex => ex.id === incoming.id);
    if (old) { Object.assign(old, { topicId: incoming.topicId, title: incoming.title, description: incoming.description || old.description, solution: incoming.solution || old.solution, githubUrl: incoming.githubUrl || old.githubUrl, notes: incoming.notes || old.notes }); updatedExercises++; }
    else { state.exercises.push(incoming); addedExercises++; }
  }
  for (const incoming of data.sessions || []) {
    const old = state.sessions.find(session => session.id === incoming.id);
    if (old) { Object.assign(old, incoming); updatedSessions++; }
    else { state.sessions.push(incoming); addedSessions++; }
  }
  if (!subjectById(state.selectedSubjectId) && state.subjects.length) state.selectedSubjectId = state.subjects[0].id;
  if (!state.selectedTopicId && state.topics.length) state.selectedTopicId = state.topics[0].id;
  return { addedSubjects, updatedSubjects, addedTopics, updatedTopics, addedExercises, updatedExercises, addedSessions, updatedSessions };
}
async function handleImportFile(file) {
  pendingImport = null; $('#apply-import').disabled = true; $('#import-error').textContent = '';
  $('#import-preview').textContent = 'Reading file…';
  if (!file) { $('#import-preview').textContent = 'Choose a file to see what would be added.'; return; }
  try {
    let data;
    const extension = file.name.split('.').pop().toLowerCase();
    if (extension === 'csv') data = rowsToData(parseCsv(await file.text()));
    else if (extension === 'xml') data = parseXml(await file.text());
    else if (extension === 'xlsx') data = parseWorkbook(await file.arrayBuffer());
    else if (extension === 'json') data = JSON.parse(await file.text());
    else throw new Error('Choose an .xlsx, .csv, .xml, or .json file.');
    const checked = validateImport(data);
    if (checked.errors.length) throw new Error(checked.errors.join(' '));
    pendingImport = { ...checked, replace: ['daymark-study-backup-v1', 'daymark-student-preview-backup-v1'].includes(data.format), selectedSubjectId: data.selectedSubjectId, selectedTopicId: data.selectedTopicId };
    $('#import-preview').innerHTML = `<strong>${pendingImport.replace ? 'Ready to restore backup' : 'Ready to import'}</strong><p>${checked.subjects.length} subjects, ${checked.topics.length} topics, ${checked.exercises.length} exercises, and ${checked.sessions.length} study sessions. ${pendingImport.replace ? 'Restoring this backup replaces the prototype data in this browser.' : 'Matching IDs update existing descriptions and links; existing exercise status, notes, and solutions are preserved.'}</p><ul>${checked.subjects.slice(0, 6).map(subject => `<li>${esc(subject.title)} · ${checked.topics.filter(topic => topic.subjectId === subject.id).length} topics</li>`).join('')}</ul>${checked.subjects.length > 6 ? `<p>And ${checked.subjects.length - 6} more subjects…</p>` : ''}`;
    $('#apply-import').disabled = false;
  } catch (error) { $('#import-preview').textContent = 'Nothing has been imported.'; $('#import-error').textContent = error.message; }
}
function exportBackup() {
  const blob = new Blob([JSON.stringify({ format: 'daymark-study-backup-v1', subjects: state.subjects, topics: state.topics, exercises: state.exercises, sessions: state.sessions, selectedSubjectId: state.selectedSubjectId, selectedTopicId: state.selectedTopicId }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url; link.download = `daymark-study-${localDate()}.json`; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function downloadXlsxTemplate() {
  if (typeof XLSX === 'undefined') { alert('Excel support could not load. Connect to the internet or use the CSV example.'); return; }
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet([{ subject_id:'javascript', title:'JavaScript', description:'Learn JavaScript', order:1 }, { subject_id:'typescript', title:'TypeScript', description:'Learn TypeScript', order:2 }]), 'Subjects');
  XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet([{ topic_id:'arrays', subject_id:'javascript', title:'Arrays', description:'Practice arrays', order:1, resource_url:'' }, { topic_id:'types', subject_id:'typescript', title:'Basic types', description:'Practice types', order:1, resource_url:'' }]), 'Topics');
  XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet([{ exercise_id:'array-1', topic_id:'arrays', title:'Find a number', description:'Use find() on an array', solution:'', github_url:'', notes:'', status:'To do' }, { exercise_id:'types-1', topic_id:'types', title:'Type a variable', description:'Add a TypeScript type', solution:'', github_url:'', notes:'', status:'To do' }]), 'Exercises');
  XLSX.writeFile(book, 'daymark-study-import-example.xlsx');
}
function action(event) {
  const button = event.target.closest('[data-action]'); if (!button) return;
  const type = button.dataset.action, id = button.dataset.id;
  if (type === 'show-home' || type === 'show-subjects') { view = 'home'; render(); if (type === 'show-subjects') $('#subjects-section').scrollIntoView({ behavior: 'smooth', block: 'start' }); else window.scrollTo({ top: 0, behavior: 'smooth' }); }
  else if (type === 'open-subject') { state.selectedSubjectId = id; state.selectedTopicId = sortedTopics(id)[0]?.id || ''; view = 'subject'; save(false); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  else if (type === 'new-subject') openEditor('subject');
  else if (type === 'edit-subject') openEditor('subject', id);
  else if (type === 'delete-subject' && confirm('Delete this subject, all its topics, exercises, and study sessions?')) { const ids = new Set(subjectTopics(id).map(topic => topic.id)); state.subjects = state.subjects.filter(subject => subject.id !== id); state.topics = state.topics.filter(topic => !ids.has(topic.id)); state.exercises = state.exercises.filter(ex => !ids.has(ex.topicId)); state.sessions = state.sessions.filter(session => !ids.has(session.topicId)); view = 'home'; save(); render(); }
  else if (type === 'select-topic') { state.selectedTopicId = id; save(false); render(); if (typeof window !== 'undefined' && window.innerWidth <= 1100) $('#topic-detail').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else if (type === 'new-topic') openEditor('topic');
  else if (type === 'edit-topic') openEditor('topic', id);
  else if (type === 'new-exercise') { state.selectedTopicId = id || state.selectedTopicId; openEditor('exercise'); }
  else if (type === 'edit-exercise') { $('#exercise-dialog').close(); openEditor('exercise', id); }
  else if (type === 'view-exercise') openExercise(id);
  else if (type === 'new-session') { if (!sortedTopics().length) { alert('Add a topic in this subject first.'); return; } if (id) state.selectedTopicId = id; openEditor('session'); }
  else if (type === 'edit-session') openEditor('session', id);
  else if (type === 'delete-session' && confirm('Delete this study session?')) { state.sessions = state.sessions.filter(session => session.id !== id); save(); render(); }
  else if (type === 'mark-reviewed') { const topic = topicById(id); if (topic) { topic.reviewedAt = localDate(); save(); render(); } }
  else if (type === 'toggle-exercise-done') { const ex = state.exercises.find(item => item.id === id); if (ex) ex.status === 'Solved' ? setExerciseStatus(ex, ex.previousStatus || 'To do') : openSubmission(ex); }
  else if (type === 'start-exercise') { const ex = state.exercises.find(item => item.id === id); if (ex && ex.status === 'To do') setExerciseStatus(ex, 'In progress'); }
  else if (type === 'delete-exercise' && confirm('Delete this exercise?')) { state.exercises = state.exercises.filter(ex => ex.id !== id); $('#exercise-dialog').close(); save(); render(); }
  else if (type === 'delete-topic' && confirm('Delete this topic and all its exercises?')) { state.topics = state.topics.filter(topic => topic.id !== id); state.exercises = state.exercises.filter(ex => ex.topicId !== id); state.sessions = state.sessions.filter(session => session.topicId !== id); save(); render(); }
  else if (type === 'github-import') openGitHubDialog();
  else if (type === 'download-xlsx') downloadXlsxTemplate();
  else if (type === 'import') { pendingImport = null; $('#import-file').value = ''; $('#import-preview').textContent = 'Choose a file to see what would be added.'; $('#import-error').textContent = ''; $('#apply-import').disabled = true; $('#import-dialog').showModal(); }
  else if (type === 'export') exportBackup();
  else if (type === 'reset' && confirm('Clear all study topics, exercises, sessions, and custom subjects saved in this browser?')) { state = initialData(); view = 'home'; save(); render(); }
  else if (type === 'close-dialog') button.closest('dialog').close();
}
function start() {
  state = load();
  if(typeof location!=='undefined'){const subjectId=new URLSearchParams(location.search).get('subject');if(subjectId&&subjectById(subjectId)){state.selectedSubjectId=subjectId;state.selectedTopicId=sortedTopics(subjectId)[0]?.id||'';view='subject';}}
  render();
  document.addEventListener('click', action);
  document.addEventListener('pointerdown', startSubjectDrag);
  document.addEventListener('keydown', moveSubjectByKey);
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', event => { if (event.key === STORAGE_KEY && event.newValue) { state = load(); render(); } });
    window.addEventListener('message', event => {if(event.origin!==location.origin||event.source!==window.parent||event.data?.type!=='daymark-study-navigate')return;const subjectId=event.data.subjectId||'';if(subjectId&&subjectById(subjectId)){state.selectedSubjectId=subjectId;state.selectedTopicId=sortedTopics(subjectId)[0]?.id||'';view='subject';}else view='home';render();});
  }
  document.addEventListener('change', event => {
    if (event.target.id === 'import-file') handleImportFile(event.target.files[0]);
    else if (event.target.dataset.status) { const ex = state.exercises.find(item => item.id === event.target.dataset.status); if (ex && STATUSES.includes(event.target.value)) setExerciseStatus(ex, event.target.value); }
  });
  $('#editor-form').addEventListener('submit', saveEditor);
  $('#submission-form').addEventListener('submit', submitExercise);
  $('#apply-import').addEventListener('click', () => {
    if (!pendingImport) return;
    if (pendingImport.replace) {
      if (!confirm('Replace your current study data in this browser with the selected backup?')) return;
      state = { subjects: pendingImport.subjects, topics: pendingImport.topics, exercises: pendingImport.exercises, sessions: pendingImport.sessions, selectedSubjectId: pendingImport.selectedSubjectId || pendingImport.subjects[0]?.id || '', selectedTopicId: pendingImport.selectedTopicId || pendingImport.topics[0]?.id || '' };
      view = 'home'; save(); render(); $('#import-dialog').close(); alert('Study backup restored.');
    } else {
      const result = mergeImport(pendingImport);
      view = 'home'; save(); render(); $('#import-dialog').close();
      alert(`Imported: ${result.addedSubjects} new subjects, ${result.updatedSubjects} updated subjects, ${result.addedTopics} new topics, ${result.addedExercises} new exercises, ${result.addedSessions} new sessions.`);
    }
  });
}
function openExerciseAfterStatus(id) { $('#exercise-dialog').close(); openExercise(id); }
if (typeof document !== 'undefined') start();
if (typeof module !== 'undefined') module.exports = { parseCsv, rowsToData, validateImport, mergeImport, sampleData, validUrl, validGitHubUrl };

