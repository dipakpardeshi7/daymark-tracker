const lessons = [
  {
    title: 'Values & variables', subtitle: 'Give a value a name, then use it.',
    starter: '// Create score = 10 and bonus = 5.\n// Print their total.\n',
    concept: 'A variable is a name for a value. JavaScript can use that name later, so you do not have to repeat the value everywhere.',
    analogy: 'Write “score” on a small box and put 10 inside. When you use score, JavaScript looks in that box.',
    example: [
      ['const score = 10;', 'const creates a named value. Here score holds the number 10.'],
      ['const bonus = 5;', 'bonus is a second named value holding 5.'],
      ['console.log(score + bonus);', 'The + adds those values. console.log prints the answer: 15.']
    ],
    takeaway: 'Names make values reusable. A number stays a number when you store it in a variable.',
    prompt: 'Put the blocks in an order that creates score and bonus, then prints their total.',
    expected: '15', hint: 'Create both variables before the line that uses them.',
    wrong: 'The total should be 15. Make sure both variables are created before console.log adds them.',
    blocks: [
      { id: 'score', code: 'const score = 10;', kind: 'value' },
      { id: 'bonus', code: 'const bonus = 5;', kind: 'value' },
      { id: 'print', code: 'console.log(score + bonus);', kind: 'output' }
    ]
  },
  {
    title: 'Make decisions', subtitle: 'Let a condition choose what runs.',
    starter: 'const age = 18;\n// Print "Access granted" when age is at least 18.\n',
    concept: 'An if statement runs its code only when its condition is true. Comparison signs matter at the boundary.',
    analogy: 'A cinema checks your age at the door. If you meet the age rule, the door opens; otherwise, it stays closed.',
    example: [
      ['const age = 18;', 'age stores the number we want to check.'],
      ['if (age >= 18) {', '>= means “greater than or equal to”. Exactly 18 passes. The { opens the code that runs.'],
      ['  console.log("Access granted");', 'This line runs because the condition is true.'],
      ['}', 'The } closes the if block.']
    ],
    takeaway: 'An if statement needs a true condition and a matching pair of braces around its actions.',
    prompt: 'Build the age check so an 18-year-old sees the message.',
    expected: 'Access granted', hint: 'Use the condition with >=, then put the message inside its braces.',
    wrong: 'An age of exactly 18 must pass. Check that you chose >= and placed the print line inside the braces.',
    blocks: [
      { id: 'age', code: 'const age = 18;', kind: 'value' },
      { id: 'if', code: 'if (age >= 18) {', kind: 'control' },
      { id: 'print', code: 'console.log("Access granted");', kind: 'output' },
      { id: 'close', code: '}', kind: 'control' },
      { id: 'wrong-if', code: 'if (age > 18) {', kind: 'choice' }
    ]
  },
  {
    title: 'Write a function', subtitle: 'Make a small piece of reusable logic.',
    starter: '// Write greet(name), then print greet("Asha").\n',
    concept: 'A function groups instructions and can receive an input. return sends a result back to the place that called it.',
    analogy: 'Think of a greeting machine: give it a name, and it gives a greeting back.',
    example: [
      ['function greet(name) {', 'This declares greet and gives its input the name name. The { starts the function body.'],
      ['  return "Hello, " + name;', 'return combines the text with the supplied name and sends it back.'],
      ['}', 'The } finishes the function body.'],
      ['console.log(greet("Asha"));', 'Calling greet with Asha prints Hello, Asha.']
    ],
    takeaway: 'Declare a function, return its answer, then call it with an input.',
    prompt: 'Build the greeting function and call it with the name Asha.',
    expected: 'Hello, Asha', hint: 'Declare the function first, put return inside it, close it, then call greet.',
    wrong: 'The function should return “Hello, ” plus the supplied name. Make sure the call comes after the closing brace.',
    blocks: [
      { id: 'open', code: 'function greet(name) {', kind: 'control' },
      { id: 'return', code: 'return "Hello, " + name;', kind: 'value' },
      { id: 'close', code: '}', kind: 'control' },
      { id: 'call', code: 'console.log(greet("Asha"));', kind: 'output' }
    ]
  },
  {
    title: 'Work with arrays', subtitle: 'Keep several values together.',
    starter: 'const topics = ["Variables", "Functions"];\n// Add "Arrays", then print the number of topics.\n',
    concept: 'An array is an ordered list. You can add an item with push and count the items with length.',
    analogy: 'An array is like a shelf of labelled folders. push adds another folder to the end of the shelf.',
    example: [
      ['const topics = ["Variables", "Functions"];', 'The square brackets create an array with two items.'],
      ['topics.push("Arrays");', 'push adds Arrays as the third item.'],
      ['console.log(topics.length);', 'length counts all three items and prints 3.']
    ],
    takeaway: 'Arrays store lists. push changes the list; length tells you how many items it now contains.',
    prompt: 'Create the list, add Arrays, and print how many topics it contains.',
    expected: '3', hint: 'Add the new topic before checking the list’s length.',
    wrong: 'The answer should be 3. Check that push runs before the line that prints topics.length.',
    blocks: [
      { id: 'list', code: 'const topics = ["Variables", "Functions"];', kind: 'value' },
      { id: 'push', code: 'topics.push("Arrays");', kind: 'control' },
      { id: 'print', code: 'console.log(topics.length);', kind: 'output' }
    ]
  }
];

