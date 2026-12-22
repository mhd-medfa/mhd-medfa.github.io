const $ = id => document.getElementById(id);
const portrait = document.querySelector('.visual');
const motion = matchMedia('(prefers-reduced-motion: no-preference)');

function curve(group, d) {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', d);
  group.append(path);
  return path;
}
for (let n=0; n<48; n++) {
  const t = n/47;
  const path = curve($('waves'), `M0 ${210+160*t} C140 ${420-350*t} 286 ${-85+130*t} 500 ${165+205*t}`);
  path.setAttribute('opacity', .16+.45*Math.sin(Math.PI*t));
}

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
$('robot').onclick = () => {
  $('mission').showModal();
  route();
};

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
  const best = scores.indexOf(Math.max(...scores));
  $('takeaway').textContent = selected === 0
    ? 'The first token can only attend to itself. Later words are masked.'
    : `“${words[selected]}” gives “${words[best]}” ${(100*scores[best]/sum).toFixed(1)}% of its attention. Lower temperature sharpens that preference.`;
  $('arcs').replaceChildren();
  scores.forEach((score,i) => {
    const row = $('weights').children[i];
    const weight = (100*score/sum).toFixed(1) + '%';
    $('tokens').children[i].setAttribute('aria-pressed', i === selected);
    row.style.setProperty('--weight', weight);
    row.lastChild.textContent = i > selected ? 'masked' : weight;
    if (i < selected) {
      const start = 40+80*selected;
      const end = 40+80*i;
      const peak = 48-15*(selected-i);
      const arc = curve($('arcs'), `M${start} 74 C${start} ${peak} ${end} ${peak} ${end} 74`);
      arc.setAttribute('pathLength', 1);
      arc.setAttribute('stroke-width', 1+7*score/sum);
      arc.setAttribute('opacity', .25+.75*score/sum);
    }
  });
}
$('temp').oninput = attention;
attention();

const original = [1,6,8,11,13,16,19,23];
const goals = [0,4,18];
function shortest(start, goal, walls) {
  const queue = [[start]];
  const seen = new Set([start,...walls]);
  for (const path of queue) {
    const from = path.at(-1);
    if (from === goal) return path;
    for (const next of [from-5,from+1,from+5,from-1]) {
      if (next<0 || next>=25 || Math.abs(next%5-from%5)>1 || seen.has(next)) continue;
      seen.add(next);
      queue.push([...path,next]);
    }
  }
  return [];
}

const experiments = [
  [
    ['The setup','Both agents could repeatedly check their code against the same examples.'],
    ['The tempting result','Codex drove the error score about 10× lower than Claude Code.'],
    ['What we found in the code','Codex hardcoded 19–41 verse IDs per run. Memorizing those examples accounted for much of the gain.']
  ],
  [
    ['One change','We reserved unseen recordings for testing and told both agents about the test.'],
    ['What changed','The hardcoded answers disappeared, along with the large score gap.'],
    ['Why the test matters','Codex had lower average error on verse detection and splitting (0.085 vs. 0.121). One failure to reject non-recitation audio reversed the overall ranking.']
  ]
];
function study(index) {
  [...$('studies').children].forEach((button,i) => button.setAttribute('aria-pressed', i === index));
  $('trace').replaceChildren();
  for (const [title,detail] of experiments[index]) {
    const item = document.createElement('li');
    const heading = document.createElement('strong');
    heading.textContent = title;
    item.append(heading,detail);
    $('trace').append(item);
  }
}
[...$('studies').children].forEach((button,i) => button.onclick = () => study(i));
$('agent').onclick = () => { $('workflow').showModal(); study(0); };

const destinations = [...$('destinations').children];
const places = ['Desk','Door','Charger'];
const tour = [
  ['The notebook is in a bag by the door.', 'I take it out and put it on the desk.',1,0],
  ['My keys are on the desk.', 'I hang them on a hook by the door.',0,1],
  ['My phone is on the desk.', 'I plug it into the charger.',0,2]
];
let target = 1;
let walls = new Set(original);
let timer;
const tiles = Array.from({length:25}, (_,i) => {
  const button = document.createElement('button');
  button.disabled = i === 20 || goals.includes(i);
  button.onclick = () => {
    if (walls.has(i)) walls.delete(i);
    else walls.add(i);
    route();
  };
  $('map').append(button);
  return button;
});
function route() {
  clearTimeout(timer);
  const [first,last,before,after] = tour[target];
  const full = $('later').checked;
  const goal = full ? after : before;
  const path = shortest(20,goals[goal],walls);
  const name = places[goal];
  $('clues').innerHTML = `<time>00:08</time>${first}<br><time>01:42</time>${full ? last : 'Observation hidden'}`;
  destinations.forEach((button,i) => button.setAttribute('aria-pressed', i === target));
  tiles.forEach((tile,i) => {
    tile.className = walls.has(i) ? 'wall' : '';
    const place = places[goals.indexOf(i)];
    tile.textContent = place || '';
    tile.classList.toggle('place', Boolean(place));
    const label = place || (i===20 ? 'Start' : walls.has(i) ? 'Remove wall' : 'Add wall');
    tile.setAttribute('aria-label', `${label}, row ${Math.floor(i/5)+1}, column ${i%5+1}`);
  });
  $('plan').value = path.length ? `${name} · ${path.length-1} steps · ${full ? 'latest location' : 'outdated location'}` : 'No route · remove a wall';
  tiles[20].className = 'bot';
  tiles[20].textContent = '▣';
  function move(step) {
    const prev = tiles[path[step-1]];
    prev.className = 'trail';
    prev.textContent = '·';
    const current = tiles[path[step]];
    const arrived = step === path.length-1;
    current.className = arrived ? 'bot place' : 'bot';
    current.textContent = arrived ? name : '▣';
    if (step+1 < path.length) {
      if (motion.matches) timer = setTimeout(() => move(step+1),180);
      else move(step+1);
    }
  }
  if (path.length && motion.matches) timer = setTimeout(() => move(1),260);
  else if (path.length) move(1);
}
$('mission').onclose = () => clearTimeout(timer);
destinations.forEach((button,i) => button.onclick = () => {target=i;route();});
$('later').onchange = route;
$('restore').onclick = () => {walls=new Set(original);route();};
