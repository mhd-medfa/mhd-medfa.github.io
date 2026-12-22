const $ = id => document.getElementById(id);
const portrait = document.querySelector('.visual');
const motion = matchMedia('(prefers-reduced-motion: no-preference)');

$('palette').onclick = () => {
  const root = document.documentElement;
  root.dataset.tone = ((Number(root.dataset.tone) || 0) + 1) % 3;
};
portrait.onpointermove = event => {
  if (!motion.matches || event.pointerType !== 'mouse') return;
  const box = portrait.getBoundingClientRect();
  portrait.style.setProperty('--x', `${18 * ((event.clientX - box.left) / box.width - .5)}px`);
  portrait.style.setProperty('--y', `${18 * ((event.clientY - box.top) / box.height - .5)}px`);
};
portrait.onpointerleave = () => {
  portrait.style.removeProperty('--x');
  portrait.style.removeProperty('--y');
};

$('attention').onclick = () => $('model').showModal();
$('robot').onclick = () => $('mission').showModal();

// Toy vectors for a single causal attention head.
const words = ['A','robot','finds','its','charger'];
const keys = [[0,0],[2,0],[0,2],[1,1],[0.2,0.5]];
const queries = [[0,0],[-1,0],[1,0],[2,0],[0.7,1.3]];
let selected = 3;
words.forEach((word, i) => {
  const token = document.createElement('button');
  token.textContent = word;
  token.onclick = () => { selected = i; attention(); };
  $('tokens').append(token);
  const row = document.createElement('div');
  row.innerHTML = `${word}<i></i><span></span>`;
  $('weights').append(row);
});
function attention() {
  const [x,y] = queries[selected];
  const t = $('temp').valueAsNumber;
  $('value').value = t.toFixed(1);
  const scores = keys.map(([a,b], i) => i > selected ? 0 : Math.exp((x*a + y*b) / (Math.SQRT2*t)));
  const sum = scores.reduce((a,b) => a+b);
  scores.forEach((score,i) => {
    const row = $('weights').children[i];
    const weight = (100*score/sum).toFixed(1) + '%';
    $('tokens').children[i].setAttribute('aria-pressed', i === selected);
    row.style.setProperty('--weight', weight);
    row.lastChild.textContent = i > selected ? 'masked' : weight;
  });
}
$('temp').oninput = attention;
attention();

const walls = [1,6,8,11,13,16,19,23];
const routes = [
  [20,15,10,5,0],
  [20,21,22,17,12,7,2,3,4],
  [20,21,22,17,18]
];
function route(index) {
  const path = routes[index];
  const name = $('destinations').children[index].textContent;
  [...$('destinations').children].forEach((button,i) => button.setAttribute('aria-pressed', i === index));
  const label = `${name} · ${path.length-1} steps`;
  $('plan').value = label;
  $('map').setAttribute('aria-label', `Route from the lower left to ${label}`);
  $('map').replaceChildren();
  for (let i=0; i<25; i++) {
    const tile = document.createElement('span');
    const step = path.indexOf(i);
    if (walls.includes(i)) tile.className = 'wall';
    if (step >= 0) {
      tile.className = step === 0 ? 'bot' : 'trail';
      tile.style.setProperty('--delay', `${step*85}ms`);
      tile.textContent = step === 0 ? '▣' : step === path.length-1 ? '◎' : '·';
    }
    $('map').append(tile);
  }
}
[...$('destinations').children].forEach((button,i) => button.onclick = () => route(i));
route(1);
