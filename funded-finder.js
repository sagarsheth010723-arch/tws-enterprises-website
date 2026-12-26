'use strict';

// Only public headings or navigation labels are indexed, never customer records.
(() => {
  const trigger = document.querySelector('.finder-trigger');
  const reading = document.body.classList.contains('rulebook');
  const title = reading ? 'Search rules and terms' : 'Find a page';
  const dialog = document.createElement('dialog');
  dialog.className = 'finder';
  dialog.setAttribute('aria-label', title);
  dialog.innerHTML = `
    <div class="finder-top">
      <input type="search" autocomplete="off" spellcheck="false" autofocus>
      <button type="button" aria-label="Close search">×</button>
    </div>
    <div class="finder-results"></div>
    <div class="finder-count" role="status"></div>`;
  document.body.append(dialog);
  const input = dialog.querySelector('input');
  input.placeholder = reading ? 'Search by topic or keyword' : 'Search dashboard pages';
  input.setAttribute('aria-label', title);
  const results = dialog.querySelector('.finder-results');
  const count = dialog.querySelector('.finder-count');
  const normalise = text => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  function getEntries() {
    if (!reading) {
      return Array.from(document.querySelectorAll('#navigation a[href^="#"]:not([hidden])'), link => ({
        title:link.textContent.trim(), href:link.hash, body:link.dataset.keywords || ''
      }));
    }
    return Array.from(document.querySelectorAll('article h3[id]'), heading => {
      const content = [];
      let next = heading.nextElementSibling;
      while (next && !next.matches('h2,h3')) {
        content.push(next.textContent);
        next = next.nextElementSibling;
      }
      return {
        title:heading.textContent,
        href:'#' + heading.id,
        body:heading.closest('section').querySelector('h2').textContent + ' ' + content.join(' ')
      };
    });
  }

  let entries = [];
  function display() {
    const words = normalise(input.value).split(' ');
    results.replaceChildren();
    for (const item of entries) {
      const content = normalise(item.title + ' ' + item.body);
      if (!words.every(word => content.includes(word))) continue;
      const link = document.createElement('a');
      link.href = item.href;
      link.textContent = item.title;
      link.onclick = () => dialog.close();
      results.append(link);
    }
    results.scrollTop = 0;
    const n = results.childElementCount;
    count.textContent = n ? n + (n === 1 ? ' result' : ' results') : 'No matches. Try another keyword.';
  }
  function open() {
    if (!trigger.getClientRects().length || document.querySelector('dialog[open]')) return;
    entries = getEntries();
    input.value = '';
    display();
    dialog.showModal();
    input.focus();
  }
  trigger.onclick = open;
  input.oninput = display;
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.target === input && !event.isComposing) {
      event.preventDefault();
      results.firstElementChild?.click();
    }
    if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const choices = [input, ...results.children];
    const step = event.key === 'ArrowDown' ? 1 : -1;
    choices[(choices.indexOf(event.target) + step + choices.length) % choices.length].focus();
  });
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && trigger.getClientRects().length) {
      event.preventDefault();
      open();
    }
  });
  if (/Mac|iPhone|iPad/.test(navigator.platform)) trigger.querySelector('kbd').textContent = '⌘ K';
})();
