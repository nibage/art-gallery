(() => {
  const dialog = document.querySelector('.lightbox');
  const links = [...document.querySelectorAll('[data-lightbox]')];
  if (!dialog || typeof dialog.showModal !== 'function' || !links.length) return;
  const image = dialog.querySelector('img');
  const title = dialog.querySelector('.lightbox-title');
  const caption = dialog.querySelector('.lightbox-caption');
  let active = 0;
  let opener;
  function show(index) {
    active = (index + links.length) % links.length;
    const link = links[active];
    const figure = link.closest('figure');
    image.src = link.href;
    image.alt = link.querySelector('img').alt;
    title.textContent = figure.querySelector('h2').textContent;
    caption.textContent = figure.querySelector('.description')?.textContent || '';
    dialog.querySelector('[data-previous]').hidden = links.length < 2;
    dialog.querySelector('[data-next]').hidden = links.length < 2;
  }
  links.forEach((link, index) => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    opener = link;
    show(index);
    dialog.showModal();
    dialog.querySelector('[data-close]').focus();
  }));
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-previous]').addEventListener('click', () => show(active - 1));
  dialog.querySelector('[data-next]').addEventListener('click', () => show(active + 1));
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); show(active - 1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); show(active + 1); }
  });
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { image.removeAttribute('src'); opener?.focus(); });
})();
