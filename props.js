// Props drift in from off-screen left one at a time as the page is scrolled. None are on screen at load.
(() => {
  'use strict';
  const box = document.querySelector('.props');
  if (!box || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const KINDS = ['duck', 'plant', 'soda-red', 'stapler', 'chair', 'pc90s'];
  const STEP = 650, FIRST = 350, MAX = 2;
  let order = [], lastAt = 0, live = 0;
  const SAY = { duck: 'quack!', plant: 'thanks, I was thirsty', 'soda-red': 'psssht!', stapler: 'ka-chunk', chair: 'wheeee', pc90s: 'beep boop' };
  const rnd = (a, b) => a + Math.random() * (b - a);
  function spawn() {
    if (!order.length) order = KINDS.slice().sort(() => Math.random() - 0.5);
    const k = order.pop();
    const d = document.createElement('span');
    d.className = 'drift';
    d.style.cssText = `--y:${Math.round(rnd(80, Math.max(200, innerHeight - 160)))}px;--dur:${Math.round(rnd(55, 80))}s;--dy:${Math.round(rnd(-30, 30))}px;--delay:0s`;
    d.innerHTML = `<span class="bob" style="--bd:${Math.round(rnd(4, 6))}s"><i class="spr spr-${k}" style="--spf:${rnd(0.14, 0.22).toFixed(2)}s;--sd:-${rnd(0, 6).toFixed(2)}s"></i></span>`;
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
    if (y < FIRST) { lastAt = 0; return; }
    if (y - lastAt >= STEP || (!lastAt && y >= FIRST)) {
      lastAt = y;
      if (live < MAX && !document.querySelector('dialog[open]')) spawn();
    }
  }, { passive: true });
})();
