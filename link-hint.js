// 링크에 마우스를 올리면 "클릭하면 어디로 가는지" 말풍선으로 알려 줍니다.
// 문구는 링크 주소를 보고 정합니다. 직접 정하려면 링크에 data-hint="문구"를 적습니다.
// 회사 홈페이지와 쇼핑몰이 같은 파일을 한 벌씩 쓰므로, 고칠 때는 두 곳을 함께 고칩니다.
(function () {
  const PAGES = { 'index.html': '회사 홈페이지 첫 화면', 'jangajji.html': '한방 장아찌 소개 페이지', 'trade.html': '중국 무역 컨설팅 페이지', 'export.html': '한방바이오교역 페이지' };
  const PARTS = {
    about: '회사소개', business: '사업분야', products: '제품 및 서비스', news: '최신 소식', ceo: '대표소개', contact: '문의하기',
    'brand-story': '브랜드 스토리', lineup: '전체 라인업', 'brand-reason-local': '아래 자세한 설명', 'brand-reason-sodium': '아래 자세한 설명', 'brand-reason-ferment': '아래 자세한 설명',
    shop: '전체 상품 목록', cart: '장바구니', privacy: '개인정보처리방침', refund: '교환·환불 안내'
  };
  const SITES = [
    ['handyfit.kr/p/sanjeong/apply', '산정 장아찌 출시 알림 신청 페이지'],
    ['handyfit.kr/p/sanjeong', '산정 장아찌 소개 페이지'],
    ['shop.naumlife.com', '나음 쇼핑몰'],
    ['www.naumlife.com', '회사 홈페이지']
  ];
  const isShop = location.hostname === 'shop.naumlife.com' || !!document.getElementById('shopwrap');

  // 받침에 맞춰 "로 / 으로"를 붙입니다.
  function to(name) {
    const c = name.charCodeAt(name.length - 1) - 0xAC00;
    const tail = c >= 0 && c < 11172 ? c % 28 : 0;
    return '클릭하면 ' + name + (tail === 0 || tail === 8 ? '로' : '으로') + ' 이동합니다';
  }
  const fileOf = p => p.split('/').pop() || 'index.html';

  function text(el) {
    if (el.dataset.hint) return el.dataset.hint;
    const raw = el.getAttribute('href');
    if (raw === null) return '';
    if (raw.startsWith('mailto:')) return '클릭하면 메일 쓰기 창이 열립니다';
    const u = new URL(el.href, location.href), tab = el.target === '_blank' ? '\u00a0(새\u00a0창)' : '';
    const full = u.host + u.pathname;
    if (u.host === 'pf.kakao.com') return '클릭하면 카카오톡 상담창이 열립니다' + tab;
    if (full.startsWith('docs.google.com/forms')) return '클릭하면 구글 문의 양식이 열립니다' + tab;
    const part = decodeURIComponent(u.hash.slice(1));
    if (u.host === location.host && u.protocol === location.protocol) {
      if (/^item-\d+$/.test(part)) return to('상품 상세페이지');
      const here = fileOf(u.pathname) === fileOf(location.pathname);
      if (isShop || here) {
        if (PARTS[part]) return to(PARTS[part]);
        return raw.startsWith('#') ? to('화면 맨 위') : '지금 보고 계신 페이지입니다';
      }
      const page = PAGES[fileOf(u.pathname)];
      if (page) return to(PARTS[part] ? '회사 홈페이지의 ' + PARTS[part] : page);
    }
    const site = SITES.find(s => full.includes(s[0]));
    return to(site ? site[1] : '외부 사이트(' + u.hostname + ')') + tab;
  }

  const tip = document.createElement('div');
  tip.id = 'link-hint';
  tip.setAttribute('aria-hidden', 'true'); // 화면낭독기는 링크 글자를 그대로 읽습니다.
  document.body.appendChild(tip);
  const BIG = 130;
  let now = null, timer = 0;

  function place(el, x, y) {
    const btn = el.querySelector('[data-hint-at]'), gap = 12, pad = 8;
    let r = el.getBoundingClientRect();
    const big = r.height > BIG;
    if (btn) {
      const b = btn.getBoundingClientRect();
      if (!big || x === undefined || (x >= b.left && x <= b.right && y >= b.top && y <= b.bottom)) r = b;
    }
    // 카드처럼 큰 링크는 마우스 위치에, 카드 속 버튼 위에서는 버튼에 붙여 띄웁니다.
    if (r.height > BIG && x !== undefined) r = { left: x, right: x, top: y - 4, bottom: y + 18, width: 0, height: 22 };
    const w = tip.offsetWidth, h = tip.offsetHeight, W = document.documentElement.clientWidth, H = innerHeight;
    const fits = { top: r.top - gap - h >= pad, bottom: r.bottom + gap + h <= H - pad, right: r.right + gap + w <= W - pad, left: r.left - gap - w >= pad };
    const holder = el.closest('[data-hint-side]');
    const want = holder ? holder.dataset.hintSide : 'top';
    const side = [want, 'top', 'bottom', 'right', 'left'].find(s => fits[s]) || 'bottom';
    let left = r.left + r.width / 2 - w / 2, top = r.top + r.height / 2 - h / 2;
    if (side === 'top') top = r.top - gap - h;
    if (side === 'bottom') top = r.bottom + gap;
    if (side === 'right') left = r.right + gap;
    if (side === 'left') left = r.left - gap - w;
    left = Math.max(pad, Math.min(left, W - w - pad));
    top = Math.max(pad, Math.min(top, H - h - pad));
    tip.dataset.side = side;
    tip.style.setProperty('--tip', Math.max(14, Math.min(r.left + r.width / 2 - left, w - 14)) + 'px');
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }
  function hide() { clearTimeout(timer); now = null; tip.classList.remove('on'); }
  function show(el, x, y) {
    const t = text(el);
    if (!t) return hide();
    tip.textContent = t;
    place(el, x, y);
    tip.classList.add('on');
  }
  const target = e => e.target.closest && e.target.closest('a[href], [data-hint]');

  let mx, my;
  document.addEventListener('pointermove', e => {
    mx = e.clientX; my = e.clientY;
    if (now && e.pointerType === 'mouse' && tip.classList.contains('on') && now.offsetHeight > BIG) place(now, mx, my);
  }, { passive: true });
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const el = target(e);
    if (el === now) return;
    hide();
    if (!el) return;
    now = el; mx = e.clientX; my = e.clientY;
    timer = setTimeout(() => { if (el.isConnected) show(el, mx, my); }, 150);
  });
  document.documentElement.addEventListener('pointerleave', hide);
  document.addEventListener('focusin', e => { const el = target(e); if (el && el.matches(':focus-visible')) { hide(); now = el; show(el); } });
  document.addEventListener('focusout', hide);
  document.addEventListener('pointerdown', () => { clearTimeout(timer); tip.classList.remove('on'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
  addEventListener('scroll', hide, { passive: true, capture: true });
})();
