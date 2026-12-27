const R = window.RELEASE;
const $ = (s) => document.querySelector(s);
const all = (s) => document.querySelectorAll(s);

all('[data-link]').forEach((a) => { a.href = R[a.dataset.link]; });
const fill = () => all('[data-text]').forEach((e) => { e.textContent = R[e.dataset.text] || 'Скоро'; });
fill();

function ready(url) {
  for (const b of [$('#heroBtn'), $('#dlBtn')]) { b.href = url; b.removeAttribute('aria-disabled'); }
  $('#dlBtn span').textContent = 'Скачать установщик .exe';
  $('#dlNote').textContent = 'Установщик пока без цифровой подписи, поэтому Windows может показать предупреждение SmartScreen.';
}

// пока релиза нет, остаётся состояние PREPARING RELEASE
if (R.installerUrl) ready(R.installerUrl);
else if (R.repo) {
  fetch(`https://api.github.com/repos/${R.repo}/releases/latest`)
    .then((r) => (r.ok ? r.json() : null))
    .then((release) => {
      const file = release?.assets.find((a) => a.name.endsWith('.exe'));
      if (!file) return;
      R.version = release.tag_name.replace(/^v/, '');
      R.size = `${Math.round(file.size / 1048576)} МБ`;
      R.date = new Date(release.published_at).toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
      fill();
      ready(file.browser_download_url);
    })
    .catch(() => {});
}

const burger = $('.burger'), menu = $('#menu');
const toggle = (open) => { menu.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); };
burger.onclick = () => toggle(!menu.classList.contains('open'));
menu.onclick = () => toggle(false);

const shots = window.SHOTS || { start: 'assets/start.webp', search: 'assets/search.webp', results: 'assets/results.webp' };
all('[data-shot]').forEach((b) => {
  b.onclick = () => {
    all('[data-shot]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    $('#bigShot').src = shots[b.dataset.shot];
  };
});

const seen = new IntersectionObserver((list) => list.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
}), { threshold: 0.12 });
all('.rv').forEach((e) => seen.observe(e));
