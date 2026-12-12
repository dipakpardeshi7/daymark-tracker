(function () {
  const curriculum = window.daymarkCurriculum;
  const specs = window.daymarkChapterLabs;
  const host = document.getElementById('chapter-lab-view');
  if (!curriculum || !specs || !host) return;
  const lessons = curriculum.chapters.slice(0, 5).flatMap((chapter) => chapter.concepts.map((concept) => ({ chapter, concept, spec: specs[concept.id] })));
  const key = 'daymark-first-five-chapter-labs-v1';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch { /* Continue without persisted practice. */ }
  const persist = () => { try { localStorage.setItem(key, JSON.stringify(saved)); } catch { /* Continue in memory. */ } };
  let active = null;
  let runNumber = 0;
  const $ = (id) => document.getElementById(id);
  const sourceLink = (path) => `${curriculum.source}/blob/main/${path.split('/').map(encodeURIComponent).join('/')}`;
  const record = () => {
    const id = active.concept.id;
    if (!saved[id]) saved[id] = { level: 0, done: [false, false, false], programs: [[], [], []], codes: ['', '', ''], modes: ['blocks', 'blocks', 'blocks'] };
    return saved[id];
  };
  const blocks = () => active.spec.lines.map((code, index) => ({ id: `line${index}`, code, kind: code.startsWith('console.log') ? 'output' : code.startsWith('//') ? 'control' : 'value' }));
  const choices = () => record().level === 2 ? [...blocks(), { id: 'decoy', code: active.spec.decoy, kind: 'choice' }] : blocks();
  const currentCode = () => record().modes[record().level] === 'code' ? record().codes[record().level] : record().programs[record().level].map((id) => choices().find((block) => block.id === id)?.code || '').join('\n');
  const setFeedback = (title, detail, kind = '') => {
    const box = $('chapter-feedback');
    box.className = `feedback ${kind}`;
    box.replaceChildren();
    const strong = document.createElement('strong'); strong.textContent = title;
    const p = document.createElement('p'); p.textContent = detail;
    box.append(strong, p);
  };
  const lineExplanation = (line, index) => {
    if (line.trim().startsWith('//')) return 'This comment explains the purpose of the next step. JavaScript does not execute it.';
    if (line.includes('console.log')) return `This prints the result. For this example, the expected output is ${active.spec.expected}.`;
    if (/^(const|let)\b/.test(line)) return `This line creates a named value used by the program. ${active.concept.summary}`;
    return `This step applies the ${active.concept.title.toLowerCase()} idea before the result is printed.`;
  };
  const renderBuilder = () => {
    const item = record(), level = item.level, program = item.programs[level], palette = $('chapter-palette'), target = $('chapter-program');
    palette.replaceChildren(); target.replaceChildren();
    for (const block of choices()) {
      const button = document.createElement('button');
      button.type = 'button'; button.className = `code-block ${block.kind}`;
      button.textContent = block.code; button.disabled = program.includes(block.id);
      button.draggable = !button.disabled;
      button.addEventListener('click', () => { program.push(block.id); persist(); renderBuilder(); setFeedback('Ready to run', 'Run your program when the blocks are in order.'); });
      button.addEventListener('dragstart', (event) => event.dataTransfer.setData('text/plain', block.id));
      palette.append(button);
    }
    if (!program.length) { const p = document.createElement('p'); p.className = 'program-empty'; p.textContent = 'Tap or drag blocks into your program.'; target.append(p); }
    program.forEach((id, index) => {
      const block = choices().find((item) => item.id === id);
      if (!block) return;
      const row = document.createElement('div'); row.className = `program-row ${block.kind}`; row.draggable = true;
      const code = document.createElement('code'); code.textContent = block.code;
      const actions = document.createElement('span'); actions.className = 'row-actions';
      [['↑', index - 1], ['↓', index + 1], ['×', null]].forEach(([label, next]) => {
        const button = document.createElement('button'); button.type = 'button'; button.textContent = label;
        button.setAttribute('aria-label', `${label === '×' ? 'Remove' : label === '↑' ? 'Move up' : 'Move down'} ${block.code}`);
        button.disabled = next !== null && (next < 0 || next >= program.length);
        button.addEventListener('click', () => { if (next === null) program.splice(index, 1); else { program.splice(index, 1); program.splice(next, 0, id); } persist(); renderBuilder(); setFeedback('Ready to run', 'Run your program when the blocks are in order.'); });
        actions.append(button);
      });
      row.append(code, actions);
      row.addEventListener('dragstart', (event) => event.dataTransfer.setData('text/plain', id));
      row.addEventListener('dragover', (event) => event.preventDefault());
      row.addEventListener('drop', (event) => { event.preventDefault(); event.stopPropagation(); const moved = event.dataTransfer.getData('text/plain'); const old = program.indexOf(moved); if (old >= 0) program.splice(old, 1); program.splice(index, 0, moved); persist(); renderBuilder(); });
      target.append(row);
    });
    target.ondragover = (event) => event.preventDefault();
    target.ondrop = (event) => { event.preventDefault(); const id = event.dataTransfer.getData('text/plain'); if (!choices().some((block) => block.id === id)) return; const old = program.indexOf(id); if (old >= 0) program.splice(old, 1); program.push(id); persist(); renderBuilder(); };
    $('chapter-preview').textContent = program.map((id) => choices().find((block) => block.id === id)?.code || '').join('\n') || '// Add blocks to see your program';
  };
  const renderLevel = () => {
    const item = record(), level = item.level;
    $('chapter-level-progress').textContent = `${item.done.filter(Boolean).length} of 3 levels complete`;
    document.querySelectorAll('#chapter-levels button').forEach((button) => {
      const index = Number(button.getAttribute('data-level'));
      button.setAttribute('aria-pressed', String(index === level));
      button.querySelector('em').textContent = item.done[index] ? '✓ Completed' : index === level ? 'Current level' : 'Ready';
      button.classList.toggle('completed', item.done[index]);
    });
    $('chapter-level-description').textContent = [
      'Guided: The first step is prepared when there are multiple blocks. Build the rest.',
      'Build it: Place all the code blocks yourself, in the right order.',
      'Solve it: Start from scratch and choose carefully among extra blocks.'
    ][level];
    const codeMode = item.modes[level] === 'code';
    $('chapter-blocks-workspace').hidden = codeMode;
    $('chapter-code-workspace').hidden = !codeMode;
    $('chapter-blocks-mode').setAttribute('aria-pressed', String(!codeMode));
    $('chapter-code-mode').setAttribute('aria-pressed', String(codeMode));
    $('chapter-editor').value = item.codes[level] || `// ${active.spec.task}\n`;
    $('chapter-badge').textContent = item.done[level] ? `LEVEL ${level + 1} COMPLETE` : 'IN PROGRESS';
    $('chapter-badge').classList.toggle('complete', item.done[level]);
    $('chapter-next').hidden = !item.done[level];
    renderBuilder();
    setFeedback('Ready when you are', codeMode ? 'Write code, then run it to check your result.' : 'Arrange the blocks and run your program.');
  };
  const runCode = (code) => new Promise((resolve) => {
    const workerScript = `self.onmessage=({data})=>{try{const output=[];new Function('console',data)({log:(...args)=>output.push(args.map(String).join(' '))});self.postMessage({output:output.join('\\n')})}catch(error){self.postMessage({error:String(error.message||error)})}}`;
    const url = URL.createObjectURL(new Blob([workerScript], { type: 'text/javascript' }));
    let worker;
    try { worker = new Worker(url); } catch { URL.revokeObjectURL(url); resolve({ error: 'The browser could not start the code runner.' }); return; }
    let finished = false;
    const finish = (result) => { if (finished) return; finished = true; clearTimeout(timer); worker.terminate(); URL.revokeObjectURL(url); resolve(result); };
    const timer = setTimeout(() => finish({ error: 'The program took too long to run.' }), 2000);
    worker.onmessage = (event) => finish(event.data);
    worker.onerror = () => finish({ error: 'The code runner stopped. Check your code.' });
    worker.postMessage(code);
  });
  const renderLesson = () => {
    const { chapter, concept, spec } = active;
    const position = lessons.findIndex((item) => item.concept.id === concept.id);
    host.innerHTML = `<a class="back-link" href="#/learning-path/javascript">← All JavaScript chapters</a><div class="section-heading chapter-lesson-heading"><div><span class="eyebrow" id="chapter-kicker"></span><h2 id="chapter-lesson-title"></h2><p id="chapter-lesson-subtitle"></p></div><span class="lesson-position" id="chapter-position"></span></div><div class="lesson-grid"><article class="lesson-card"><span class="card-kicker">01 · LEARN THE IDEA</span><h3 id="chapter-concept-title"></h3><p class="concept-text" id="chapter-concept-copy"></p><div class="analogy"><span>✦ WHY THIS MATTERS</span><p id="chapter-why"></p></div><div class="example-heading"><strong>See a working example</strong><span>Tap a line to understand it</span></div><div class="example-code" id="chapter-example"></div><p class="line-explanation" id="chapter-line-explanation" aria-live="polite"></p><div class="takeaway"><span>KEY IDEA</span><p id="chapter-takeaway"></p></div><div class="chapter-source"><strong>Examples in the source repository</strong><div id="chapter-source-links"></div></div></article><section class="practice-card"><div class="practice-heading"><div><span class="card-kicker">02 · TRY IT YOURSELF</span><h3>Build a tiny program</h3></div><span class="practice-badge" id="chapter-badge">IN PROGRESS</span></div><p class="practice-prompt" id="chapter-prompt"></p><div class="practice-goal"><span>EXPECTED OUTPUT</span><code id="chapter-expected"></code></div><div class="lesson-levels"><div class="level-heading"><strong>Choose practice difficulty</strong><span id="chapter-level-progress"></span></div><div class="level-buttons" id="chapter-levels" role="group" aria-label="Practice difficulty"><button type="button" data-level="0" aria-pressed="true"><small>LEVEL 01</small><strong>Guided</strong><span>Get a head start</span><em>Ready</em></button><button type="button" data-level="1" aria-pressed="false"><small>LEVEL 02</small><strong>Build it</strong><span>Place each block</span><em>Ready</em></button><button type="button" data-level="2" aria-pressed="false"><small>LEVEL 03</small><strong>Solve it</strong><span>Extra choices</span><em>Ready</em></button></div><p class="level-description" id="chapter-level-description"></p></div><div class="practice-modes" role="group" aria-label="Practice mode"><button type="button" id="chapter-blocks-mode" aria-pressed="true">▦ Build with blocks</button><button type="button" id="chapter-code-mode" aria-pressed="false">&lt;/&gt; Write code yourself</button></div><div id="chapter-blocks-workspace"><div class="builder-grid"><div class="block-shelf"><div class="box-heading"><strong>CODE BLOCKS</strong><small>Tap to add</small></div><div id="chapter-palette" class="block-list"></div></div><div class="program-box"><div class="box-heading"><strong>YOUR PROGRAM</strong><button type="button" id="chapter-clear">Clear</button></div><div id="chapter-program" class="block-list program-list"></div></div></div><div class="preview"><span>JAVASCRIPT YOU BUILT</span><pre id="chapter-preview"></pre></div></div><div id="chapter-code-workspace" hidden><label class="editor-label" for="chapter-editor">Write the JavaScript yourself</label><p class="editor-help">Your draft is saved in this browser for this concept and level.</p><div class="editor-top"><span>practice.js</span><span>JavaScript</span></div><textarea id="chapter-editor" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"></textarea></div><div class="feedback" id="chapter-feedback" role="status" aria-live="polite"></div><div class="practice-actions"><button type="button" class="text-button" id="chapter-hint">Show a hint</button><button type="button" class="primary-button" id="chapter-run">Run my program</button></div><div class="lesson-complete" id="chapter-next" hidden><div><strong>✓ Level complete</strong><p>Continue when you are ready.</p></div><button type="button" id="chapter-continue">Next concept</button></div></section></div><nav class="chapter-lesson-navigation"><button type="button" id="chapter-prev">Previous concept</button><span id="chapter-nav-position"></span><button type="button" id="chapter-following">Next concept</button></nav>`;
    $('chapter-kicker').textContent = `CHAPTER ${String(chapter.number).padStart(2, '0')} · ${chapter.title.toUpperCase()}`;
    $('chapter-lesson-title').textContent = concept.title;
    $('chapter-lesson-subtitle').textContent = spec.task;
    $('chapter-position').textContent = `Concept ${position + 1} of ${lessons.length}`;
    $('chapter-concept-title').textContent = concept.title;
    $('chapter-concept-copy').textContent = concept.summary;
    $('chapter-why').textContent = concept.why;
    $('chapter-takeaway').textContent = concept.summary;
    $('chapter-prompt').textContent = spec.task;
    $('chapter-expected').textContent = spec.expected;
    $('chapter-nav-position').textContent = `${position + 1} / ${lessons.length}`;
    $('chapter-prev').disabled = position === 0;
    $('chapter-following').disabled = position === lessons.length - 1;
    $('chapter-example').replaceChildren();
    spec.lines.forEach((line, index) => {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'example-line';
      const number = document.createElement('span'); number.textContent = String(index + 1).padStart(2, '0');
      const code = document.createElement('code'); code.textContent = line;
      button.append(number, code);
      button.addEventListener('click', () => { document.querySelectorAll('#chapter-example .example-line').forEach((item) => item.classList.remove('active')); button.classList.add('active'); $('chapter-line-explanation').textContent = lineExplanation(line, index); });
      $('chapter-example').append(button);
    });
    $('chapter-example').firstElementChild?.click();
    const sourceHost = $('chapter-source-links');
    for (const file of concept.files) {
      const link = document.createElement('a'); link.href = sourceLink(file); link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = file.split('/').pop(); sourceHost.append(link);
    }
    const navigate = (offset) => { const next = lessons[position + offset]; if (next) location.hash = `#/learning-path/javascript/lesson/${next.chapter.number}/${next.concept.id}`; };
    $('chapter-prev').addEventListener('click', () => navigate(-1));
    $('chapter-following').addEventListener('click', () => navigate(1));
    $('chapter-continue').addEventListener('click', () => navigate(1));
    $('chapter-levels').querySelectorAll('button').forEach((button) => button.addEventListener('click', () => { record().level = Number(button.getAttribute('data-level')); const item = record(); if (item.level === 0 && spec.lines.length > 1 && !item.programs[0].length) item.programs[0] = ['line0']; persist(); renderLevel(); }));
    $('chapter-blocks-mode').addEventListener('click', () => { const item = record(); item.modes[item.level] = 'blocks'; persist(); renderLevel(); });
    $('chapter-code-mode').addEventListener('click', () => { const item = record(); item.modes[item.level] = 'code'; persist(); renderLevel(); });
    $('chapter-editor').addEventListener('input', () => { const item = record(); item.codes[item.level] = $('chapter-editor').value; persist(); });
    $('chapter-clear').addEventListener('click', () => { const item = record(); item.programs[item.level] = []; persist(); renderBuilder(); setFeedback('Program cleared', 'Add blocks when you are ready.'); });
    $('chapter-hint').addEventListener('click', () => setFeedback('Hint', `Read the working example line by line. ${spec.task}`, 'hint'));
    $('chapter-run').addEventListener('click', async () => {
      const item = record(), level = item.level, mode = item.modes[level], code = currentCode(), run = ++runNumber;
      if (!code.trim()) { setFeedback('Start your program', 'Add blocks or write JavaScript before running.', 'error'); return; }
      if (mode === 'blocks' && item.programs[level].join('|') !== blocks().map((block) => block.id).join('|')) { setFeedback('Check your blocks', 'Use the necessary blocks in the order shown by the working example. Remove any extra choice.', 'error'); return; }
      $('chapter-run').disabled = true; setFeedback('Running…', 'Checking your JavaScript output.');
      const result = await runCode(code);
      if (run !== runNumber || !active || active.concept.id !== concept.id || record().level !== level) return;
      $('chapter-run').disabled = false;
      if (result.error) { setFeedback('JavaScript needs a fix', `${result.error}. Compare your code with the example on the left.`, 'error'); return; }
      if (result.output !== spec.expected) { setFeedback('Not quite yet', `Expected ${spec.expected}; your program printed ${result.output || '(nothing)'}. Check the operation and order of your lines.`, 'error'); return; }
      if (mode === 'code' && spec.required.some((part) => !code.includes(part))) { setFeedback('Practice this concept', `Your output matches, but include ${spec.required.join(' and ')} in your solution to practice this lesson.`, 'hint'); return; }
      item.done[level] = true; persist(); renderLevel(); setFeedback('You made it work!', `Your program printed ${spec.expected}. You can try the next level or concept.`, 'success');
    });
    const item = record();
    if (item.level === 0 && spec.lines.length > 1 && !item.programs[0].length) { item.programs[0] = ['line0']; persist(); }
    renderLevel();
  };
  const route = () => {
    const match = location.hash.match(/^#\/learning-path\/javascript\/lesson\/(\d+)\/(\d+)$/);
    const next = match && lessons.find((item) => item.chapter.number === Number(match[1]) && item.concept.id === Number(match[2]));
    const catalog = /^#\/learning-path\/javascript\/catalog(?:\/\d+)?$/.test(location.hash);
    $('javascript-standard-view').hidden = !catalog;
    $('journey-overview').hidden = !!next || catalog;
    host.hidden = !next;
    if (!next) { active = null; return; }
    active = next; runNumber++; renderLesson();
  };
  window.addEventListener('hashchange', route);
  route();
})();
