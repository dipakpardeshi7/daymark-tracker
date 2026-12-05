const CHAPTER_NAMES = {
  1:'JavaScript Basics',2:'Keywords and Identifiers',3:'Literals',4:'Operators',5:'Increment, Decrement and Nullish',6:'if, else and else if',7:'switch',8:'User Input',9:'for Loop',10:'while Loop',11:'do...while and Nested Loops',12:'Arrays',13:'Functions',14:'Scope, Hoisting and TDZ',15:'Closures',16:'Strings',17:'Objects',18:'Multi-Dimensional Arrays and Patterns',19:'Callbacks',20:'Promises',21:'Async and Await',22:'Export and Import',23:'Classes and Objects',24:'Playwright',25:'Constructors, Fields and Static Members',26:'Encapsulation',27:'Inheritance',28:'Polymorphism',29:'Interview Questions',30:'TypeScript Setup',31:'TypeScript Basics',32:'Interfaces and Enums',33:'Generics',34:'Access Modifiers',35:'Abstract Classes'
};
const GITHUB_SUBJECTS = {
  javascript: { id:'javascript', title:'JavaScript', description:'JavaScript topics and practice.', order:1 },
  typescript: { id:'typescript', title:'TypeScript', description:'Types and application code.', order:2 },
  playwright: { id:'playwright', title:'Playwright', description:'Browser automation and testing.', order:3 }
};
let githubCandidates = null;