const storageKey = 'daymark-learning-path-preview-v2';
const oldStorageKey = 'daymark-learning-path-preview-v1';
const levelDescriptions = [
  'Guided: Start with the first step in place. For decisions and functions, the opening and closing braces stay together.',
  'Build it: Arrange every statement yourself, including separate braces where needed.',
  'Solve it: Build from scratch with extra choices. Decide which lines actually solve the lesson.'
];
const extraBlocks = [
  [{ id: 'wrong-sum', code: 'console.log(score * bonus);', kind: 'choice' }, { id: 'wrong-value', code: 'const score = "10";', kind: 'choice' }],
  [{ id: 'wrong-if', code: 'if (age > 18) {', kind: 'choice' }, { id: 'wrong-print', code: 'console.log("Access denied");', kind: 'choice' }],
  [{ id: 'wrong-return', code: 'return name;', kind: 'choice' }, { id: 'wrong-call', code: 'console.log(greet());', kind: 'choice' }],
  [{ id: 'wrong-count', code: 'console.log(topics.length - 1);', kind: 'choice' }, { id: 'wrong-push', code: 'topics.push("Functions");', kind: 'choice' }]
];
function blocksForLesson(index, level) {
  if (level === 0 && index === 1) return [lessons[index].blocks[0], { id: 'paired-if', code: 'if (age >= 18) {\n  console.log("Access granted");\n}', kind: 'control' }];
  if (level === 0 && index === 2) return [{ id: 'paired-function', code: 'function greet(name) {\n  return "Hello, " + name;\n}', kind: 'control' }, lessons[index].blocks[3]];
  const correct = lessons[index].blocks.filter((block) => block.kind !== 'choice');
  return level === 2 ? [...correct, ...extraBlocks[index]] : correct;
}
const blankLevels = () => lessons.map(() => [[], [], []]);
let state = { selected: 0, levels: lessons.map(() => 0), levelDone: lessons.map(() => [false, false, false]), programs: blankLevels(), codes: lessons.map((lesson) => [lesson.starter, lesson.starter, lesson.starter]), modes: lessons.map(() => ['blocks', 'blocks', 'blocks']) };
try {
  const stored = JSON.parse(localStorage.getItem(storageKey) || localStorage.getItem(oldStorageKey) || 'null');
  if (stored) {
    state.selected = Number.isInteger(stored.selected) && stored.selected >= 0 && stored.selected < lessons.length ? stored.selected : 0;
    state.levels = lessons.map((_, i) => [0, 1, 2].includes(stored.levels?.[i]) ? stored.levels[i] : 0);
    state.levelDone = lessons.map((_, i) => [0, 1, 2].map((level) => !!(stored.levelDone?.[i]?.[level] ?? (level === 0 && stored.done?.[i]))));
    state.programs = lessons.map((_, i) => [0, 1, 2].map((level) => {
      const source = Array.isArray(stored.programs?.[i]?.[level]) ? stored.programs[i][level] : level === 0 && Array.isArray(stored.programs?.[i]) ? stored.programs[i] : [];
      return source.filter((id, position) => blocksForLesson(i, level).some((block) => block.id === id) && source.indexOf(id) === position);
    }));
    state.codes = lessons.map((lesson, i) => [0, 1, 2].map((level) => typeof stored.codes?.[i]?.[level] === 'string' ? stored.codes[i][level] : level === 0 && typeof stored.codes?.[i] === 'string' ? stored.codes[i] : lesson.starter));
    state.modes = lessons.map((_, i) => [0, 1, 2].map((level) => (stored.modes?.[i]?.[level] === 'code' || (level === 0 && stored.modes?.[i] === 'code')) ? 'code' : 'blocks'));
  }
} catch { /* Browser storage is optional for the preview. */ }

