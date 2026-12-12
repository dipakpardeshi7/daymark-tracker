(function () {
  const chapters = window.daymarkCurriculum?.chapters || [];
  const active = chapters.slice(0, 5);
  const later = chapters.slice(5);
  const icons = ['◇', '{ }', '✦', '÷', '↻'];
  const $ = (id) => document.getElementById(id);
  const lessonUrl = (chapter, concept) => `#/learning-path/javascript/lesson/${chapter.number}/${concept.id}`;
  const cardHost = $('chapter-grid');
  const detailHost = $('concept-list');
  let selected = 0;
  let showAll = false;

  if (!active.length) return;
  $('hero-start').href = lessonUrl(active[0], active[0].concepts[0]);
  $('explore-map').addEventListener('click', () => $('chapter-map').scrollIntoView({ behavior: 'smooth' }));

  const drawDetail = () => {
    const chapter = active[selected];
    $('detail-title').textContent = chapter.title;
    $('detail-count').textContent = `${chapter.concepts.length} concepts · ${chapter.fileCount} repository examples`;
    $('detail-icon').textContent = icons[selected];
    $('detail-start').href = lessonUrl(chapter, chapter.concepts[0]);
    detailHost.replaceChildren();
    chapter.concepts.forEach((concept, index) => {
      const link = document.createElement('a');
      link.className = 'concept-item';
      link.href = lessonUrl(chapter, concept);
      link.setAttribute('aria-label', `Open ${concept.title} lesson`);
      const number = document.createElement('span'); number.className = 'concept-index'; number.textContent = String(index + 1).padStart(2, '0');
      const title = document.createElement('strong'); title.textContent = concept.title;
      const arrow = document.createElement('span'); arrow.className = 'item-arrow'; arrow.setAttribute('aria-hidden', 'true'); arrow.textContent = '›';
      link.append(number, title, arrow);
      detailHost.append(link);
    });
    document.querySelectorAll('.chapter-card').forEach((card, index) => card.setAttribute('aria-pressed', String(index === selected)));
    document.querySelector('.map-counter').innerHTML = `${String(selected + 1).padStart(2, '0')} <span>/ 05</span>`;
  };

  active.forEach((chapter, index) => {
    const card = document.createElement('button'); card.type = 'button'; card.className = 'chapter-card';
    card.setAttribute('aria-label', `Select chapter ${chapter.number}: ${chapter.title}`);
    const top = document.createElement('div'); top.className = 'card-top';
    const number = document.createElement('span'); number.className = 'card-number'; number.textContent = `CHAPTER ${String(chapter.number).padStart(2, '0')}`;
    const icon = document.createElement('span'); icon.className = 'card-icon'; icon.textContent = icons[index]; icon.setAttribute('aria-hidden', 'true');
    const name = document.createElement('strong'); name.textContent = chapter.title;
    const meta = document.createElement('small'); meta.textContent = `${chapter.concepts.length} concepts · Interactive lessons`;
    top.append(number, icon); card.append(top, name, meta);
    card.addEventListener('click', () => { selected = index; drawDetail(); $('chapter-detail').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
    cardHost.append(card);
  });
  drawDetail();

  const laterHost = $('later-grid');
  later.forEach((chapter, index) => {
    const item = document.createElement('a'); item.className = 'later-tile is-preview'; item.hidden = index >= 8;
    item.href = `#/learning-path/javascript/catalog/${chapter.number}`;
    item.setAttribute('aria-label', `Browse ${chapter.title} source concepts`);
    const number = document.createElement('span'); number.textContent = String(chapter.number).padStart(2, '0');
    const title = document.createElement('strong'); title.textContent = chapter.title;
    item.append(number, title); laterHost.append(item);
  });
  $('toggle-later').addEventListener('click', () => {
    showAll = !showAll;
    [...laterHost.children].forEach((item, index) => { item.hidden = !showAll && index >= 8; });
    $('toggle-later').textContent = showAll ? 'Show fewer chapters' : 'Show all chapters';
    $('toggle-later').setAttribute('aria-expanded', String(showAll));
  });
})();
