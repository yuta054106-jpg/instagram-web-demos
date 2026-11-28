const programs = {
  strength: {
    name: 'STRENGTH',
    meta: '45分 / 初めての方も歓迎',
    title: '土台から、強くなる。',
    description: 'ケトルベルと自重で、しゃがむ・押す・引く動きを練習。コーチと一緒に、無理なく扱える重さを見つけます。'
  },
  engine: {
    name: 'ENGINE',
    meta: '45分 / 自分のペースで',
    title: '息が弾む、持久力クラス。',
    description: 'バイクとステップを使い、短い運動と休憩を繰り返します。休憩の長さはその日の体力に合わせられます。'
  },
  reset: {
    name: 'RESET',
    meta: '45分 / 運動の再開にも',
    title: 'ゆっくり、動ける身体へ。',
    description: '呼吸に合わせて肩や股関節を動かすクラス。マットを使い、ひとつずつ動きの幅を広げます。'
  }
};

const byId = (id) => document.getElementById(id);
const options = document.querySelector('.options');
const dialog = document.querySelector('dialog');
const title = byId('trial-title');
const form = byId('trial-form');
const review = byId('review');
const complete = byId('complete');
let trigger;

function selectedProgram() {
  return programs[options.querySelector(':checked').value];
}

function updateProgram() {
  const program = selectedProgram();
  byId('program-meta').textContent = program.meta;
  byId('program-name').textContent = program.title;
  byId('program-description').textContent = program.description;
}

function showStep(step, heading) {
  form.hidden = step !== form;
  review.hidden = step !== review;
  complete.hidden = step !== complete;
  title.textContent = heading;
  if (dialog.open) {
    dialog.scrollTop = 0;
    title.focus({ preventScroll: true });
  }
}

options.addEventListener('change', updateProgram);
updateProgram();

document.querySelectorAll('.open-trial').forEach((button) => {
  button.addEventListener('click', () => {
    trigger = button;
    byId('trial-program').textContent = selectedProgram().name;
    showStep(form, '体験枠を選ぶ');
    dialog.showModal();
    title.focus({ preventScroll: true });
  });
});

byId('close-trial').addEventListener('click', () => dialog.close());
byId('change-program').addEventListener('click', () => dialog.close('programs'));
byId('finish-trial').addEventListener('click', () => dialog.close('complete'));

dialog.addEventListener('close', () => {
  const destination = dialog.returnValue;
  dialog.returnValue = '';
  if (destination === 'complete') form.reset();
  const target = destination === 'programs' || destination === 'complete'
    ? options.querySelector(':checked')
    : trigger;
  target.focus();
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const values = new FormData(form);
  byId('review-program').textContent = selectedProgram().name;
  byId('review-slot').textContent = values.get('slot');
  byId('review-experience').textContent = values.get('experience');
  showStep(review, '体験内容の確認');
});

byId('edit-trial').addEventListener('click', () => showStep(form, '体験枠を選ぶ'));
byId('confirm-trial').addEventListener('click', () => {
  const values = new FormData(form);
  byId('complete-summary').textContent = [selectedProgram().name, values.get('slot'), values.get('experience')].join(' / ');
  showStep(complete, 'デモ申込完了');
});