function activeLevel(index = state.selected) { return state.levels[index]; }
function activeBlocks(index = state.selected) { return blocksForLesson(index, activeLevel(index)); }
function activeProgram(index = state.selected) { return state.programs[index][activeLevel(index)]; }
function lessonDone(index) { return state.levelDone[index].some(Boolean); }

const $ = (id) => document.getElementById(id);
let runSequence = 0;

function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* Keep working in memory. */ }
}

function setFeedback(title, detail, kind = '') {
  const box = $('feedback');
  box.className = `feedback ${kind}`;
  box.replaceChildren();
  const heading = document.createElement('strong');
  heading.textContent = title;
  const copy = document.createElement('p');
  copy.textContent = detail;
  box.append(heading, copy);
}

function renderProgress() {
  const done = lessons.filter((_, index) => lessonDone(index)).length;
  $('side-progress-count').textContent = `${done} / ${lessons.length}`;
  $('side-progress-bar').style.width = `${done / lessons.length * 100}%`;
  $('hero-percent').textContent = `${Math.round(done / lessons.length * 100)}%`;
  $('progress-ring').style.setProperty('--progress', `${done / lessons.length * 100}%`);
  $('hero-progress-note').textContent = done ? `${done} starter lesson${done === 1 ? '' : 's'} complete` : 'Your first step starts here';
  $('javascript-card-progress').textContent = `${done} / ${lessons.length} complete`;
  renderChallengeSummary();
}

function renderChallengeSummary() {
  let completed = 0, xp = 0;
  try {
    const stored = JSON.parse(localStorage.getItem('daymark-challenge-design-demo-v1') || 'null');
    for (let i = 0; i < 2; i++) {
      const levels = Array.isArray(stored?.levelDone?.[i]) ? stored.levelDone[i] : [!!stored?.completed?.[i], !!stored?.completed?.[i], !!stored?.completed?.[i]];
      if (levels.every(Boolean)) completed++;
      levels.forEach((done, index) => { if (done) xp += [20, 30, 50][index] || 0; });
    }
  } catch { /* The challenge preview still works without stored progress. */ }
  $('challenge-card-progress').textContent = `${completed} / 2 challenges`;
  $('challenge-card-xp').textContent = `${xp} XP`;
}

