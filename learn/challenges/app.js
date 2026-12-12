const challenges = [
  {
    title: 'Build a discount calculator',
    description: 'Write a function named discountPrice that accepts the original price and discount percentage. Return the final price after the discount.',
    example: 'discountPrice(100, 20) → 80',
    hint: 'First calculate price × percent / 100. Subtract that amount from the original price.',
    concept: 'A function receives a price and a percent. First turn the percent into a discount amount, then subtract it from the price.',
    explanation: ['price and percent are the two inputs.', 'price * percent / 100 finds the amount to remove.', 'return sends the final price back to the caller.'],
    starter: 'function discountPrice(price, percent) {\n  // Write your solution here\n}\n',
    solution: 'function discountPrice(price, percent) {\n  return price - (price * percent / 100);\n}\n',
    functionName: 'discountPrice',
    cases: [[100, 20, 80], [50, 10, 45], [80, 0, 80], [100, 100, 0]],
    blocks: [
      { id: 'function', label: 'function discountPrice(price, percent)', kind: 'function' },
      { id: 'open', label: '{', kind: 'syntax' },
      { id: 'calculate', label: 'const discount = price * percent / 100;', kind: 'logic' },
      { id: 'return', label: 'return price - discount;', kind: 'return' },
      { id: 'close', label: '}', kind: 'syntax' },
      { id: 'decoy', label: 'return price * percent;', kind: 'return' }
    ],
    sampleBlocks: ['function', 'open', 'calculate', 'return', 'close']
  },
  {
    title: 'Check a password',
    description: 'Write a function named isStrongPassword that accepts a password string. Return true when it has at least 8 characters, and false otherwise.',
    example: 'isStrongPassword("daymark9") → true',
    hint: 'Check the string’s length and compare it with 8.',
    concept: 'A password with eight or more characters passes. The boundary matters: exactly eight must return true.',
    explanation: ['password is the text received by the function.', 'password.length counts its characters.', '>= 8 includes passwords that have exactly eight characters.'],
    starter: 'function isStrongPassword(password) {\n  // Write your solution here\n}\n',
    solution: 'function isStrongPassword(password) {\n  return password.length >= 8;\n}\n',
    functionName: 'isStrongPassword',
    cases: [['daymark9', true], ['short', false], ['12345678', true], ['', false]],
    blocks: [
      { id: 'function', label: 'function isStrongPassword(password)', kind: 'function' },
      { id: 'open', label: '{', kind: 'syntax' },
      { id: 'return', label: 'return password.length >= 8;', kind: 'return' },
      { id: 'close', label: '}', kind: 'syntax' },
      { id: 'decoy', label: 'return password.length > 8;', kind: 'return' }
    ],
    sampleBlocks: ['function', 'open', 'return', 'close']
  }
];

const storageKey = 'daymark-challenge-design-demo-v1';
const levelXP = [20, 30, 50];
let saved = { completed: [false, false], code: [challenges[0].starter, challenges[1].starter], blocks: [[], []], mode: ['blocks', 'blocks'], level: [1, 1], levelDone: [[false, false, false], [false, false, false]], drafts: [{}, {}] };
try {
  const parsed = JSON.parse(localStorage.getItem(storageKey) || 'null');
  if (parsed && Array.isArray(parsed.completed) && Array.isArray(parsed.code)) {
    saved = {
      completed: [!!parsed.completed[0], !!parsed.completed[1]],
      code: [String(parsed.code[0] || challenges[0].starter), String(parsed.code[1] || challenges[1].starter)],
      blocks: [0, 1].map((i) => Array.isArray(parsed.blocks?.[i]) ? parsed.blocks[i].filter((id) => challenges[i].blocks.some((block) => block.id === id)).slice(0, challenges[i].blocks.length) : []),
      mode: [0, 1].map((i) => parsed.mode?.[i] === 'code' ? 'code' : 'blocks'),
      level: [0, 1].map((i) => [1, 2, 3].includes(parsed.level?.[i]) ? parsed.level[i] : 1),
      levelDone: [0, 1].map((i) => Array.isArray(parsed.levelDone?.[i]) ? [0, 1, 2].map((j) => !!parsed.levelDone[i][j]) : [!!parsed.completed[i], !!parsed.completed[i], !!parsed.completed[i]]),
      drafts: [0, 1].map((i) => parsed.drafts?.[i] && typeof parsed.drafts[i] === 'object' ? parsed.drafts[i] : {})
    };
  }
} catch { /* Keep the demo usable if browser storage is disabled. */ }
for (let i = 0; i < 2; i++) if (saved.level[i] === 1) saved.blocks[i] = saved.blocks[i].filter((id) => !['function', 'open', 'close', 'decoy'].includes(id));
for (let i = 0; i < 2; i++) saved.completed[i] = saved.levelDone[i].every(Boolean);

