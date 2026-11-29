(() => {
  const services = {
    wheel: ['車輪まわり', 'タイヤの擦れや走行時のがたつきなど、車輪で気になることを窓口で相談できます。', '灯輪タイヤ、継輪リング'],
    brake: ['ブレーキまわり', 'レバーを握ったときの感触や音など、気づいた変化を窓口で相談できます。', '緋留レバー、灯片パッド'],
    drive: ['駆動まわり', 'ペダルを踏んだときの音や変速時の違和感を窓口で相談できます。', '継駒チェーン、空灯ギア'],
  };
  const dialog = document.querySelector('.work-dialog');
  const title = document.querySelector('#panel-title');
  const back = document.querySelector('#panel-back');
  const detail = document.querySelector('#detail');
  const consult = document.querySelector('#consult');
  const summary = document.querySelector('#summary');
  const selected = document.querySelector('#selected');
  let opener;

  function show(panel) {
    detail.hidden = !Object.hasOwn(services, panel);
    consult.hidden = panel !== 'consult';
    summary.hidden = panel !== 'summary';
    back.textContent = detail.hidden ? '← トップへ' : '← 整備メニューへ';
    if (!detail.hidden) {
      const [name, copy, part] = services[panel];
      title.textContent = name;
      document.querySelector('#detail-copy').textContent = copy;
      document.querySelector('#detail-part').textContent = part;
    } else if (panel === 'consult') {
      title.textContent = '持ち込み相談札';
    } else {
      title.textContent = '相談内容の確認';
      const items = [...consult.querySelectorAll('input:checked')].map(input => {
        const item = document.createElement('li');
        item.textContent = input.value;
        return item;
      });
      selected.replaceChildren(...items);
      document.querySelector('#empty').hidden = items.length > 0;
    }
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    title.focus();
  }

  for (const trigger of document.querySelectorAll('[data-open]')) {
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.addEventListener('click', () => {
      opener = trigger;
      history.pushState({workshop: trigger.dataset.open}, '');
      show(trigger.dataset.open);
    });
  }
  function close() {
    dialog.close();
    opener?.focus({preventScroll: true});
  }
  back.addEventListener('click', () => history.back());
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    history.back();
  });
  window.addEventListener('popstate', event => {
    if (event.state?.workshop) show(event.state.workshop);
    else if (dialog.open) close();
  });
  if (history.state?.workshop) show(history.state.workshop);

  document.querySelector('#confirm').addEventListener('click', () => show('summary'));
  document.querySelector('#edit').addEventListener('click', () => show('consult'));
})();