function renderRoute() {
  const route = location.hash;
  const view = route.startsWith('#/learning-path/javascript') ? 'javascript' : route === '#/learning-path/typescript' ? 'typescript' : 'paths';
  $('paths-view').hidden = view !== 'paths';
  $('javascript-view').hidden = view !== 'javascript';
  $('typescript-view').hidden = view !== 'typescript';
  $('javascript-sidebar').hidden = view !== 'javascript';
  const activePath = view === 'typescript' ? 'typescript' : 'javascript';
  $('active-path-link').href = `#/learning-path/${activePath}`;
  $('active-path-name').textContent = activePath === 'typescript' ? 'TypeScript' : 'JavaScript';
  $('active-path-icon').textContent = activePath === 'typescript' ? 'TS' : 'JS';
  $('active-path-link').classList.toggle('active', view !== 'paths');
  $('mobile-path-select').value = activePath;
  $('breadcrumb').textContent = view === 'javascript' ? 'LEARNING PATH / JAVASCRIPT' : view === 'typescript' ? 'LEARNING PATH / TYPESCRIPT' : 'LEARNING PATH';
  for (const name of ['learning-path', 'javascript', 'typescript']) {
    const item = $(`nav-${name}`);
    const active = name === (view === 'paths' ? 'learning-path' : view);
    item.classList.toggle('active', name === 'learning-path' && active);
    if (active) item.setAttribute('aria-current', 'page'); else item.removeAttribute('aria-current');
  }
  document.title = view === 'javascript' ? 'JavaScript · Daymark Learn' : view === 'typescript' ? 'TypeScript · Daymark Learn' : 'Learning Path · Daymark Learn';
}

function renderNav() {
  const nav = $('lesson-nav');
  nav.replaceChildren();
  lessons.forEach((lesson, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `lesson-link ${index === state.selected ? 'selected' : ''}`;
    button.setAttribute('aria-current', index === state.selected ? 'page' : 'false');
    const number = document.createElement('span');
    number.className = `lesson-number ${lessonDone(index) ? 'done' : ''}`;
    number.textContent = lessonDone(index) ? '✓' : String(index + 1).padStart(2, '0');
    const label = document.createElement('span');
    label.className = 'lesson-link-copy';
    const title = document.createElement('strong');
    title.textContent = lesson.title;
    const status = document.createElement('small');
    status.textContent = lessonDone(index) ? `${state.levelDone[index].filter(Boolean).length}/3 levels complete` : index === state.selected ? 'You are here' : 'Ready to learn';
    label.append(title, status);
    button.append(number, label);
    button.addEventListener('click', () => selectLesson(index));
    nav.append(button);
  });
}

function codeForLesson(index) {
  const blocks = activeBlocks(index);
  return activeProgram(index).map((id) => blocks.find((block) => block.id === id)?.code || '').join('\n');
}

function currentPracticeCode(index = state.selected) {
  return state.modes[index][activeLevel(index)] === 'code' ? state.codes[index][activeLevel(index)] : codeForLesson(index);
}

function renderPracticeMode() {
  const index = state.selected;
  const codeMode = state.modes[index][activeLevel(index)] === 'code';
  $('blocks-workspace').hidden = codeMode;
  $('code-workspace').hidden = !codeMode;
  $('blocks-mode').setAttribute('aria-pressed', String(!codeMode));
  $('code-mode').setAttribute('aria-pressed', String(codeMode));
  $('run-button').textContent = codeMode ? 'Run my code' : 'Run my program';
  const complete = state.levelDone[index][activeLevel(index)];
  $('practice-badge').textContent = complete ? `LEVEL ${activeLevel(index) + 1} COMPLETE` : 'IN PROGRESS';
  $('practice-badge').classList.toggle('complete', complete);
}

function setPracticeMode(mode) {
  state.modes[state.selected][activeLevel()] = mode;
  save();
  renderPracticeMode();
  resetFeedback();
}

function resetFeedback() {
  runSequence++;
  setFeedback('Ready when you are', state.modes[state.selected][activeLevel()] === 'code' ? 'Write your own JavaScript, then run it to check the output.' : 'Put the blocks in order, then run your program.');
}