function parseGitHubUrl(raw) {
  let url;
  try { url = new URL(String(raw || '').trim()); } catch { throw new Error('Enter a valid GitHub repository URL.'); }
  if (url.protocol !== 'https:' || !['github.com','www.github.com'].includes(url.hostname.toLowerCase())) throw new Error('Use an https://github.com/owner/repository URL.');
  const parts = url.pathname.replace(/\/$/, '').split('/').filter(Boolean);
  if (parts.length !== 2) throw new Error('Enter the repository URL, without a folder or file path.');
  const owner = parts[0], repo = parts[1].replace(/\.git$/i, '');
  if (!/^[\w.-]+$/.test(owner) || !/^[\w.-]+$/.test(repo)) throw new Error('The GitHub owner or repository name is invalid.');
  return { owner, repo };
}
function cleanName(value) {
  return String(value || '').replace(/^(?:\d+_)?(?:chapters?|chatper)_?/i,'').replace(/^\d+[_-]?/,'').replace(/[_-]+/g,' ').replace(/\s+/g,' ').trim();
}
function fileTitle(path) {
  const pieces = path.split('/').slice(1);
  const name = pieces.pop().replace(/\.(?:js|ts)$/i,'');
  const match = name.match(/^(\d+)[_-]?(.*)$/);
  const title = match ? `${match[1]} · ${cleanName(match[2]) || 'Lesson'}` : cleanName(name) || 'Code example';
  return pieces.length ? `${pieces.map(cleanName).join(' / ')} · ${title}` : title;
}
function githubPathUrl(owner, repo, branch, kind, path) {
  return `https://github.com/${owner}/${repo}/${kind}/${branch.split('/').map(encodeURIComponent).join('/')}/${path.split('/').map(encodeURIComponent).join('/')}`;
}
function classifyGitHubFile(path, owner, repo) {
  const parts = path.split('/');
  if (parts.length < 2 || !/\.(js|ts)$/i.test(path) || /(?:^|\/)(node_modules|dist|build|assets|coverage|\.github)(?:\/|$)/i.test(path)) return null;
  const root = parts[0];
  const known = owner.toLowerCase() === 'pramoddutta' && repo.toLowerCase() === 'learnjstsplaywright4x';
  if (known) {
    const number = Number(root.match(/^(\d{2})_/)?.[1]);
    if (!number || number > 35) return null;
    if (number === 24) return /^24_Playwright\/tests\/.*\.spec\.[jt]s$/i.test(path) ? { subjectId:'playwright', topicRoot:root, topicTitle:CHAPTER_NAMES[24] } : null;
    if (number >= 30) return /\.ts$/i.test(path) ? { subjectId:'typescript', topicRoot:root, topicTitle:CHAPTER_NAMES[number] } : null;
    return { subjectId:'javascript', topicRoot:root, topicTitle:CHAPTER_NAMES[number] || cleanName(root) };
  }
  const lower = root.toLowerCase();
  const subjectId = /playwright/.test(lower) ? 'playwright' : /typescript|(?:^|_)ts(?:_|$)/.test(lower) ? 'typescript' : /\.ts$/i.test(path) ? 'typescript' : 'javascript';
  if (subjectId === 'playwright' && !/\.(spec|test)\.[jt]s$/i.test(path)) return null;
  if (subjectId === 'typescript' && !/\.ts$/i.test(path)) return null;
  return { subjectId, topicRoot:root, topicTitle:cleanName(root) || root };
}
function buildGitHubCandidates(tree, owner, repo, branch) {
  const subjects = new Map(), topics = new Map(), exercises = [];
  for (const entry of tree) {
    if (entry.type !== 'blob') continue;
    const group = classifyGitHubFile(entry.path, owner, repo);
    if (!group) continue;
    const topicId = `gh:${owner.toLowerCase()}/${repo.toLowerCase()}:topic:${group.topicRoot}`;
    const id = `gh:${owner.toLowerCase()}/${repo.toLowerCase()}:file:${entry.path}`;
    subjects.set(group.subjectId, { ...GITHUB_SUBJECTS[group.subjectId] });
    if (!topics.has(topicId)) topics.set(topicId, { id:topicId, subjectId:group.subjectId, title:group.topicTitle, description:`Imported from ${owner}/${repo}`, order:Number(group.topicRoot.match(/^\d+/)?.[0]) || 999, resourceUrl:githubPathUrl(owner,repo,branch,'tree',group.topicRoot) });
    exercises.push({ id, topicId, title:fileTitle(entry.path), description:group.subjectId === 'playwright' ? 'Review this test, run it using the repository setup, then write a similar test yourself.' : 'Study this code example, run it, then recreate its behavior in your own code. Add your solution and notes.', solution:'', githubUrl:githubPathUrl(owner,repo,branch,'blob',entry.path), notes:'', status:'To do', sourcePath:entry.path, sourceSha:entry.sha || '', sourceType:'GitHub example' });
  }
  return { subjects:[...subjects.values()], topics:[...topics.values()].sort((a,b)=>a.order-b.order), exercises:exercises.sort((a,b)=>a.githubUrl.localeCompare(b.githubUrl)) };
}
function openGitHubDialog() {
  githubCandidates = null;
  document.querySelector('#github-error').textContent = '';
  document.querySelector('#github-preview').textContent = 'Enter a public GitHub repository URL, then preview its topics and files.';
  document.querySelector('#github-apply').disabled = true;
  document.querySelector('#github-dialog').showModal();
}
function githubError(message) {
  document.querySelector('#github-error').textContent = message;
  document.querySelector('#github-preview').textContent = 'No files have been imported.';
  document.querySelector('#github-apply').disabled = true;
}
function renderGitHubPreview() {
  const container = document.querySelector('#github-preview');
  if (!githubCandidates) return;
  const existing = new Set(state.exercises.map(ex => ex.id));
  const groups = githubCandidates.subjects.map(subject => {
    const topics = githubCandidates.topics.filter(topic => topic.subjectId === subject.id);
    return `<section class="github-subject"><h3>${esc(subject.title)} <small>${topics.length} topics</small></h3>${topics.map(topic => {
      const files = githubCandidates.exercises.filter(ex => ex.topicId === topic.id);
      const available = files.filter(ex => !existing.has(ex.id)).length;
      return `<div class="github-topic"><label class="github-topic-label"><input type="checkbox" class="github-topic-toggle" data-topic="${esc(topic.id)}" ${available ? 'checked' : 'disabled'}><strong>${esc(topic.title)}</strong><span>${available} new / ${files.length} files</span></label><details><summary>Show files</summary><div class="github-files">${files.map(ex => `<label class="github-file"><input type="checkbox" class="github-file-toggle" data-file="${esc(ex.id)}" data-topic="${esc(topic.id)}" ${existing.has(ex.id) ? 'disabled' : 'checked'}><span>${esc(ex.title)}${existing.has(ex.id) ? ' · already imported' : ''}</span></label>`).join('')}</div></details></div>`;
    }).join('')}</section>`;
  }).join('');
  container.innerHTML = `<p class="github-counts">Found ${githubCandidates.subjects.length} subjects, ${githubCandidates.topics.length} topics, and ${githubCandidates.exercises.length} code examples. Files are imported as study exercises with source links; their code is not copied.</p>${groups}`;
  updateGitHubSelection();
}
function updateGitHubSelection() {
  const count = document.querySelectorAll('.github-file-toggle:checked').length;
  document.querySelector('#github-apply').disabled = count === 0;
  document.querySelector('#github-apply').textContent = count ? `Import ${count} selected files` : 'No new files selected';
}
async function previewGitHub(event) {
  event.preventDefault();
  githubCandidates = null;
  document.querySelector('#github-error').textContent = '';
  document.querySelector('#github-preview').textContent = 'Reading repository structure…';
  document.querySelector('#github-apply').disabled = true;
  const previewButton = event.currentTarget.querySelector('button[type="submit"]');
  previewButton.disabled = true;
  try {
    const { owner, repo } = parseGitHubUrl(document.querySelector('#github-url').value);
    const headers = { Accept:'application/vnd.github+json' };
    const infoResponse = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, { headers });
    if (!infoResponse.ok) throw new Error(infoResponse.status === 403 ? 'GitHub rate limit reached. Try again later.' : 'Repository not found or unavailable. Use a public GitHub repository.');
    const info = await infoResponse.json();
    if (info.private) throw new Error('This importer supports public repositories.');
    const branch = info.default_branch;
    const treeResponse = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(branch)}?recursive=1`, { headers });
    if (!treeResponse.ok) throw new Error(treeResponse.status === 403 ? 'GitHub rate limit reached. Try again later.' : 'Could not read the repository files.');
    const tree = await treeResponse.json();
    if (tree.truncated) throw new Error('This repository is too large for one preview. Choose a smaller repository.');
    githubCandidates = buildGitHubCandidates(tree.tree || [], info.owner.login, info.name, branch);
    if (!githubCandidates.exercises.length) throw new Error('No JavaScript, TypeScript, or Playwright code examples were found.');
    renderGitHubPreview();
  } catch (error) { githubError(error.message || 'Could not preview this repository.'); }
  finally { previewButton.disabled = false; }
}
function importGitHubSelection() {
  if (!githubCandidates) return;
  const selectedIds = new Set([...document.querySelectorAll('.github-file-toggle:checked')].map(input => input.dataset.file));
  const exercises = githubCandidates.exercises.filter(ex => selectedIds.has(ex.id) && !state.exercises.some(existing => existing.id === ex.id));
  if (!exercises.length) return;
  const topicIds = new Set(exercises.map(ex => ex.topicId));
  const topics = githubCandidates.topics.filter(topic => topicIds.has(topic.id) && !state.topics.some(existing => existing.id === topic.id));
  const subjectIds = new Set(topics.map(topic => topic.subjectId));
  const subjects = githubCandidates.subjects.filter(subject => subjectIds.has(subject.id) && !state.subjects.some(existing => existing.id === subject.id));
  const checked = validateImport({ subjects, topics, exercises });
  if (checked.errors.length) { githubError(checked.errors.join(' ')); return; }
  const result = mergeImport(checked);
  save(); view = 'home'; render();
  document.querySelector('#github-dialog').close();
  alert(`Imported ${result.addedExercises} study exercises into ${githubCandidates.subjects.length} subjects. Open a subject to review them.`);
}
if (typeof document !== 'undefined') {
  document.querySelector('#github-form').addEventListener('submit', previewGitHub);
  document.querySelector('#github-preview').addEventListener('change', event => {
    if (event.target.classList.contains('github-topic-toggle')) {
      const topic = event.target.dataset.topic;
      document.querySelectorAll('.github-file-toggle').forEach(input => { if (input.dataset.topic === topic && !input.disabled) input.checked = event.target.checked; });
    } else if (event.target.classList.contains('github-file-toggle')) {
      const topic = event.target.dataset.topic;
      const files = [...document.querySelectorAll('.github-file-toggle')].filter(input => input.dataset.topic === topic && !input.disabled);
      const toggle = [...document.querySelectorAll('.github-topic-toggle')].find(input => input.dataset.topic === topic);
      if (toggle) toggle.checked = files.some(input => input.checked);
    }
    updateGitHubSelection();
  });
  document.querySelector('#github-apply').addEventListener('click', importGitHubSelection);
}
if (typeof module !== 'undefined') module.exports = { parseGitHubUrl, classifyGitHubFile, buildGitHubCandidates, fileTitle };