const $ = (id) => document.getElementById(id);
const challengeDialog = $('challenge-dialog');
const successDialog = $('success-dialog');
let active = 0;
let lastPassingCode = null;
let step = 'understand';

function persist() {
  try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch { /* Demo still works in memory. */ }
}

function currentCode() {
  if (saved.mode[active] === 'code') return $('code-editor').value;
  const blocks = challenges[active].blocks;
  const lines = saved.blocks[active].map((id) => blocks.find((block) => block.id === id)?.label || '');
  return saved.level[active] === 1 ? [blocks[0].label, '{', ...lines, '}'].join('\n') : lines.join('\n');
}

function levelCases() {
  return challenges[active].cases;
}

function codeStarter(challenge, level) {
  if (level === 1) return challenge.starter;
  if (level === 2) return `${challenge.starter.split('{')[0].trimEnd()}\n  // Add {, your logic, and }\n`;
  return '// Write the complete function here\n';
}

function showStep(next) {
  step = next;
  for (const name of ['understand', 'build', 'apply']) {
    $(`${name}-panel`).hidden = name !== next;
    document.querySelector(`[data-step="${name}"]`).setAttribute('aria-current', String(name === next));
  }
  if (next === 'build') updateFeedback();
}

function setLevel(level) {
  if (saved.level[active] !== level) {
    const previous = saved.level[active];
    saved.drafts[active][previous] = { blocks: [...saved.blocks[active]], code: $('code-editor').value, mode: saved.mode[active] };
    saved.level[active] = level;
    const draft = saved.drafts[active][level];
    saved.blocks[active] = Array.isArray(draft?.blocks) ? [...draft.blocks] : [];
    saved.code[active] = typeof draft?.code === 'string' ? draft.code : codeStarter(challenges[active], level);
    saved.mode[active] = draft?.mode === 'code' ? 'code' : 'blocks';
    $('code-editor').value = saved.code[active];
    persist();
  }
  document.querySelectorAll('[data-level]').forEach((button) => {
    const number = Number(button.dataset.level);
    button.setAttribute('aria-pressed', String(number === level));
    button.querySelector('em').textContent = saved.levelDone[active][number - 1] ? '✓ Completed' : number === level ? 'Current level' : number === 1 ? 'Start here' : number === 3 ? 'Final test' : 'Next step';
  });
  $('level-progress').textContent = `${saved.levelDone[active].filter(Boolean).length} of 3 levels complete`;
  $('level-description').textContent = [
    'The function and its matching { } are provided. Build the logic inside.',
    'Add the braces and body yourself. Only useful blocks are shown.',
    'Start from scratch in code mode, or choose from extra blocks.'
  ][level - 1];
  $('build-intro').textContent = `Level ${level}: ${$('level-description').textContent}`;
  renderBlocks();
  setMode(saved.mode[active]);
  resetTestResult();
  $('submit').textContent = saved.levelDone[active][level - 1] ? 'Level completed' : `Complete level ${level} · +${levelXP[level - 1]} XP`;
}

