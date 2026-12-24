import { LINKS, LINK_NAMES } from '../config.js';

const $ = (s) => document.querySelector(s);

/** Wires every [data-link] on the page: scroll to a section, open a URL, or show "Coming soon". */
export function initLinks() {
  const dialog = $('#soon');
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-link]');
    if (!a) return;
    const key = a.dataset.link;
    const target = LINKS[key] ?? '';
    closeMenu();
    if (target.startsWith('#')) {
      e.preventDefault();
      const el = document.querySelector(target);
      el?.scrollIntoView({ block: 'start' });
      history.replaceState(null, '', target);
      el?.querySelector('h2')?.setAttribute('tabindex', '-1');
      el?.querySelector('h2')?.focus({ preventScroll: true });
      return;
    }
    if (target) {
      if (target.startsWith('mailto:')) return; // let the browser handle it
      e.preventDefault();
      location.href = target;
      return;
    }
    e.preventDefault();
    const name = LINK_NAMES[key] || a.textContent.trim();
    $('#soonTitle').textContent = `${name} is coming soon`;
    $('#soonText').textContent = 'This part of Ghana Talent Hub isn’t live yet. The talent map and rankings on this page are, so have a look around.';
    if (typeof dialog.showModal === 'function') dialog.showModal(); else alert(`${name} is coming soon`);
  });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  // mobile menu
  const btn = $('#menuBtn'), links = $('#navLinks');
  function closeMenu() { links.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-label', 'Open menu'); }
  btn.addEventListener('click', () => {
    const open = !links.classList.contains('open');
    links.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && links.classList.contains('open')) { closeMenu(); btn.focus(); } });
  document.addEventListener('click', (e) => { if (links.classList.contains('open') && !e.target.closest('#nav')) closeMenu(); });

  // "Talent map" link scrolls back to the map
  document.querySelectorAll('a[href="#top"]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault(); closeMenu(); window.scrollTo({ top: 0 }); history.replaceState(null, '', location.pathname + location.search);
  }));

  // solid nav once you scroll past the map
  const nav = $('#nav'), stage = $('#stage');
  const onScroll = () => nav.classList.toggle('solid', window.scrollY > stage.offsetHeight - 80);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
}
