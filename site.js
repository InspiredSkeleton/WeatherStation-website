const nav = document.querySelector('#navigation');
const links = Array.from(nav.querySelectorAll('a'));
const menu = document.querySelector('.hamburger');
const bar = document.querySelector('.topbar');
const homeTitle = document.title;

document.querySelector('#year').textContent = new Date().getFullYear();

function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}
menu.hidden = false;
menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
bar.addEventListener('focusout', event => {
  if (!bar.contains(event.relatedTarget)) toggleMenu(false);
});

function highlightLink() {
  const hash = links.some(link => link.hash === location.hash) ? location.hash : '#home';
  for (const link of links) {
    if (link.hash === hash) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}
function route() {
  const hash = location.hash;
  for (const media of document.querySelectorAll('video,audio')) {
    if ('#' + media.closest('.page').id !== hash) media.pause();
  }
  highlightLink();
  const page = document.querySelector('.page:target');
  document.title = page ? page.querySelector('h1').textContent + ' — The Weather Station' : homeTitle;
  if (page || hash === '#home') {
    window.scrollTo({ top: 0, behavior: 'instant' });
    const title = (page || document).querySelector('h1');
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }
}
window.addEventListener('hashchange', route);
route();

const artwork = document.querySelector('.first-look');
const viewer = document.querySelector('#art-viewer');
if (viewer.showModal) {
  artwork.setAttribute('aria-haspopup', 'dialog');
  artwork.addEventListener('click', event => {
    if (event.altKey || event.shiftKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    viewer.querySelector('img').src = artwork.href;
    viewer.showModal();
  });
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  window.addEventListener('hashchange', () => viewer.close());
}

const catalog = document.querySelector('#archive .catalog');
const views = document.querySelector('.views');
views.hidden = false;
views.addEventListener('click', event => {
  const choice = event.target.closest('button');
  if (!choice) return;
  catalog.dataset.layout = choice.dataset.view;
  for (const button of views.children) button.setAttribute('aria-pressed', String(button === choice));
  highlightLink();
});

const copyButton = document.querySelector('#copy-email');
const message = document.querySelector('.address [role="status"]');
if (navigator.clipboard?.writeText) {
  copyButton.hidden = false;
  let timeout;
  copyButton.addEventListener('click', async () => {
    const email = document.querySelector('#email');
    try {
      await navigator.clipboard.writeText(email.textContent.trim());
      message.textContent = 'Email copied';
    } catch {
      window.getSelection().selectAllChildren(email);
      message.textContent = 'Address selected. Copy it manually.';
    }
    clearTimeout(timeout);
    timeout = setTimeout(() => { message.textContent = ''; }, 3000);
  });
}


function makeElement(tag, text, className) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function renderPlayer(section, items) {
  if (!items.length) return;
  const media = section.querySelector('audio,video');
  const video = media.tagName === 'VIDEO';
  const description = section.querySelector('.description');
  // Use the static feature as the final video in the editable library.
  const featured = video && {
    title: section.querySelector('.release').textContent,
    description: [...description.childNodes],
    label: media.getAttribute('aria-label'),
    genre: section.querySelector('.genre').textContent,
    src: media.src, poster: media.poster, captions: media.querySelector('track')
  };
  if (video) items.push(featured);
  const playlist = section.querySelector('.playlist');
  const art = section.querySelector('.album');
  const discord = section.querySelector('.community');
  if (discord) discord.hidden = true;
  const buttons = items.map((item, index) => {
    const button = makeElement('button', item.title, 'track');
    button.addEventListener('click', () => choose(index, true));
    playlist.append(button);
    return button;
  });
  playlist.hidden = items.length < 2;
  function choose(index, play) {
    const item = items[index];
    buttons.forEach((btn,i) => btn.setAttribute('aria-pressed', String(i === index)));
    media.pause();
    media.src = item === featured ? featured.src : '/media/' + item.file;
    media.hidden = false;
    media.setAttribute('aria-label', item === featured ? featured.label : item.title);
    if (video) {
      featured.captions?.remove();
      if (item === featured) {
        media.poster = featured.poster;
        if (featured.captions) media.append(featured.captions);
      } else {
        media.poster = item.cover ? '/media/' + item.cover : 'assets/television.webp';
      }
    } else {
      art.src = item.cover ? '/media/' + item.cover : 'assets/tape.webp';
      art.alt = item.title + ' artwork';
    }
    section.querySelector('.release').textContent = item.title;
    if (item === featured) description.replaceChildren(...featured.description);
    else description.textContent = item.description;
    section.querySelector('.genre').textContent = video ? item.genre || 'Station video' : item.artist;
    if (play) media.play().catch(() => { /* Native controls remain available. */ });
  }
  media.addEventListener('error', () => {
    description.textContent = 'This file could not be played in your browser.';
  });
  choose(0, false);
}

function renderProducts(products) {
  if (!products.length) return;
  document.querySelector('.shop-preview').hidden = true;
  const filters = document.querySelector('.filters');
  const list = document.querySelector('.products');
  const categories = ['All', ...new Set(products.map(item => item.category))];
  function display(category) {
    for (const button of filters.children) {
      button.setAttribute('aria-pressed', String(button.textContent === category));
    }
    list.replaceChildren();
    for (const item of products) {
      if (category !== 'All' && category !== item.category) continue;
      const article = makeElement('article', '', 'product');
      if (item.cover) {
        const img = makeElement('img');
        img.src = '/media/' + item.cover;
        img.alt = item.title;
        img.loading = 'lazy';
        article.append(img);
      }
      const info = makeElement('div', '', 'info');
      info.append(makeElement('p', item.category + ' · ' + item.status, 'genre'),
        makeElement('h3', item.title), makeElement('p', item.description));
      if (item.price) info.append(makeElement('strong', item.price, 'price'));
      if (item.status === 'Available' && item.checkout?.startsWith('https://')) {
        const link = makeElement('a', 'Buy now ↗', 'button primary');
        link.href = item.checkout;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.setAttribute('aria-label', 'Buy now ↗ ' + item.title);
        info.append(link);
      }
      article.append(info);
      list.append(article);
    }
  }
  if (categories.length > 2) {
    for (const category of categories) {
      const button = makeElement('button', category);
      button.addEventListener('click', () => display(category));
      filters.append(button);
    }
  }
  display('All');
}

async function loadReleases() {
  if (location.protocol === 'file:') return;
  try {
    const response = await fetch('/api/library');
    if (!response.ok) throw Error('Library unavailable');
    const items = await response.json();
    const byKind = kind => items.filter(item => item.kind === kind);
    renderPlayer(document.querySelector('#videos'), byKind('video'));
    renderPlayer(document.querySelector('#music'), byKind('music'));
    renderProducts(byKind('product'));
    for (const [kind,hash] of [['music','music'],['video','videos'],['product','shop']]) {
      const current = byKind(kind)[0];
      if (!current) continue;
      const tile = document.querySelector('.channel[href="#' + hash + '"]');
      if (current.cover) tile.querySelector('img').src = '/media/' + current.cover;
      tile.querySelector('p').textContent = current.title;
    }
  } catch {
    document.querySelector('.notice').textContent = 'The release library could not be reached. Reload to check for new releases.';
  }
}
// The static Pages release has no library endpoint. The Worker build opts in.
if (document.currentScript.hasAttribute('data-release-library')) loadReleases();