function resetTestResult() {
  lastPassingCode = null;
  $('submit').disabled = true;
  renderTests();
  setResult('Ready when you are', 'Run the tests to check this version.', '');
  updateFeedback();
}

function setMode(mode) {
  saved.mode[active] = mode;
  persist();
  $('blocks-tab').setAttribute('aria-selected', String(mode === 'blocks'));
  $('code-tab').setAttribute('aria-selected', String(mode === 'code'));
  $('blocks-panel').hidden = mode !== 'blocks';
  $('code-panel').hidden = mode !== 'code';
  resetTestResult();
}

function addBlock(id, position = saved.blocks[active].length) {
  const selected = saved.blocks[active];
  if (selected.includes(id) || !challenges[active].blocks.some((block) => block.id === id)) return;
  selected.splice(position, 0, id);
  persist();
  renderBlocks();
  resetTestResult();
}

function moveBlock(id, position) {
  const selected = saved.blocks[active];
  const oldPosition = selected.indexOf(id);
  if (oldPosition < 0) return;
  selected.splice(oldPosition, 1);
  selected.splice(Math.max(0, Math.min(position, selected.length)), 0, id);
  persist();
  renderBlocks();
  resetTestResult();
}

function renderBlocks() {
  const selected = saved.blocks[active];
  const palette = $('block-palette');
  const program = $('program-blocks');
  palette.replaceChildren();
  program.replaceChildren();
  const level = saved.level[active];
  const available = challenges[active].blocks.filter((block) => level === 1 ? !['function', 'open', 'close', 'decoy'].includes(block.id) : level === 2 ? block.id !== 'decoy' : true);
  for (const block of available) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `block block-${block.kind}`;
    button.textContent = block.label;
    button.title = 'Add this block to your program';
    button.disabled = selected.includes(block.id);
    button.draggable = !button.disabled;
    button.addEventListener('click', () => addBlock(block.id));
    button.addEventListener('dragstart', (event) => event.dataTransfer.setData('text/plain', JSON.stringify({ source: 'palette', id: block.id })));
    palette.append(button);
  }
  if (!selected.length) {
    const empty = document.createElement('p');
    empty.className = 'program-empty';
    empty.textContent = 'Drop your first block here, or tap one in the library.';
    program.append(empty);
  }
  if (level === 1) {
    const start = document.createElement('div');
    start.className = 'fixed-block';
    start.textContent = `${challenges[active].blocks[0].label} {`;
    program.prepend(start);
  }
  selected.forEach((id, index) => {
    const block = challenges[active].blocks.find((item) => item.id === id);
    const row = document.createElement('div');
    row.className = `program-row block-${block.kind}`;
    row.draggable = true;
    row.addEventListener('dragstart', (event) => event.dataTransfer.setData('text/plain', JSON.stringify({ source: 'program', id })));
    row.addEventListener('dragover', (event) => { event.preventDefault(); row.classList.add('drop-target'); });
    row.addEventListener('dragleave', () => row.classList.remove('drop-target'));
    row.addEventListener('drop', (event) => {
      event.preventDefault();
      event.stopPropagation();
      row.classList.remove('drop-target');
      try {
        const item = JSON.parse(event.dataTransfer.getData('text/plain'));
        if (item.source === 'palette') addBlock(item.id, index);
        if (item.source === 'program') moveBlock(item.id, index);
      } catch { /* Ignore unrelated drops. */ }
    });
    const number = document.createElement('span');
    number.className = 'program-number';
    number.textContent = String(index + 1).padStart(2, '0');
    const label = document.createElement('code');
    label.textContent = block.label;
    const controls = document.createElement('span');
    controls.className = 'block-controls';
    for (const [symbol, offset, action] of [['↑', -1, 'Move up'], ['↓', 1, 'Move down']]) {
      const control = document.createElement('button');
      control.type = 'button';
      control.textContent = symbol;
      control.setAttribute('aria-label', `${action}: ${block.label}`);
      control.disabled = index + offset < 0 || index + offset >= selected.length;
      control.addEventListener('click', () => moveBlock(id, index + offset));
      controls.append(control);
    }
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `Remove: ${block.label}`);
    remove.addEventListener('click', () => {
      selected.splice(selected.indexOf(id), 1);
      persist();
      renderBlocks();
      resetTestResult();
    });
    controls.append(remove);
    row.append(number, label, controls);
    program.append(row);
  });
  if (level === 1) {
    const end = document.createElement('div');
    end.className = 'fixed-block';
    end.textContent = '}';
    program.append(end);
  }
  $('generated-code').textContent = currentCode() || '// Add blocks to see your JavaScript here';
}