function moveBlock(id, target) {
  const program = activeProgram();
  const position = program.indexOf(id);
  if (position < 0) return;
  program.splice(position, 1);
  program.splice(Math.max(0, Math.min(target, program.length)), 0, id);
  save(); renderBuilder(); resetFeedback();
}

function addBlock(id, at = activeProgram().length) {
  const program = activeProgram();
  if (program.includes(id)) return;
  program.splice(at, 0, id);
  save(); renderBuilder(); resetFeedback();
}

function renderBuilder() {
  const blocks = activeBlocks();
  const program = activeProgram();
  const shelf = $('block-palette');
  const output = $('program-blocks');
  shelf.replaceChildren(); output.replaceChildren();
  blocks.forEach((block) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `code-block ${block.kind}`;
    button.textContent = block.code;
    button.disabled = program.includes(block.id);
    button.draggable = !button.disabled;
    button.setAttribute('aria-label', `Add block: ${block.code}`);
    button.addEventListener('click', () => addBlock(block.id));
    button.addEventListener('dragstart', (event) => event.dataTransfer.setData('text/plain', block.id));
    shelf.append(button);
  });
  if (!program.length) {
    const empty = document.createElement('p');
    empty.className = 'program-empty';
    empty.textContent = 'Tap a block to start your program.';
    output.append(empty);
  }
  program.forEach((id, index) => {
    const block = blocks.find((item) => item.id === id);
    const row = document.createElement('div');
    row.className = `program-row ${block.kind}`;
    row.draggable = true;
    row.addEventListener('dragstart', (event) => event.dataTransfer.setData('text/plain', id));
    row.addEventListener('dragover', (event) => event.preventDefault());
    row.addEventListener('drop', (event) => { event.preventDefault(); event.stopPropagation(); const moved = event.dataTransfer.getData('text/plain'); if (program.includes(moved)) moveBlock(moved, index); else if (blocks.some((item) => item.id === moved)) addBlock(moved, index); });
    const code = document.createElement('code');
    code.textContent = block.code;
    const actions = document.createElement('span');
    actions.className = 'row-actions';
    [['↑', 'Move block up', index - 1], ['↓', 'Move block down', index + 1], ['×', 'Remove block', null]].forEach(([symbol, label, target]) => {
      const control = document.createElement('button');
      control.type = 'button'; control.textContent = symbol;
      control.setAttribute('aria-label', `${label}: ${block.code}`);
      control.disabled = target !== null && (target < 0 || target >= program.length);
      control.addEventListener('click', () => { if (target === null) { program.splice(program.indexOf(id), 1); save(); renderBuilder(); resetFeedback(); } else moveBlock(id, target); });
      actions.append(control);
    });
    row.append(code, actions); output.append(row);
  });
  output.ondragover = (event) => event.preventDefault();
  output.ondrop = (event) => { event.preventDefault(); const id = event.dataTransfer.getData('text/plain'); if (program.includes(id)) moveBlock(id, program.length - 1); else if (blocks.some((block) => block.id === id)) addBlock(id); };
  $('code-preview').textContent = codeForLesson(state.selected) || '// Your code appears here';
}

function renderLevels() {
  const index = state.selected;
  const level = activeLevel();
  document.querySelectorAll('.level-buttons button').forEach((button) => {
    const number = Number(button.getAttribute('data-level'));
    const complete = state.levelDone[index][number];
    button.setAttribute('aria-pressed', String(number === level));
    button.querySelector('em').textContent = complete ? '✓ Completed' : number === level ? 'Current level' : 'Ready';
    button.classList.toggle('completed', complete);
  });
  $('level-progress').textContent = `${state.levelDone[index].filter(Boolean).length} of 3 levels complete`;
  $('level-description').textContent = levelDescriptions[level];
}

