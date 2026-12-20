// Props drift in from off-screen left one at a time as the page is scrolled. None are on screen at load.
(() => {
  'use strict';
  const box = document.querySelector('.props');
  if (!box || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const KINDS = ['duck', 'plant', 'soda-red', 'stapler', 'chair', 'pc90s'];
  const MAX = 3;
  let live = 0, lastAt = 0, nextGap = 300, prev = '';
  const SAY = { duck: 'quack!', plant: 'thanks, I was thirsty', 'soda-red': 'psssht!', stapler: 'ka-chunk', chair: 'wheeee', pc90s: 'beep boop' };
  const rnd = (a, b) => a + Math.random() * (b - a);
  function spawn() {
    let k; do { k = KINDS[Math.floor(Math.random() * KINDS.length)]; } while (k === prev);
    prev = k;
    const depth = Math.random();                 // 0 = far away, 1 = close
    const H = innerHeight, y = rnd(30, H - 130), y2 = Math.min(H - 110, Math.max(20, y + rnd(-260, 260)));
    const rtl = Math.random() < 0.22;
    const d = document.createElement('span');
    d.className = 'drift' + (rtl ? ' rtl' : '');
    d.style.cssText = `--y:${Math.round(y)}px;--dy:${Math.round(y2 - y)}px;--dur:${Math.round(rnd(60, 150) - depth * 30)}s;--delay:0s;opacity:${(0.4 + depth * 0.45).toFixed(2)};filter:blur(${((1 - depth) * 1.6).toFixed(1)}px);z-index:${Math.round(depth * 10)}`;
    d.innerHTML = `<span class="bob" style="--bd:${Math.round(rnd(4, 9))}s;--amp:${Math.round(rnd(5, 22))}px;--tilt:${Math.round(rnd(-9, 9))}deg"><i class="spr spr-${k}" style="--px:${(1.3 + depth * 1.4).toFixed(2)};--spf:${rnd(0.14, 0.22).toFixed(2)}s;--sd:-${rnd(0, 6).toFixed(2)}s"></i></span>`;
    d.addEventListener('animationend', (e) => { if (e.target === d) { d.remove(); live--; } });
    d.addEventListener('click', () => {
      const spr = d.querySelector('.spr'), bob = d.querySelector('.bob');
      if (d.dataset.busy) return;
      d.dataset.busy = '1';
      const flip = k === 'chair' ? [{ transform: 'rotate(0)' }, { transform: 'rotate(720deg)' }] : [{ transform: 'translateY(0) scale(1,1)' }, { transform: 'translateY(-26px) scale(.92,1.1)', offset: .35 }, { transform: 'translateY(0) scale(1.15,.85)', offset: .6 }, { transform: 'translateY(-8px) scale(.98,1.04)', offset: .8 }, { transform: 'translateY(0) scale(1,1)' }];
      spr.animate(flip, { duration: k === 'chair' ? 900 : 650, easing: 'ease-out' }).onfinish = () => delete d.dataset.busy;
      const s = document.createElement('b');
      s.className = 'say'; s.textContent = SAY[k];
      bob.appendChild(s);
      setTimeout(() => s.remove(), 1500);
    });
    box.appendChild(d); live++;
  }
  addEventListener('scroll', () => {
    const y = scrollY;
    if (Math.abs(y - lastAt) < nextGap) return;
    lastAt = y; nextGap = rnd(220, 1100);
    if (y > 200 && live < MAX && Math.random() < 0.7 && !document.querySelector('dialog[open]')) spawn();
  }, { passive: true });
})();