function braceIssue(code) {
  const stack = [];
  let quote = '', comment = '', line = 1;
  for (let i = 0; i < code.length; i++) {
    const char = code[i], next = code[i + 1];
    if (char === '\n') { line++; if (comment === 'line') comment = ''; continue; }
    if (comment === 'line') continue;
    if (comment === 'block') { if (char === '*' && next === '/') { comment = ''; i++; } continue; }
    if (quote) { if (char === '\\') { i++; continue; } if (char === quote) quote = ''; continue; }
    if (char === '/' && next === '/') { comment = 'line'; i++; continue; }
    if (char === '/' && next === '*') { comment = 'block'; i++; continue; }
    if ('"\'`'.includes(char)) { quote = char; continue; }
    if (char === '{') stack.push(line);
    if (char === '}') { if (!stack.length) return { message: `Line ${line}: This } has no matching { . Remove it or add an opening { before it.`, line }; stack.pop(); }
  }
  return stack.length ? { message: `The { opened on line ${stack.at(-1)} needs a closing }.`, line: stack.at(-1), fix: true } : null;
}

function addMissingBrace() {
  if (saved.mode[active] === 'blocks') addBlock('close');
  else {
    $('code-editor').value = $('code-editor').value.trimEnd() + '\n}\n';
    $('code-editor').dispatchEvent(new Event('input'));
  }
}

function updateFeedback() {
  const box = $('feedback');
  if (!box) return;
  box.replaceChildren();
  const code = currentCode();
  let issue;
  if (!code.trim() || (saved.mode[active] === 'blocks' && !saved.blocks[active].length)) {
    issue = { type: 'tip', message: 'Start with the statements your function needs. The preview will show your program.' };
  } else {
    const brace = braceIssue(code);
    if (brace) issue = { type: 'error', ...brace };
    else {
      try { new Function(code); }
      catch (error) { issue = { type: 'error', message: `JavaScript cannot read this program: ${error.message}. Check the order of your blocks or the punctuation near the end of the code.` }; }
    }
    if (!issue) {
      const lines = code.split('\n');
      const returns = lines.map((line, index) => /\breturn\b/.test(line) ? index + 1 : 0).filter(Boolean);
      if (!returns.length) issue = { type: 'warning', message: 'Your function does not return a value yet. Add a return statement so the tests can read your answer.' };
      else if (returns.length > 1 && saved.mode[active] === 'blocks') issue = { type: 'warning', message: `The return on line ${returns[0]} ends the function. The later return on line ${returns[1]} cannot run; remove the answer you do not want.` };
      else if (active === 0 && /return\s+price\s*\*\s*percent\b/.test(code)) issue = { type: 'warning', message: 'This returns the discount amount multiplied by 100, not the final price. Calculate the discount and subtract it from price.' };
      else if (active === 1 && /password\.length\s*>\s*8/.test(code)) issue = { type: 'warning', message: 'A password with exactly 8 characters must pass. Use >= 8 so the boundary is included.' };
    }
  }
  if (!issue) issue = { type: 'good', message: 'No obvious syntax or logic issue found. Try the tests to check your answer.' };
  box.className = `feedback ${issue.type}`;
  const label = document.createElement('strong');
  label.textContent = issue.type === 'error' ? 'Check your syntax' : issue.type === 'warning' ? 'Think about the logic' : issue.type === 'good' ? 'Ready to test' : 'Builder tip';
  const message = document.createElement('p');
  message.textContent = issue.message;
  box.append(label, message);
  if (issue.fix) {
    const fix = document.createElement('button');
    fix.type = 'button';
    fix.textContent = 'Add missing }';
    fix.addEventListener('click', addMissingBrace);
    box.append(fix);
  }
  box.hidden = false;
}