function selectLevel(level) {
  if (![0, 1, 2].includes(level)) return;
  state.levels[state.selected] = level;
  if (level === 0 && !state.programs[state.selected][0].length) state.programs[state.selected][0] = [blocksForLesson(state.selected, 0)[0].id];
  save();
  $('code-editor').value = state.codes[state.selected][level];
  renderLevels(); renderBuilder(); renderPracticeMode(); resetFeedback();
  $('lesson-complete').hidden = !state.levelDone[state.selected][level];
}

function selectLesson(index) {
  state.selected = index;
  save(); renderProgress(); renderNav();
  const lesson = lessons[index];
  $('lesson-heading').textContent = lesson.title;
  $('lesson-subheading').textContent = lesson.subtitle;
  $('lesson-position').textContent = `Lesson ${index + 1} of ${lessons.length}`;
  $('concept-title').textContent = lesson.title;
  $('concept-copy').textContent = lesson.concept;
  $('analogy-copy').textContent = lesson.analogy;
  $('takeaway-copy').textContent = lesson.takeaway;
  $('practice-prompt').textContent = lesson.prompt;
  $('expected-output').textContent = lesson.expected;
  $('code-editor').value = state.codes[index][activeLevel(index)];
  renderLevels();
  renderPracticeMode();
  $('lesson-complete').hidden = !state.levelDone[index][activeLevel(index)];
  $('next-lesson').textContent = index === lessons.length - 1 ? 'Back to first lesson' : 'Next lesson';
  $('hint-button').textContent = 'Show a hint';
  const example = $('example-code');
  example.replaceChildren();
  lesson.example.forEach(([line, explanation], lineIndex) => {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'example-line';
    button.setAttribute('aria-label', `Explain line ${lineIndex + 1}: ${line}`);
    button.innerHTML = `<span>${String(lineIndex + 1).padStart(2, '0')}</span>`;
    const code = document.createElement('code');
    code.textContent = line;
    button.append(code);
    button.addEventListener('click', () => {
      example.querySelectorAll('.example-line').forEach((item) => item.classList.remove('active'));
      button.classList.add('active');
      $('line-explanation').textContent = explanation;
    });
    example.append(button);
  });
  example.firstElementChild?.click();
  if (activeLevel(index) === 0 && !activeProgram(index).length) state.programs[index][0] = [blocksForLesson(index, 0)[0].id];
  renderBuilder(); resetFeedback();
}

function runInWorker(code) {
  return new Promise((resolve) => {
    const script = `self.onmessage = ({data}) => { try { const lines = []; const log = (...args) => lines.push(args.map(String).join(' ')); new Function('console', data.code)({log}); self.postMessage({output: lines.join('\\n')}); } catch (error) { self.postMessage({error: String(error.message || error)}); } };`;
    const url = URL.createObjectURL(new Blob([script], { type: 'text/javascript' }));
    let worker;
    try { worker = new Worker(url); } catch { URL.revokeObjectURL(url); resolve({ error: 'The browser could not start the practice runner.' }); return; }
    let finished = false;
    const finish = (value) => { if (finished) return; finished = true; clearTimeout(timer); worker.terminate(); URL.revokeObjectURL(url); resolve(value); };
    const timer = setTimeout(() => finish({ error: 'The program took too long to run.' }), 2000);
    worker.onmessage = (event) => finish(event.data);
    worker.onerror = () => finish({ error: 'The practice runner stopped. Check the order of your blocks.' });
    worker.postMessage({ code });
  });
}

