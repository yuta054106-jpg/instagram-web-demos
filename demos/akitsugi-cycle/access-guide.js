(() => {
  const guide = document.querySelector('[data-access]');
  const dialog = document.createElement('dialog');
  if (!guide || typeof dialog.showModal !== 'function') return;

  dialog.id = 'access-dialog';
  dialog.className = 'access-dialog';
  dialog.setAttribute('aria-labelledby', 'access-dialog-title');
  dialog.setAttribute('aria-describedby', 'access-dialog-note');
  dialog.innerHTML = `
    <h2 id="access-dialog-title"></h2>
    <p id="access-dialog-note"></p>
    <div class="access-dialog-content"></div>
    <button type="button" class="access-dialog-close" autofocus>閉じる</button>`;
  // Keep the guide's theme and leave existing booking dialogs first in the DOM.
  const theme = getComputedStyle(guide);
  for (const name of ['accent', 'rule', 'panel', 'text']) {
    const variable = '--access-' + name;
    // Resolve aliases on the guide itself so its dark and light themes carry over.
    dialog.style.setProperty(variable, theme.getPropertyValue(variable));
  }
  document.body.append(dialog);

  const title = dialog.querySelector('h2');
  const note = dialog.querySelector('p');
  const content = dialog.querySelector('.access-dialog-content');
  const mapPreview = guide.querySelector('[data-access-map]');
  const station = guide.querySelector('[data-access-station]').textContent.trim();
  const exit = guide.querySelector('[data-access-exit]').textContent.trim();
  const departure = station + ' ' + exit;
  const duration = guide.querySelector('[data-access-walk]').textContent.trim();
  const buttons = [...guide.querySelectorAll('[data-access-mode]')];
  let opener;
  let closing = false;

  function show(mode) {
    if (!dialog.open) opener = buttons.find(button => button.dataset.accessMode === mode);
    const map = mode === 'map';
    title.textContent = map ? '模擬地図' : '模擬経路案内';
    note.textContent = map
      ? '架空施設の模式図です。実際の地図や縮尺とは異なります。'
      : '現在地の代わりに、架空の駅を出発地点として表示します。位置情報は使いません。';
    if (map && mapPreview) {
      content.replaceChildren(mapPreview.cloneNode(true));
      if (!dialog.open) dialog.showModal();
      return;
    }
    const list = document.createElement(map ? 'ul' : 'ol');
    list.className = map ? 'access-diagram' : 'access-directions';
    const items = map
      ? [departure, guide.dataset.accessLandmark, guide.dataset.accessName]
      : [
          '模擬現在地：' + departure + 'から出発',
          guide.dataset.accessStep,
          guide.dataset.accessName + 'に到着（' + duration + '）',
        ];
    for (const text of items) {
      const item = document.createElement('li');
      item.textContent = text;
      list.append(item);
    }
    content.replaceChildren(list);
    if (!dialog.open) dialog.showModal();
  }

  function close() {
    if (!closing) {
      closing = true;
      history.back();
    }
  }

  for (const button of buttons) {
    button.addEventListener('click', () => {
      history.pushState({...history.state, demoAccess: button.dataset.accessMode}, '');
      show(button.dataset.accessMode);
    });
    button.hidden = false;
  }
  for (const jump of document.querySelectorAll('[data-access-jump]')) {
    jump.addEventListener('click', () => {
      guide.scrollIntoView({block: 'start'});
      guide.querySelector('h2').focus({preventScroll: true});
    });
    jump.hidden = false;
  }

  dialog.querySelector('button').addEventListener('click', close);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    close();
  });
  window.addEventListener('popstate', event => {
    const mode = event.state?.demoAccess;
    if (!dialog.open && !mode) return;
    // A map overlay can sit on any step of an app that also uses browser history.
    event.stopImmediatePropagation();
    closing = false;
    if (mode === 'map' || mode === 'route') {
      show(mode);
    } else {
      dialog.close();
      opener?.focus({preventScroll: true});
    }
  }, {capture: true});
  if (history.state?.demoAccess) {
    const {demoAccess, ...pageState} = history.state;
    history.replaceState(pageState, '');
  }
})();