function explainFailure(index, testCase, outcome) {
  const actual = JSON.stringify(outcome.actual);
  if (index === 0) {
    const [price, percent, expected] = testCase;
    if (percent === 0) return `With 0% off, the discount is 0, so ${price} must stay ${price}. Your function returned ${actual}. Check the formula and return value.`;
    if (percent === 100) return `100% off removes the whole ${price}, leaving 0. Your function returned ${actual}. Check the boundary case.`;
    return `${percent}% of ${price} is ${price * percent / 100}. Subtract that from ${price} to get ${expected}. Your function returned ${actual}.`;
  }
  const [password, expected] = testCase;
  if (password.length === 8) return `"${password}" has exactly 8 characters, so the answer is true. Your function returned ${actual}. Check whether you used >= instead of >.`;
  return `"${password}" has ${password.length} characters. The rule is 8 or more, so the answer is ${expected}. Your function returned ${actual}.`;
}

function renderTests(result) {
  const list = $('test-list');
  list.replaceChildren();
  levelCases().forEach((testCase, index) => {
    const row = document.createElement('div');
    row.className = 'test-row';
    const outcome = result?.outcomes?.[index];
    const icon = document.createElement('span');
    icon.className = `test-icon ${outcome ? outcome.pass ? 'passed' : 'failed' : ''}`;
    icon.textContent = outcome ? outcome.pass ? '✓' : '×' : '○';
    const detail = document.createElement('div');
    const call = document.createElement('code');
    const inputs = testCase.slice(0, -1).map((value) => JSON.stringify(value)).join(', ');
    call.textContent = `${challenges[active].functionName}(${inputs})`;
    const expected = document.createElement('small');
    expected.textContent = `Expected: ${JSON.stringify(testCase.at(-1))}` + (outcome && !outcome.pass ? ` · Your result: ${JSON.stringify(outcome.actual)}` : '');
    detail.append(call, expected);
    if (outcome && !outcome.pass) {
      const explanation = document.createElement('p');
      explanation.className = 'test-explanation';
      explanation.textContent = explainFailure(active, testCase, outcome);
      detail.append(explanation);
    }
    row.append(icon, detail);
    list.append(row);
  });
}