function codePracticeFeedback(index, code) {
  if (index === 0 && (!/\b(?:const|let|var)\s+score\b/.test(code) || !/\b(?:const|let|var)\s+bonus\b/.test(code))) return 'Your output is right. Now create score and bonus as variables so you practise this lesson’s main idea.';
  if (index === 1 && !/\bif\s*\(\s*age\s*>=\s*18\s*\)/.test(code)) return 'Your output is right. Now use an if condition with age >= 18 so exactly 18 is included.';
  if (index === 2 && (!/\bfunction\s+greet\s*\(/.test(code) || !/\breturn\b/.test(code) || !/\bgreet\s*\(\s*['"]Asha['"]\s*\)/.test(code))) return 'Your output is right. Now declare greet, return its result, and call greet with Asha.';
  if (index === 3 && (!/\.push\s*\(/.test(code) || !/\.length\b/.test(code))) return 'Your output is right. Now practise adding an item with push and counting items with length.';
  return '';
}

document.querySelectorAll('.level-buttons button').forEach((button) => button.addEventListener('click', () => selectLevel(Number(button.getAttribute('data-level')))));
$('path-picker').querySelectorAll('a').forEach((link) => link.addEventListener('click', () => { $('path-picker').open = false; }));
$('mobile-path-select').addEventListener('change', () => { location.hash = `#/learning-path/${$('mobile-path-select').value}`; });
$('clear-program').addEventListener('click', () => { state.programs[state.selected][activeLevel()] = []; save(); renderBuilder(); resetFeedback(); });
$('blocks-mode').addEventListener('click', () => setPracticeMode('blocks'));
$('code-mode').addEventListener('click', () => setPracticeMode('code'));
$('code-editor').addEventListener('input', () => { state.codes[state.selected][activeLevel()] = $('code-editor').value; save(); resetFeedback(); });
$('hint-button').addEventListener('click', () => { const button = $('hint-button'); const showing = button.textContent === 'Hide hint'; button.textContent = showing ? 'Show a hint' : 'Hide hint'; setFeedback(showing ? 'Ready when you are' : 'A helpful hint', showing ? 'Put the blocks in order, then run your program.' : lessons[state.selected].hint, showing ? '' : 'hint'); });
$('next-lesson').addEventListener('click', () => { selectLesson((state.selected + 1) % lessons.length); document.querySelector('.section-heading').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
$('run-button').addEventListener('click', async () => {
  const index = state.selected;
  const level = activeLevel(index);
  const mode = state.modes[index][level];
  const code = currentPracticeCode(index);
  const sequence = ++runSequence;
  if (!code.trim()) { setFeedback('Start your program', mode === 'code' ? 'Type some JavaScript in the editor, then run it.' : 'Tap a block in the library to add it to your program.', 'error'); return; }
  $('run-button').disabled = true;
  setFeedback('Running your program…', 'Checking the output from your JavaScript.');
  const result = await runInWorker(code);
  $('run-button').disabled = false;
  if (index !== state.selected || level !== activeLevel(index) || mode !== state.modes[index][level] || sequence !== runSequence || code !== currentPracticeCode(index)) return;
  if (result.error) { setFeedback('JavaScript needs a fix', `${result.error}. ${mode === 'code' ? 'Check your punctuation, names, and matching braces.' : 'Check the order of the blocks and matching braces.'}`, 'error'); return; }
  if (result.output !== lessons[index].expected) { setFeedback('Not quite yet', `Expected: ${lessons[index].expected}. Your program printed: ${result.output || '(nothing)'}. ${lessons[index].wrong}`, 'error'); return; }
  if (mode === 'code') {
    const feedback = codePracticeFeedback(index, code);
    if (feedback) { setFeedback('Practise the concept', feedback, 'hint'); return; }
  }
  state.levelDone[index][level] = true;
  save(); renderProgress(); renderNav();
  renderLevels(); renderPracticeMode();
  $('lesson-complete').hidden = false;
  setFeedback(mode === 'code' ? 'Your own code works!' : 'You made it work!', `Your program printed ${result.output}. You can revisit this lesson any time.`, 'success');
});

selectLesson(state.selected);
window.addEventListener('hashchange', renderRoute);
window.addEventListener('focus', renderChallengeSummary);
if (!location.hash) location.hash = '#/learning-path';
renderRoute();
