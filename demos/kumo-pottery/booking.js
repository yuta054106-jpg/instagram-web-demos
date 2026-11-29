(() => {
  const byId = id => document.getElementById(id);
  const days = ['12月12日（土）', '12月13日（日）'];
  const courses = {
    bowl: {
      name: 'ろくろの茶碗',
      duration: '90分',
      process: 'ろくろで丸みを引き上げ、口元を整えます。工房で施釉・焼成し、約4週間後に受け取る設定です。',
      slots: [[0, '10:00', 2], [0, '13:30', 0], [1, '10:00', 4], [1, '13:30', 1]],
    },
    plate: {
      name: '手びねりの小皿',
      duration: '60分',
      process: '土を手で伸ばし、縁を立ち上げて小皿に。工房で施釉・焼成し、約4週間後に受け取る設定です。',
      slots: [[0, '11:30', 4], [0, '15:00', 2], [1, '11:30', 0], [1, '15:00', 3]],
    },
  };
  const checked = name => document.querySelector('input[name="' + name + '"]:checked').value;
  const course = () => courses[checked('course')];
  const people = () => Number(checked('people'));
  const edit = byId('edit');
  const receipt = byId('receipt');
  let selected = null;


  function renderSlots(message = '') {
    byId('process').textContent = course().process;
    const groups = days.map((date, dayIndex) => {
      const group = document.createElement('fieldset');
      group.className = 'day';
      const legend = document.createElement('legend');
      legend.textContent = date;
      group.append(legend);
      for (const slot of course().slots.filter(([day]) => day === dayIndex)) {
        const [, time, seats] = slot;
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = 'slot';
        input.checked = slot === selected;
        input.disabled = seats < people();
        input.addEventListener('change', () => {
          selected = slot;
          byId('review').disabled = false;
          byId('status').textContent = date + ' ' + time + ' を選択しました。';
        });
        const row = document.createElement('span');
        row.className = 'slot';
        const clock = document.createElement('strong');
        clock.textContent = time;
        const capacity = document.createElement('small');
        capacity.textContent = seats === 0 ? '満席' : '残り' + seats + '席' + (input.disabled ? ' · 人数不足' : ' · 受付可');
        row.append(clock, capacity);
        label.append(input, row);
        group.append(label);
      }
      return group;
    });
    byId('slots').replaceChildren(...groups);
    byId('review').disabled = !selected;
    byId('status').textContent = message || people() + '人で参加できる枠を選べます。';
  }

  document.querySelector('.course').addEventListener('change', () => {
    const message = selected ? 'コース変更により、選択した枠を解除しました。' : '';
    selected = null;
    renderSlots(message);
  });
  document.querySelector('.people').addEventListener('change', () => {
    const invalid = selected && selected[2] < people();
    if (invalid) selected = null;
    renderSlots(invalid ? '人数変更により、選択した枠を解除しました。' : '');
  });

  function showReceipt(done) {
    byId('receipt-title').textContent = done ? '模擬予約が完了' : '予約内容の確認';
    byId('receipt-note').textContent = done ? 'デモの操作は完了です。実際の予約や送信は行われません。' : '内容を確認して、デモの予約を完了してください。';
    byId('review-actions').hidden = done;
    byId('restart').hidden = !done;
    edit.hidden = true;
    receipt.hidden = false;
    byId('receipt-title').focus();
    receipt.scrollIntoView({block: 'start'});
  }

  byId('review').addEventListener('click', () => {
    if (!course().slots.includes(selected) || selected[2] < people()) return;
    const [day, time] = selected;
    const snapshot = [
      ['作品', course().name],
      ['日程', days[day] + ' ' + time],
      ['所要', course().duration],
      ['人数', people() + '人'],
    ];
    byId('summary').replaceChildren(...snapshot.map(([name, value]) => {
      const row = document.createElement('div');
      const term = document.createElement('dt');
      const detail = document.createElement('dd');
      term.textContent = name;
      detail.textContent = value;
      row.append(term, detail);
      return row;
    }));
    showReceipt(false);
  });
  byId('confirm').addEventListener('click', () => showReceipt(true));

  function returnToEdit() {
    receipt.hidden = true;
    edit.hidden = false;
    byId('booking-title').focus();
    byId('booking').scrollIntoView({block: 'start'});
  }
  byId('change').addEventListener('click', returnToEdit);
  byId('restart').addEventListener('click', () => {
    selected = null;
    renderSlots();
    returnToEdit();
  });
  // Fragment navigation can reset focus after the shared dialog calls history.back().
  let accessOpener;
  const access = byId('access');
  access.addEventListener('click', event => {
    accessOpener = event.target.closest('[data-access-mode]');
  });
  document.addEventListener('close', event => {
    if (event.target.id === 'access-dialog') {
      requestAnimationFrame(() => {
        if (!event.target.open) accessOpener?.focus({preventScroll: true});
      });
    }
  }, true);
  renderSlots();
})();
