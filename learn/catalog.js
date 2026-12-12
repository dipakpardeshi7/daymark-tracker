(function () {
  const data = window.daymarkCurriculum;
  if (!data) return;
  const base = `${data.source}/blob/main/`;
  const chapters = data.chapters;
  const tasks = chapters.flatMap((chapter) => chapter.files.map((file, index) => ({ ...file, chapter, index, concept: chapter.concepts.find((item) => item.id === file.conceptId) })));
  const sourceLink = (path) => base + path.split('/').map(encodeURIComponent).join('/');
  const $ = (id) => document.getElementById(id);

  if ($('curriculum-chapters')) {
    $('curriculum-count').textContent = `${chapters.length} chapters · ${chapters.reduce((sum, chapter) => sum + chapter.concepts.length, 0)} concepts`;
    const sidebarSelect = $('sidebar-chapter-select');
    if (sidebarSelect) {
      for (const chapter of chapters) {
        const option = document.createElement('option');
        option.value = String(chapter.number);
        option.textContent = `${String(chapter.number).padStart(2, '0')} · ${chapter.title}`;
        sidebarSelect.append(option);
      }
    }
    const revealConcept = (chapterNumber, conceptId) => {
      $('concept-search').value = '';
      render();
      const target = $(`concept-${chapterNumber}-${conceptId}`) || $(`chapter-${chapterNumber}`);
      const group = $(`chapter-${chapterNumber}`);
      if (group) group.open = true;
      target?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    };
    const renderSidebar = () => {
      if (!sidebarSelect) return;
      const chapter = chapters.find((item) => item.number === Number(sidebarSelect.value)) || chapters[0];
      const host = $('sidebar-concepts');
      host.replaceChildren();
      chapter.concepts.forEach((concept) => {
        const item = document.createElement('div');
        item.className = 'sidebar-concept';
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = `${String(concept.id).padStart(2, '0')} · ${concept.title}`;
        button.addEventListener('click', () => {
          if (chapter.number <= 5) location.hash = `#/learning-path/javascript/lesson/${chapter.number}/${concept.id}`;
          else { location.hash = `#/learning-path/javascript/catalog/${chapter.number}`; setTimeout(() => revealConcept(chapter.number, concept.id), 0); }
        });
        item.append(button);
        const file = concept.files[0];
        if (file) {
          const example = document.createElement('a');
          example.href = sourceLink(file);
          example.target = '_blank';
          example.rel = 'noopener noreferrer';
          example.textContent = `Example: ${file.split('/').pop()}${concept.files.length > 1 ? ` +${concept.files.length - 1} more` : ''}`;
          item.append(example);
        }
        host.append(item);
      });
    };
    const render = () => {
      const query = $('concept-search').value.trim().toLocaleLowerCase();
      const host = $('curriculum-chapters');
      host.replaceChildren();
      for (const chapter of chapters) {
        const matched = chapter.concepts.filter((concept) => !query || `${chapter.title} ${concept.title} ${concept.summary}`.toLocaleLowerCase().includes(query));
        if (!matched.length) continue;
        const section = document.createElement('details');
        section.className = 'chapter-group';
        section.id = `chapter-${chapter.number}`;
        section.open = !!query || chapter.number === 1;
        const heading = document.createElement('summary');
        heading.innerHTML = `<span class="chapter-number">${String(chapter.number).padStart(2, '0')}</span><strong></strong><small>${matched.length} ${matched.length === 1 ? 'concept' : 'concepts'} · ${chapter.fileCount} ${chapter.fileCount === 1 ? 'practice file' : 'practice files'}</small><span class="chapter-chevron">⌄</span>`;
        heading.querySelector('strong').textContent = chapter.title;
        section.append(heading);
        const list = document.createElement('div');
        list.className = 'concept-list';
        for (const concept of matched) {
          const card = document.createElement('article');
          card.className = 'concept-card';
          card.id = `concept-${chapter.number}-${concept.id}`;
          const title = document.createElement('h3');
          title.textContent = `${String(concept.id).padStart(2, '0')} · ${concept.title}`;
          const summary = document.createElement('p');
          summary.textContent = concept.summary;
          const why = document.createElement('p');
          why.className = 'concept-why';
          why.textContent = `Why it matters: ${concept.why}`;
          card.append(title, summary, why);
          if (chapter.number <= 5) {
            const launch = document.createElement('a');
            launch.className = 'open-concept-lesson';
            launch.href = `#/learning-path/javascript/lesson/${chapter.number}/${concept.id}`;
            launch.textContent = 'Learn and practice side by side';
            card.append(launch);
          }
          if (concept.files.length) {
            const examples = document.createElement('details');
            examples.className = 'example-files';
            const examplesHeading = document.createElement('summary');
            examplesHeading.textContent = `Code examples (${concept.files.length})`;
            examples.append(examplesHeading);
            for (const file of concept.files) {
              const link = document.createElement('a');
              link.href = sourceLink(file);
              link.target = '_blank';
              link.rel = 'noopener noreferrer';
              link.textContent = file.split('/').pop();
              examples.append(link);
            }
            card.append(examples);
            const first = tasks.find((task) => task.path === concept.files[0]);
            const practice = document.createElement('a');
            practice.href = `challenges/index.html#/repo/${chapter.number}/${first.index}`;
            practice.textContent = `Practice ${concept.files.length} ${concept.files.length === 1 ? 'file' : 'files'} in order`;
            card.append(practice);
          }
          list.append(card);
        }
        section.append(list); host.append(section);
      }
      if (!host.children.length) host.textContent = 'No JavaScript concepts match that search.';
    };
    $('concept-search').addEventListener('input', render);
    if (sidebarSelect) {
      sidebarSelect.addEventListener('change', () => {
        renderSidebar();
        const chapter = chapters.find((item) => item.number === Number(sidebarSelect.value));
        if (chapter.number <= 5) location.hash = `#/learning-path/javascript/lesson/${chapter.number}/${chapter.concepts[0].id}`;
        else location.hash = `#/learning-path/javascript/catalog/${chapter.number}`;
      });
      $('view-curriculum').addEventListener('click', () => { location.hash = '#/learning-path/javascript/catalog'; setTimeout(() => $('repo-curriculum').scrollIntoView?.({ behavior: 'smooth', block: 'start' }), 0); });
      window.addEventListener('hashchange', () => {
        const lesson = location.hash.match(/^#\/learning-path\/javascript\/lesson\/(\d+)\//);
        if (lesson && sidebarSelect.value !== lesson[1]) { sidebarSelect.value = lesson[1]; renderSidebar(); }
        const catalog = location.hash.match(/^#\/learning-path\/javascript\/catalog\/(\d+)$/);
        if (catalog) {
          const chapter = chapters.find((item) => item.number === Number(catalog[1]));
          if (chapter) { sidebarSelect.value = String(chapter.number); renderSidebar(); setTimeout(() => revealConcept(chapter.number, chapter.concepts[0].id), 0); }
        }
      });
      renderSidebar();
    }
    render();
    const initialCatalog = location.hash.match(/^#\/learning-path\/javascript\/catalog\/(\d+)$/);
    if (initialCatalog) {
      const chapter = chapters.find((item) => item.number === Number(initialCatalog[1]));
      if (chapter) { if (sidebarSelect) { sidebarSelect.value = String(chapter.number); renderSidebar(); } setTimeout(() => revealConcept(chapter.number, chapter.concepts[0].id), 0); }
    }
  }

  if ($('practice-detail')) {
    const storageKey = 'daymark-repo-practice-v1';
    let saved = { done: {}, drafts: {} };
    try { const value = JSON.parse(localStorage.getItem(storageKey) || 'null'); if (value && typeof value === 'object') saved = { done: value.done || {}, drafts: value.drafts || {} }; } catch { /* Keep the queue usable in memory. */ }
    const save = () => { try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch { /* Local storage is optional. */ } };
    let position = 0;
    const chapterSelect = $('practice-chapter');
    for (const chapter of chapters) {
      const option = document.createElement('option');
      option.value = String(chapter.number);
      option.textContent = `${String(chapter.number).padStart(2, '0')} · ${chapter.title}`;
      chapterSelect.append(option);
    }
    $('repo-practice-count').textContent = `${tasks.length} source-based exercises`;
    const findPosition = (chapter, index) => tasks.findIndex((task) => task.chapter.number === chapter && task.index === index);
    const fromHash = () => { const match = location.hash.match(/^#\/repo\/(\d+)\/(\d+)$/); if (match) { const found = findPosition(Number(match[1]), Number(match[2])); if (found >= 0) position = found; } render(); };
    const navigate = (next) => { position = Math.max(0, Math.min(tasks.length - 1, next)); const task = tasks[position]; location.hash = `#/repo/${task.chapter.number}/${task.index}`; render(); };
    const render = () => {
      const task = tasks[position];
      chapterSelect.value = String(task.chapter.number);
      $('practice-position').textContent = `${position + 1} of ${tasks.length}`;
      $('practice-concept').textContent = `${String(task.chapter.number).padStart(2, '0')} · ${task.chapter.title} / ${task.path.split('/').pop()}`;
      $('practice-title').textContent = task.concept.title;
      $('practice-summary').textContent = task.concept.summary;
      const lessonLink = $('practice-lesson-link');
      lessonLink.hidden = task.chapter.number > 5;
      if (!lessonLink.hidden) lessonLink.href = `../index.html#/learning-path/javascript/lesson/${task.chapter.number}/${task.concept.id}`;
      $('practice-instruction').textContent = `After reading the concept, write your own small JavaScript example about ${task.concept.title.toLowerCase()}. Compare your approach with ${task.path.split('/').pop()}, then explain what you changed.`;
      $('practice-source').href = sourceLink(task.path);
      $('practice-code').value = saved.drafts[task.path] || '';
      $('practice-output').textContent = '';
      $('practice-status').textContent = saved.done[task.path] ? '✓ Practiced' : 'Ready to practice';
      $('practice-complete').textContent = saved.done[task.path] ? 'Undo practiced' : 'Mark practiced';
      $('practice-prev').disabled = position === 0;
      $('practice-next').disabled = position === tasks.length - 1;
    };
    $('practice-chapter').addEventListener('change', () => navigate(tasks.findIndex((task) => task.chapter.number === Number(chapterSelect.value))));
    $('practice-prev').addEventListener('click', () => navigate(position - 1));
    $('practice-next').addEventListener('click', () => navigate(position + 1));
    $('practice-code').addEventListener('input', () => { saved.drafts[tasks[position].path] = $('practice-code').value; save(); });
    $('practice-complete').addEventListener('click', () => {
      const task = tasks[position];
      if (!saved.done[task.path] && !$('practice-code').value.trim()) { $('practice-output').textContent = 'Write a practice draft before marking this exercise practiced.'; return; }
      saved.done[task.path] = !saved.done[task.path]; save(); render();
    });
    $('practice-run').addEventListener('click', () => {
      const code = $('practice-code').value;
      if (!code.trim()) { $('practice-output').textContent = 'Write some JavaScript first.'; return; }
      const script = `self.onmessage=({data})=>{try{const lines=[];new Function('console',data)({log:(...args)=>lines.push(args.map(String).join(' '))});self.postMessage({output:lines.join('\\n')})}catch(error){self.postMessage({error:String(error.message||error)})}}`;
      const url = URL.createObjectURL(new Blob([script], { type: 'text/javascript' }));
      const worker = new Worker(url);
      const output = $('practice-output');
      output.textContent = 'Running…';
      const stop = (message) => { clearTimeout(timer); worker.terminate(); URL.revokeObjectURL(url); output.textContent = message; };
      const timer = setTimeout(() => stop('This program took too long. Check for an endless loop.'), 2000);
      worker.onmessage = (event) => stop(event.data.error ? `JavaScript error: ${event.data.error}` : event.data.output || 'Program ran without console output.');
      worker.onerror = () => stop('The browser runner could not run this file. Node-specific examples should be run locally.');
      worker.postMessage(code);
    });
    window.addEventListener('hashchange', fromHash);
    fromHash();
  }
})();
