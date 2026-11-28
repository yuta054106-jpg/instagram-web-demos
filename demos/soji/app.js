const views = new Map([...document.querySelectorAll('[data-view]')].map(view => [view.dataset.view, view]));
const form = document.querySelector('#inquiry');
const project = document.querySelector('#project');
const phase = document.querySelector('#phase');
let activeEntry;
history.scrollRestoration = 'manual';

function show(entry, transferFocus) {
  const target = views.get(entry.route);
  for (const view of views.values()) view.hidden = view !== target;
  activeEntry = entry;
  if (entry.summary) {
    document.querySelector('#review-project').textContent = entry.summary.project;
    document.querySelector('#review-phase').textContent = entry.summary.phase;
  }
  document.title = entry.route === 'home'
    ? 'SOJI — 素地建築設計室'
    : `${target.querySelector('h1').textContent} — SOJI`;

  const focusTarget = document.getElementById(entry.focus)
    || (entry.anchor === 'works' ? document.querySelector('#works-heading') : target.querySelector('h1'));
  if (transferFocus) focusTarget.focus({ preventScroll: true });
  if (entry.scroll !== undefined) window.scrollTo(0, entry.scroll);
  else if (entry.anchor === 'works') document.querySelector('#works').scrollIntoView();
  else window.scrollTo(0, 0);
}

function routeFor(fragment, summary) {
  if (fragment === 'works') return { route: 'home', anchor: 'works' };
  if (fragment === 'confirm') return summary ? { route: 'confirm', summary } : { route: 'contact' };
  return { route: views.has(fragment) ? fragment : 'home' };
}

function navigate(fragment, source, summary) {
  history.replaceState({
    ...activeEntry,
    scroll: window.scrollY,
    focus: source && (source.id ||= 'return-' + [...document.querySelectorAll('a, button')].indexOf(source))
  }, '');
  const next = { ...routeFor(fragment, summary), owned: true };
  history.pushState(next, '', '#' + fragment);
  show(next, true);
}

const initial = routeFor(location.hash.slice(1));
history.replaceState(initial, '', initial.route === 'contact' && location.hash === '#confirm' ? '#contact' : location.href);
show(initial, false);

document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (link.hasAttribute('data-back') && activeEntry.owned) {
    history.back();
    return;
  }
  if (link.dataset.project) project.value = link.dataset.project;
  navigate(link.hash.slice(1), link);
});

window.addEventListener('popstate', event => {
  const fragment = location.hash.slice(1);
  if (fragment === 'confirm' && !event.state?.summary) {
    const fallback = routeFor(fragment);
    history.replaceState(fallback, '', '#contact');
    show(fallback, true);
    return;
  }
  show(event.state || routeFor(fragment), true);
});

form.addEventListener('submit', event => {
  event.preventDefault();
  navigate('confirm', event.submitter, { project: project.value, phase: phase.value });
});