function render() {
  const count = saved.completed.filter(Boolean).length;
  $('total-xp').textContent = String(saved.levelDone.reduce((sum, levels) => sum + levels.reduce((points, done, index) => points + (done ? levelXP[index] : 0), 0), 0));
  $('progress-label').textContent = `${count} of 2 complete`;
  $('progress-fill').style.width = `${count * 50}%`;
  $('hero-action').textContent = count === 2 ? 'View your progress' : count === 1 ? 'Continue next challenge' : 'Start first challenge';
  for (let i = 0; i < 2; i++) {
    const card = $(`card-${i === 0 ? 'one' : 'two'}`);
    const icon = $(`icon-${i === 0 ? 'one' : 'two'}`);
    const status = $(`status-${i === 0 ? 'one' : 'two'}`);
    const button = $(`open-${i === 0 ? 'one' : 'two'}`);
    const complete = saved.completed[i];
    const levelsComplete = saved.levelDone[i].filter(Boolean).length;
    const locked = i === 1 && !saved.completed[0];
    card.className = `level-card ${complete ? 'complete' : locked ? 'locked' : 'current'}`;
    icon.textContent = complete ? '✓' : locked ? '⌕' : `0${i + 1}`;
    status.textContent = complete ? 'ALL 3 LEVELS COMPLETED' : locked ? 'LOCKED' : levelsComplete ? `${levelsComplete} OF 3 LEVELS COMPLETED` : 'READY TO PLAY';
    $(`level-${i === 0 ? 'one' : 'two'}-progress`).textContent = `${levelsComplete}/3 complete`;
    $(`level-preview-${i === 0 ? 'one' : 'two'}`).querySelectorAll('button').forEach((levelButton, levelIndex) => {
      levelButton.disabled = locked;
      levelButton.classList.toggle('done', saved.levelDone[i][levelIndex]);
      levelButton.setAttribute('aria-label', `${saved.levelDone[i][levelIndex] ? 'Completed' : 'Open'} level ${levelIndex + 1} of ${challenges[i].title}`);
    });
    button.disabled = locked;
    button.textContent = locked ? 'Finish all 3 levels first' : complete ? 'Review levels' : levelsComplete ? 'Continue levels' : 'Open challenge';
  }
}

function openChallenge(index) {
  if (index === 1 && !saved.completed[0]) return;
  active = index;
  lastPassingCode = null;
  const challenge = challenges[index];
  $('dialog-kicker').textContent = `JAVASCRIPT · CHALLENGE 0${index + 1}`;
  $('dialog-title').textContent = challenge.title;
  $('challenge-description').textContent = challenge.description;
  $('challenge-example').textContent = challenge.example;
  $('concept-copy').textContent = challenge.concept;
  $('concept-steps').replaceChildren(...challenge.explanation.map((item) => { const li = document.createElement('li'); li.textContent = item; return li; }));
  $('hint-text').textContent = challenge.hint;
  $('hint-text').hidden = true;
  $('hint-button').textContent = '✦ Show a hint';
  $('code-editor').value = saved.code[index];
  const nextUnfinished = saved.levelDone[index].findIndex((done) => !done) + 1;
  setLevel(saved.levelDone[index][saved.level[index] - 1] && nextUnfinished ? nextUnfinished : saved.level[index]);
  showStep('build');
  renderTests();
  $('test-list').hidden = false;
  $('toggle-tests').textContent = 'Hide tests';
  $('toggle-tests').setAttribute('aria-expanded', 'true');
  challengeDialog.showModal();
}

function setResult(title, detail, kind) {
  const result = $('results');
  result.className = `results ${kind}`;
  result.replaceChildren();
  const strong = document.createElement('strong');
  strong.textContent = title;
  const p = document.createElement('p');
  p.textContent = detail;
  result.append(strong, p);
}

function testCode(code, challenge, cases) {
  return new Promise((resolve) => {
    const workerScript = `self.onmessage = ({data}) => {
      try {
        const fn = new Function(data.code + '\\nreturn ' + data.functionName)();
        if (typeof fn !== 'function') throw new Error('The required function was not found.');
        const outcomes = [];
        data.cases.forEach((entry) => {
          const args = entry.slice(0, -1);
          const expected = entry[entry.length - 1];
          try {
            const actual = fn(...args);
            outcomes.push({ pass: Object.is(actual, expected), actual });
          } catch (error) {
            outcomes.push({ pass: false, actual: 'Error: ' + String(error.message || error) });
          }
        });
        self.postMessage({ passed: outcomes.filter(item => item.pass).length, total: data.cases.length, outcomes });
      } catch (error) { self.postMessage({ error: String(error.message || error) }); }
    };`;
    const url = URL.createObjectURL(new Blob([workerScript], { type: 'text/javascript' }));
    let worker;
    try { worker = new Worker(url); } catch { URL.revokeObjectURL(url); resolve({ error: 'The browser could not start the test runner.' }); return; }
    let finished = false;
    const finish = (result) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve(result);
    };
    const timer = setTimeout(() => finish({ error: 'The tests took too long. Check your code for an endless loop.' }), 2500);
    worker.onmessage = (event) => finish(event.data);
    worker.onerror = () => finish({ error: 'The test runner stopped. Check your JavaScript syntax.' });
    worker.postMessage({ code, functionName: challenge.functionName, cases });
  });
}

