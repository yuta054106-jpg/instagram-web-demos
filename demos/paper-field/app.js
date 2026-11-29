const papers = {
  white: ['上質紙', '白くさらりとした紙。鮮やかな発色と細い線を見比べやすい。'],
  cotton: ['コットン紙', 'やわらかな生成り。布のような風合いが、刷り色を穏やかに見せる。'],
  kraft: ['クラフト紙', '繊維が見える茶色の紙。地色と鮮やかな刷り色の重なりが際立つ。'],
};
const inks = { pink: 'マゼンタ', lime: '黄緑' };
const preview = document.querySelector('#preview');
const combination = document.querySelector('#combination');
const description = document.querySelector('#description');
const reviewButton = document.querySelector('#review');
const dialog = document.querySelector('dialog');
const reviewTitle = document.querySelector('#review-title');
const reviewPaper = document.querySelector('#review-paper');
const reviewInk = document.querySelector('#review-ink');

function updatePreview() {
  const paper = document.querySelector('input[name="paper"]:checked').value;
  const ink = document.querySelector('input[name="ink"]:checked').value;
  const [paperName, paperDescription] = papers[paper];

  preview.dataset.paper = paper;
  preview.dataset.ink = ink;
  combination.textContent = paperName + ' / ' + inks[ink];
  description.textContent = paperDescription;
  reviewPaper.textContent = paperName;
  reviewInk.textContent = inks[ink];
}

document.querySelector('.controls').addEventListener('change', updatePreview);
window.addEventListener('pageshow', updatePreview);
reviewButton.addEventListener('click', () => {
  updatePreview();
  dialog.returnValue = '';
  dialog.showModal();
  reviewTitle.focus();
});
dialog.addEventListener('close', () => {
  const nextFocus = dialog.returnValue === "edit"
    ? document.querySelector('input[name="paper"]:checked')
    : reviewButton;
  nextFocus.focus();
});
updatePreview();