$('hero-action').addEventListener('click', () => {
  if (saved.completed.every(Boolean)) $('challenge-map').scrollIntoView({ behavior: 'smooth' });
  else openChallenge(saved.completed[0] ? 1 : 0);
});
$('open-one').addEventListener('click', () => openChallenge(0));
$('open-two').addEventListener('click', () => openChallenge(1));
document.querySelectorAll('[data-challenge-level]').forEach((button) => button.addEventListener('click', () => {
  const [index, level] = button.dataset.challengeLevel.split(':').map(Number);
  openChallenge(index);
  if (challengeDialog.open) setLevel(level);
}));
$('close-dialog').addEventListener('click', () => challengeDialog.close());
challengeDialog.addEventListener('click', (event) => { if (event.target === challengeDialog) challengeDialog.close(); });
document.querySelectorAll('[data-level]').forEach((button) => button.addEventListener('click', () => setLevel(Number(button.dataset.level))));
document.querySelectorAll('[data-step]').forEach((button) => button.addEventListener('click', () => showStep(button.dataset.step)));
$('start-building').addEventListener('click', () => showStep('build'));
$('go-apply').addEventListener('click', () => showStep('apply'));
$('back-to-build').addEventListener('click', () => showStep('build'));
$('blocks-tab').addEventListener('click', () => setMode('blocks'));
$('code-tab').addEventListener('click', () => setMode('code'));
$('toggle-tests').addEventListener('click', () => {
  const hidden = !$('test-list').hidden;
  $('test-list').hidden = hidden;
  $('toggle-tests').textContent = hidden ? 'Show tests' : 'Hide tests';
  $('toggle-tests').setAttribute('aria-expanded', String(!hidden));
});
$('program-blocks').addEventListener('dragover', (event) => event.preventDefault());
$('program-blocks').addEventListener('drop', (event) => {
  event.preventDefault();
  try {
    const item = JSON.parse(event.dataTransfer.getData('text/plain'));
    if (item.source === 'palette') addBlock(item.id);
    if (item.source === 'program') moveBlock(item.id, saved.blocks[active].length - 1);
  } catch { /* Ignore unrelated drops. */ }
});
$('clear-blocks').addEventListener('click', () => {
  saved.blocks[active] = [];
  persist();
  renderBlocks();
  resetTestResult();
});
$('sample-blocks').addEventListener('click', () => {
  saved.blocks[active] = challenges[active].sampleBlocks.filter((id) => saved.level[active] !== 1 || !['function', 'open', 'close'].includes(id));
  persist();
  renderBlocks();
  resetTestResult();
});
$('hint-button').addEventListener('click', () => {
  const hint = $('hint-text');
  hint.hidden = !hint.hidden;
  $('hint-button').textContent = hint.hidden ? '✦ Show a hint' : '✦ Hide hint';
});
$('sample-button').addEventListener('click', () => {
  $('code-editor').value = challenges[active].solution;
  $('code-editor').dispatchEvent(new Event('input'));
  $('code-editor').focus();
});
$('code-editor').addEventListener('input', () => {
  saved.code[active] = $('code-editor').value;
  persist();
  renderTests();
  lastPassingCode = null;
  $('submit').disabled = true;
  setResult('Code changed', 'Run the tests again to check this version.', '');
  updateFeedback();
});
$('run-tests').addEventListener('click', async () => {
  const index = active;
  const mode = saved.mode[index];
  const code = currentCode();
  const button = $('run-tests');
  button.disabled = true;
  button.textContent = 'Running…';
  setResult('Running tests…', 'Checking your solution in this browser.', '');
  const result = await testCode(code, challenges[index], levelCases());
  button.disabled = false;
  button.textContent = 'Run tests';
  if (index !== active || mode !== saved.mode[index] || !challengeDialog.open || code !== currentCode()) return;
  if (result.error) {
    lastPassingCode = null;
    $('submit').disabled = true;
    setResult('Could not pass the tests', result.error, 'fail');
  } else if (result.passed === result.total) {
    renderTests(result);
    lastPassingCode = { code, mode };
    $('submit').disabled = saved.levelDone[index][saved.level[index] - 1];
    setResult(`${result.total} of ${result.total} tests passed`, saved.levelDone[index][saved.level[index] - 1] ? 'You already completed this level. Choose another level above.' : `Great work! Complete level ${saved.level[index]} to earn ${levelXP[saved.level[index] - 1]} XP.`, 'pass');
  } else {
    renderTests(result);
    lastPassingCode = null;
    $('submit').disabled = true;
    const failedIndex = result.outcomes.findIndex((outcome) => !outcome.pass);
    const expected = levelCases()[failedIndex].at(-1);
    const actual = result.outcomes[failedIndex].actual;
    setResult(`${result.passed} of ${result.total} tests passed`, `Test ${failedIndex + 1}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}. Review the test above and try again.`, 'fail');
  }
});
$('submit').addEventListener('click', () => {
  const finishedLevel = saved.level[active];
  if (saved.levelDone[active][finishedLevel - 1] || lastPassingCode?.code !== currentCode() || lastPassingCode?.mode !== saved.mode[active]) return;
  saved.levelDone[active][finishedLevel - 1] = true;
  saved.completed[active] = saved.levelDone[active].every(Boolean);
  persist();
  const completedIndex = active;
  challengeDialog.close();
  render();
  const nextUnfinishedLevel = saved.levelDone[completedIndex].findIndex((done) => !done) + 1;
  $('success-xp').textContent = `⚡ +${levelXP[finishedLevel - 1]} XP`;
  $('success-kicker').textContent = saved.completed[completedIndex] ? 'CHALLENGE COMPLETE' : `LEVEL ${finishedLevel} COMPLETE`;
  $('success-title').textContent = saved.completed[completedIndex] ? 'Challenge complete!' : `Level ${finishedLevel} complete!`;
  $('success-message').textContent = saved.completed[completedIndex] ? completedIndex === 0 ? 'All three levels are done. The next challenge is unlocked.' : 'You completed the JavaScript starter path.' : `You earned ${levelXP[finishedLevel - 1]} XP. Level ${nextUnfinishedLevel} is ready in this same challenge.`;
  $('success-action').textContent = saved.completed[completedIndex] ? completedIndex === 0 ? 'Open next challenge' : 'View your path' : `Continue to level ${nextUnfinishedLevel}`;
  successDialog.dataset.nextChallenge = saved.completed[completedIndex] ? (completedIndex === 0 ? '1' : '') : String(completedIndex);
  successDialog.dataset.previousChallenge = String(completedIndex);
  successDialog.dataset.nextLevel = saved.completed[completedIndex] ? '1' : String(nextUnfinishedLevel);
  successDialog.showModal();
});
$('success-action').addEventListener('click', () => {
  const next = successDialog.dataset.nextChallenge;
  const nextLevel = Number(successDialog.dataset.nextLevel);
  successDialog.close();
  if (next === '') $('challenge-map').scrollIntoView({ behavior: 'smooth' });
  else {
    openChallenge(Number(next));
    if (nextLevel !== saved.level[active]) setLevel(nextLevel);
    if (Number(next) === Number(successDialog.dataset.previousChallenge)) showStep('build');
  }
});
render();
