/* 목업 런타임 — 현재 구현 화면(base/) 위에 변경분만 덧그린다.
   ?v=before  변경 전(원본 스냅샷 그대로) · ?hl=0  변경 표시(점선·번호) 끄기 · ?task=NN  그 TASK 의 변경만 표시
   화면별 스크립트는 MK.screen({ changes:[…], apply(){…} }) 1회 호출한다. API 는 README_runtime.md */
(function () {
  const q = new URLSearchParams(location.search);
  const BEFORE = q.get('v') === 'before', HL = q.get('hl') !== '0', TASK = q.get('task'), GUIDE = q.get('guide') === '1';  // guide=1 — 가이드 문구 목차(변경 번호 대신 가이드 문구에 번호)
  /* 시연 초기화 — 목차가 ?reset=1 로 다시 열면 화면 쪽 시연 상태를 비운다(file:// 에서는 목차와 화면의 저장소가 따로라 목차가 직접 못 지운다) */
  if (q.get('reset') === '1') Object.keys(sessionStorage).filter(k => k.startsWith('mk-')).forEach(k => sessionStorage.removeItem(k));
  const APP = document.currentScript && document.currentScript.dataset.app;  // S 셀러포탈 · C 콘솔 · F 디지털존 — 디자인 훅(mock.css)
  if (APP && !BEFORE) document.documentElement.dataset.mkApp = APP;  // 변경 전 화면은 현재 운영 디자인 그대로
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = '../assets/mock.css'; document.head.appendChild(css);
  if (!HL) document.documentElement.classList.add('mk-nohl');
  document.querySelectorAll('a[href]').forEach(a => a.addEventListener('click', e => e.preventDefault()));

  const MK = {
    /* 텍스트가 정확히 같은 가장 안쪽 요소 */
    $t(text, root = document) {
      const hit = [...root.querySelectorAll('body *')].filter(e => e.textContent.trim() === text && ![...e.children].some(c => c.textContent.trim() === text));
      if (!hit.length) console.warn('[MK] 텍스트 없음:', text);
      return hit[0] || null;
    },
    $all(text, root = document) {
      return [...root.querySelectorAll('body *')].filter(e => e.textContent.trim() === text && ![...e.children].some(c => c.textContent.trim() === text));
    },
    $has(text, sel = '*', root = document) {
      return [...root.querySelectorAll(sel)].filter(e => e.textContent.includes(text)).pop() || null;
    },
    el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; },
    setText(el, txt) { if (el) el.textContent = txt; return el; },
    /* 변경 표시 — 점선 박스 + 번호(우측 설명 목록과 1:1). n = changes 의 순번(1부터).
       ?task=NN 이면 그 TASK 항목만 번호를 다시 매겨 보이고, 나머지는 배지를 숨긴 채 만든다(스크립트가 배지를 이어 다루는 경우 대비) */
    mark(el, n, opt = {}) { if (el && opt.pos) el.dataset.mkPos = opt.pos;
      if (!el) return el;
      const cs = getComputedStyle(el);
      if (cs.overflow === 'hidden' || cs.overflowX === 'hidden' || cs.overflowY === 'hidden') {
        el.style.overflow = 'visible';
      }
      if (MK.num) { const m = MK.num[n]; if (!m) { const b = document.createElement('span'); b.className = 'mk-badge mk-off'; el.appendChild(b); return el; } n = m; }
      el.classList.add('mk-chg');
      el.dataset.mkN = n;
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      // 표 골격(table · thead · tbody · tfoot · tr)에는 배지를 직접 넣지 않는다 — 표 안의 낯선 요소가 익명 칸이 되어 남는 폭을 차지하고 실제 칼럼이 왼쪽으로 몰린다(13차 · 추가 상품 관리). 첫 줄 마지막 칸 오른쪽 위에 단다
      const host = /^(TABLE|THEAD|TBODY|TFOOT|TR)$/.test(el.tagName) ? (el.tagName === 'TR' ? el.lastElementChild : el.querySelector('tr > :last-child')) : el;
      const b = document.createElement('span'); b.className = 'mk-badge' + (host !== el ? ' mk-badge-tb' : ''); b.textContent = n;
      if (host && host !== el && getComputedStyle(host).position === 'static') host.style.position = 'relative';
      (host || el).appendChild(b);
      return el;
    },
    /* AG Grid 를 같은 모양의 표로 교체. cols: [{h, w, group, align}] · rows: [[셀 html…]] */
    grid(anchorEl, cols, rows, opt = {}) {
      const root = anchorEl.closest('.ag-root-wrapper') || anchorEl;
      const hd = root.querySelector('.ag-header'); const hs = hd ? getComputedStyle(hd) : null;
      const cell = root.querySelector('.ag-cell'); const cs = cell ? getComputedStyle(cell) : null;
      const t = document.createElement('div'); t.className = 'mk-grid';
      if (hs) t.style.setProperty('--mk-hbg', hs.backgroundColor);
      if (cs) { t.style.setProperty('--mk-fs', cs.fontSize); t.style.setProperty('--mk-rh', (cell.parentElement.offsetHeight || 42) + 'px'); }
      const groups = cols.some(c => c.group);
      const al = c => c.align === 'right' ? ';text-align:right' : c.align === 'center' ? ';text-align:center' : '';  // 숫자 칼럼은 헤더도 값과 같은 쪽으로
      let h = '<table><thead>';
      if (groups) {
        h += '<tr>'; let i = 0;
        while (i < cols.length) { const g = cols[i].group; let span = 1; while (g && cols[i + span] && cols[i + span].group === g) span++;
          h += g ? `<th colspan="${span}" class="mk-gh">${g}</th>` : `<th rowspan="2" style="width:${cols[i].w || 120}px${al(cols[i])}">${cols[i].h}</th>`; i += span; }
        h += '</tr><tr>' + cols.filter(c => c.group).map(c => `<th style="width:${c.w || 110}px${al(c)}">${c.h}</th>`).join('') + '</tr>';
      } else h += '<tr>' + cols.map(c => `<th style="width:${c.w || 120}px${al(c)}">${c.h}</th>`).join('') + '</tr>';
      h += '</thead><tbody>' + rows.map(r => '<tr' + (r.cls ? ` class="${r.cls}"` : '') + '>' + (r.cells || r).map((v, j) => `<td class="${cols[j] && cols[j].align ? 'mk-' + cols[j].align : ''}">${v}</td>`).join('') + '</tr>').join('') + '</tbody>';
      if (opt.foot) h += '<tfoot><tr>' + opt.foot.map(v => `<td>${v}</td>`).join('') + '</tr></tfoot>';
      t.innerHTML = h + '</table>';
      root.replaceWith(t); return t;
    },
    /* 팝업 · 알림 · 토스트 */
    /* x: false = 오른쪽 위 × 없음(버튼으로만 닫힘) · 버튼 keep: true = on() 이 false 를 돌려주면 팝업 유지(입력 검증 알림 뒤 다시 입력) · danger: true = 빨간 실행 버튼 */
    modal({ title, body, buttons = [{ t: '닫기' }], w = 520, x: hasX = true }) {
      const o = MK.el(`<div class="mk-dim"><div class="mk-modal" style="width:${w}px"><div class="mk-mh${title ? '' : ' mk-mh0'}">${title || ''}${hasX ? '<button class="mk-x">×</button>' : ''}</div><div class="mk-mb">${body || ''}</div><div class="mk-mf"></div></div></div>`);
      buttons.forEach(b => { const x = MK.el(`<button class="mk-btn ${b.primary || b.danger ? 'mk-pri' : ''}"${b.danger ? ' style="background:#dc2626;border-color:#dc2626"' : ''}>${b.t}</button>`);
        x.onclick = () => { if (b.keep) { if (b.on && b.on() === false) return; o.remove(); return; } o.remove(); b.on && b.on(); }; o.querySelector('.mk-mf').appendChild(x); });
      if (hasX) o.querySelector('.mk-x').onclick = () => o.remove(); document.body.appendChild(o); const mb = o.querySelector('.mk-mb'); if (mb) mb.scrollTop = 0; return o;
    },
    alert(msg, on) { return MK.modal({ body: `<p class="mk-msg">${msg}</p>`, buttons: [{ t: '확인', primary: true, on }], w: 400 }); },
    confirm(msg, on) { return MK.modal({ body: `<p class="mk-msg">${msg}</p>`, buttons: [{ t: '취소' }, { t: '확인', primary: true, on }], w: 400 }); },
    toast(msg) { const t = MK.el(`<div class="mk-toast">${msg}</div>`); document.body.appendChild(t); setTimeout(() => t.remove(), 2200); },
    /* 다른 목업 화면으로 이동(목차 동기화) · 외부 링크 시연 */
    go(id) { parent !== window ? parent.postMessage({ mk: 'go', id }, '*') : (location.href = id + '.html'); },
    ext(url) { MK.modal({ title: '새 창으로 열림', body: `<p class="mk-msg">아래 주소가 새 창으로 열립니다.</p><p class="mk-url">${url}</p>`, w: 520 }); },
    on(el, fn) { if (el) { el.style.cursor = 'pointer'; el.dataset.mkOn = 1; el.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); fn(e); }); } return el; },
    /* ?view=키 — 같은 화면을 다른 TASK 목차에서 열 때. 화면 변경은 그대로 두고 번호 표시 · 설명만 def.views[키] 로 바꾼다 */
    /* 잘리는 영역(그리드 헤더 등) 위에 같은 크기의 표시 상자를 띄워 번호를 단다 */
    spot(el, n) {
      if (!el) return el;
      // AG 그리드 가로 스크롤 영역 안의 칸 — 표시 상자를 스크롤되는 컨테이너 안에 넣어 칸과 함께 움직이게(10/02 · main 에 붙이면 스크롤해도 제자리에 고정됨)
      const sc = el.closest('.ag-header-container, .ag-center-cols-container');
      if (sc) { const r = el.getBoundingClientRect(), h = sc.getBoundingClientRect();
        if (getComputedStyle(sc).position === 'static') sc.style.position = 'relative';
        const s = MK.el(`<div class="mk-spot-in" style="position:absolute;left:${r.left - h.left}px;top:${r.top - h.top}px;width:${r.width}px;height:${r.height}px;pointer-events:none;z-index:40"></div>`);
        sc.appendChild(s); return MK.mark(s, n); }
      const host = el.closest('main') || document.body, r = el.getBoundingClientRect(), h = host.getBoundingClientRect();
      // 가로 스크롤 영역 밖으로 나간 부분은 잘라낸다 — 상자가 본문 밖으로 삐져나와 본문 폭을 늘리지 않게(좁은 화면)
      const c = (el.closest('.ag-header-viewport, .ag-center-cols-viewport, .ag-body-viewport, .mk-grid') || host).getBoundingClientRect();
      let L = Math.max(r.left, c.left), R = Math.min(r.right, c.right); if (R - L < 24) { R = Math.min(r.right, c.right); L = R - 24; }
      const s = MK.el(`<div style="position:absolute;left:${L - h.left + host.scrollLeft}px;top:${r.top - h.top + host.scrollTop}px;width:${R - L}px;height:${r.height}px;pointer-events:none;z-index:40"></div>`);
      host.appendChild(s); return MK.mark(s, n);
    },
    /* 목록 No 제거 표시 — No 가 있던 자리(선택 칸을 뺀 첫 칼럼 머리글)에 번호를 단다 */
    /* AG Grid 스냅샷 칼럼 폭 변경 — 그 칼럼 폭을 바꾸고 오른쪽 칼럼 · 헤더 · 행 컨테이너 폭을 같은 만큼 민다. 바뀐 헤더 칸을 돌려준다 */
    agCol(id, w) {
      const h = document.querySelector(`.ag-header-cell[col-id="${id}"]`); if (!h) return null;
      const l0 = parseFloat(h.style.left), d = w - parseFloat(h.style.width); if (!d) return h;
      document.querySelectorAll('.ag-root-wrapper [col-id]').forEach(c => { if (!c.style.width) return;
        if (c.getAttribute('col-id') === id) c.style.width = w + 'px'; else if (parseFloat(c.style.left) > l0) c.style.left = (parseFloat(c.style.left) + d) + 'px'; });
      document.querySelectorAll('.ag-root-wrapper :is(.ag-header-row, .ag-header-container, .ag-center-cols-container, .ag-center-cols-container > .ag-row, .ag-body-horizontal-scroll-container)')
        .forEach(e => { if (e.style.width) e.style.width = (parseFloat(e.style.width) + d) + 'px'; });
      return h;
    },
    /* AG Grid 스냅샷 칼럼 재구성 — spec 순서대로 칼럼을 다시 놓는다. spec = [{ id, w?, h?(머리글), f?(행 → 칸 HTML) }]
       스냅샷에 없는 id 는 like 칼럼 칸을 복제해 새로 만들고, spec 에 없는 칼럼은 지운다(선택 칸은 맨 앞 유지) */
    agCols(spec, like) {
      const root = document.querySelector('.ag-root-wrapper'); if (!root) return;
      const SEL = 'ag-Grid-SelectionColumn';
      const hdr = id => root.querySelector(`.ag-header-cell[col-id="${id}"]`);
      const rows = [...root.querySelectorAll('.ag-center-cols-container > .ag-row')];
      spec.forEach(s => { if (hdr(s.id)) return;
        const h0 = hdr(like), h = h0.cloneNode(true); h.setAttribute('col-id', s.id); h.removeAttribute('aria-sort'); h0.parentElement.appendChild(h);
        rows.forEach((r, i) => { const c0 = r.querySelector(`[col-id="${like}"]`); if (!c0) return; const c = c0.cloneNode(false); c.setAttribute('col-id', s.id); c.innerHTML = s.f ? s.f(r, i) : '-'; r.appendChild(c); }); });
      const keep = new Set([SEL, ...spec.map(s => s.id)]);
      root.querySelectorAll('[col-id]').forEach(c => { if (!keep.has(c.getAttribute('col-id'))) c.remove(); });
      const sel = hdr(SEL); let x = sel ? parseFloat(sel.style.left) + parseFloat(sel.style.width) : 0;
      spec.forEach(s => { const h = hdr(s.id), w = s.w || parseFloat(h.style.width);
        if (s.h) { const t = h.querySelector('.ag-header-cell-text'); if (t) t.textContent = s.h; }
        root.querySelectorAll(`[col-id="${s.id}"]`).forEach(c => { if (c.style.width) { c.style.left = x + 'px'; c.style.width = w + 'px'; } }); x += w; });
      root.querySelectorAll(':is(.ag-header-row, .ag-header-container, .ag-center-cols-container, .ag-center-cols-container > .ag-row, .ag-body-horizontal-scroll-container, .ag-floating-top-container, .ag-sticky-top-container)')
        .forEach(e => { if (e.style.width) e.style.width = x + 'px'; });
      return x;
    },
    noCol(n) {
      const ag = [...document.querySelectorAll('.ag-header-cell[col-id]')].filter(h => h.getAttribute('col-id') !== 'ag-Grid-SelectionColumn' && h.getClientRects().length)
        .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)[0];
      if (ag) return MK.spot(ag, n);
      const th = [...document.querySelectorAll('.mk-grid thead tr:first-child > th')].find(h => !h.querySelector('input'));
      if (!th) return null;
      MK.mark(th, n);
      // 같은 자리에 다른 번호(표 전체 · 첫 칼럼 머리글)가 이미 있으면 머리글 오른쪽 위로 옮긴다
      const on = [...th.querySelectorAll(':scope > .mk-badge:not(.mk-off)')], g = th.closest('.mk-grid');
      if (on.length > 1 || (on.length && g && g.querySelector(':scope > .mk-badge:not(.mk-off)'))) Object.assign(on[on.length - 1].style, { left: 'auto', right: '2px' });
      return th;
    },
    /* 현행 목록 컨트롤 — 스냅샷에 남아 화면 스크립트가 다루지 않는 「초기화」 · 「N건씩」 · 「엑셀 다운로드」에 기본 동작을 붙인다.
       o = { reset: true, pp: true, xls: 'mask'(개인정보 칼럼 있음 — 마스킹 선택 팝업) | 'plain'(다운로드 완료 토스트) } */
    ctl(o = {}) {
      const main = document.querySelector('main'), B = t => [...main.querySelectorAll('button')].find(b => b.textContent.trim() === t);
      if (o.reset) { const r = B('초기화'), f = r && (r.closest('form') || r.closest('section') || r.parentElement.parentElement);
        if (f) { const f0 = [...f.querySelectorAll('input, select')].map(x => [x, x.value, x.checked]), s = B('검색');
          MK.on(r, () => { f0.forEach(([x, v, c]) => { x.value = v; x.checked = c; }); if (s && s.dataset.mkOn) s.click(); }); } }
      if (o.pp) MK.ppInit();
      if (o.xls) { const b = B('엑셀 다운로드'); if (b) MK.on(b, () => {
        if (o.xls !== 'mask') return MK.toast('엑셀 파일을 내려받았습니다.');
        const R = ['견적·주문·배송 확인 및 응대', '고객 문의 대응', '정산 및 통계 데이터 추출', '시스템 기능 테스트', '내부 감사 및 보안 점검', '기타(직접 입력)'];  // 정산 화면 목록과 같음
        const IN = 'width:100%;height:36px;border:1px solid #d1d5db;border-radius:6px;padding:0 8px';
        const m = MK.modal({ title: '엑셀 다운로드', w: 440, body: `<p class="mk-msg">개인정보 표시 방식을 선택해 주세요.</p>
          <label style="display:flex;gap:6px;align-items:center;margin:6px 0"><input type="radio" name="mkx" value="m" checked> 마스킹 적용</label>
          <label style="display:flex;gap:6px;align-items:center;margin:6px 0 10px"><input type="radio" name="mkx" value="u"> 마스킹 해제</label>
          <div class="mkx-rs" style="display:none"><select class="mkx-why" style="${IN}"><option value="">사유 선택</option>${R.map(x => `<option>${x}</option>`).join('')}</select><input class="mkx-etc" placeholder="사유 입력" style="display:none;margin-top:8px;${IN}"></div>`,
          buttons: [{ t: '취소' }, { t: '다운로드', primary: true }] });
        const $ = s => m.querySelector(s), u = () => $('[name=mkx]:checked').value === 'u';
        m.querySelectorAll('[name=mkx]').forEach(x => x.addEventListener('change', () => { $('.mkx-rs').style.display = u() ? '' : 'none'; }));
        $('.mkx-why').addEventListener('change', () => { $('.mkx-etc').style.display = $('.mkx-why').value === '기타(직접 입력)' ? '' : 'none'; });
        $('.mk-pri').onclick = () => { if (u()) { if (!$('.mkx-why').value) return MK.alert('사유를 선택해 주세요.'); if ($('.mkx-why').value === '기타(직접 입력)' && !$('.mkx-etc').value.trim()) return MK.alert('사유를 입력해 주세요.'); }
          m.remove(); MK.toast(u() ? '마스킹 해제 엑셀 파일을 내려받았습니다.' : '엑셀 파일을 내려받았습니다.'); };
      }); }
    },
    /* 페이지당 건수 — 보이는 표본 줄을 앞에서부터 MK.pp 건만 남기고, 페이지 번호는 목록 건수 ÷ MK.pp 로 다시 매긴다(표본은 1페이지분) */
    ppInit() {
      const main = document.querySelector('main'), b = [...main.querySelectorAll('button')].find(x => /^\d+건씩$/.test(x.textContent.trim())); if (!b) return;
      const s = [...b.querySelectorAll('span')].find(x => /^\d+건씩$/.test(x.textContent.trim())) || b;
      MK.pp = parseInt(s.textContent); document.head.appendChild(MK.el('<style>.mk-pp{display:none!important}</style>'));
      MK.on(b, () => {
        const old = document.getElementById('mk-dd'); if (old) { old.remove(); return; }
        const r = b.getBoundingClientRect(), m = MK.el(`<div id="mk-dd" style="position:fixed;left:${r.left}px;top:${r.bottom + 4}px;min-width:${r.width}px;background:#fff;border:1px solid #e5e7eb;border-radius:6px;box-shadow:0 8px 20px rgba(0,0,0,.12);z-index:8000;padding:4px 0;font-size:14px"></div>`);
        ['20건씩', '50건씩', '100건씩'].forEach(x => { const e = MK.el(`<div style="padding:8px 12px;cursor:pointer;white-space:nowrap${x === s.textContent.trim() ? ';font-weight:600;color:#1d4ed8' : ''}">${x}</div>`);
          e.onmouseenter = () => e.style.background = '#f3f4f6'; e.onmouseleave = () => e.style.background = ''; MK.on(e, () => { m.remove(); s.textContent = x; MK.pp = parseInt(x); MK.page(); }); m.appendChild(e); });
        document.body.appendChild(m);
      });
      main.addEventListener('click', () => setTimeout(MK.page, 30));  // 화면 스크립트가 검색으로 줄을 다시 보이면 다시 자른다
    },
    page() {
      const main = document.querySelector('main'); document.querySelectorAll('.mk-pp').forEach(e => e.classList.remove('mk-pp'));
      const ag = main.querySelector('.ag-center-cols-container'), g = main.querySelector('.mk-grid');
      const rows = ag ? [...ag.querySelectorAll(':scope > .ag-row')].filter(r => r.getClientRects().length).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
        : g ? [...g.querySelectorAll('tbody > tr')].filter(r => r.getClientRects().length && r.children.length > 1) : [];
      rows.slice(MK.pp).forEach(r => ag ? document.querySelectorAll(`.ag-row[row-index="${r.getAttribute('row-index')}"]`).forEach(x => x.classList.add('mk-pp')) : r.classList.add('mk-pp'));
      const h2 = [...main.querySelectorAll('h2')].find(h => h.nextElementSibling && /^[\d,]+$/.test(h.nextElementSibling.textContent.trim()));
      const nx = [...main.querySelectorAll('button')].find(x => x.textContent.trim() === '다음 →'); if (!h2 || !nx) return;
      const bar = nx.parentElement, nums = [...bar.children].filter(x => /^\d+$/.test(x.textContent.trim())); if (!nums.length) return;
      const n = Math.max(1, Math.ceil(+h2.nextElementSibling.textContent.replace(/,/g, '') / MK.pp)), want = n <= 4 ? [...Array(n)].map((_, i) => i + 1) : [1, 2, 3, n];
      const dots = [...bar.children].filter(x => x.textContent.trim() === '…');
      MK.pgT = MK.pgT || [nums[0].cloneNode(true), (nums[1] || nums[0]).cloneNode(true), dots[0] ? dots[0].cloneNode(true) : null];
      [...nums, ...dots].forEach(x => x.remove());
      want.forEach((k, i) => { if (i === 3 && MK.pgT[2]) bar.insertBefore(MK.pgT[2].cloneNode(true), nx); const e = MK.pgT[i ? 1 : 0].cloneNode(true); e.textContent = k; bar.insertBefore(e, nx); });
      nx.disabled = n === 1;
    },
    /* 시연 상태 — 화면 사이에 조작 결과를 잇는다(sessionStorage 'mk-state'). 목차의 「시연 초기화」가 비운다 */
    state: {
      all() { try { return JSON.parse(sessionStorage.getItem('mk-state') || '{}'); } catch (_) { return {}; } },
      get(k, d) { const s = MK.state.all(); return k in s ? s[k] : d; },
      set(k, v) { const s = MK.state.all(); s[k] = v; sessionStorage.setItem('mk-state', JSON.stringify(s)); return v; },
      reset() { Object.keys(sessionStorage).filter(k => k.startsWith('mk-')).forEach(k => sessionStorage.removeItem(k)); },
    },
    /* 정산 메뉴(GNB) — 변경 후 전 화면 공통. 셀러포탈 TASK 03 · 콘솔 TASK 04 기준 이름 · 순서, 누르면 해당 목업 화면으로 이동.
       화면 스크립트가 이미 바꿨으면(첫 메뉴 이름이 같으면) 건너뛴다 */
    gnb() {
      const C = APP === 'S'
        ? [['sales', '전체 매출 내역', 'T01-01'], ['requests', '정산 신청', 'T02-01'], ['status', '정산 내역', 'T02-02'], ['adjustments', '조정금 내역', 'T02-04']]
        : APP === 'C' ? [['requests', '정산 요청 내역', 'T02-06'], ['statements', '정산 내역', 'T02-08'], ['sales-history', '전체 매출 내역', 'T01-02'], ['adjustments', '조정금 내역', 'T02-10'], ['seller-days', '정산 기초 설정', 'T02-11']] : null;
      if (!C) return;
      const aside = document.querySelector('aside'); if (!aside) return;
      MK.$all('매출 정산 관리', aside).forEach(e => e.textContent = '정산 관리');
      const pre = APP === 'S' ? '/settlement/' : '/settlement/screens/';
      const first = aside.querySelector(`a[href$="${pre}${C[0][0]}"]`); if (!first || first.textContent.trim() === C[0][1]) return;
      const box = first.parentElement;
      C.forEach(([k, t, id]) => { const a = box.querySelector(`a[href$="${pre}${k}"]`); if (!a) return; a.textContent = t; box.appendChild(a); MK.on(a, () => MK.go(id)); });
    },
    /* 부품 정리 — ①줄바꿈된 머리글(목업 표)에 mk-th2(가운데 · 세로 가운데) ②AG Grid 스냅샷 가로 스크롤 동기(스냅샷에는 AG 스크립트가 없어 머리글 · 본문 · 스크롤바가 따로 논다)
       적용 후 · 클릭 후(표 다시 그림) · 창 크기 변경 시 다시 돈다 */
    /* 문서철 탭 — 화면 안 목록 전환 탭(밑줄형 · 글자형)을 주문 목록과 같은 문서철 모양으로. 버튼만 2개 이상 · 아래 줄 테두리 · 선택 표시가 있는 줄. 검색 영역 · 표 · 팝업 · 이미 문서철인 줄은 제외 */
    ftabs() {
      const main = document.querySelector('main'); if (!main) return;
      main.querySelectorAll('div').forEach(d => {
        if (d.classList.contains('mk-ftab') || d.classList.contains('mk-ftabs') || d.closest('form, table, .ag-root-wrapper, .mk-modal, [role=dialog], .mk-grid')) return;
        const k = [...d.children]; if (k.length < 2 || !k.every(c => c.tagName === 'BUTTON' && c.innerText.trim().length < 16)) return;
        if (!/(^|\s)border-b(\s|$)/.test(d.className) && !d.classList.contains('mk-tabs')) return;
        if (!k.some(c => c.matches('.on, .border-b-2, .font-semibold'))) return;
        d.classList.add('mk-ftab');
      });
    },
    /* 번호 배지 자리 맞춤(10/7) — 배지마다 정해 둔 자리(CSS)가 상자 안에서 잘리거나 다른 배지 · 글자와 겹치면, 그 요소 둘레의 후보 자리 중 잘림 · 겹침이 가장 적은 곳으로 옮긴다.
       번호가 작은 배지부터 자리를 잡고, 원래 자리가 깨끗하면 그대로 둔다. tidy · 가이드 번호 뒤에 매번 다시 잰다 */
    contentHeight() {
      document.documentElement.style.height = 'auto';
      document.body.style.height = 'auto';
      document.body.style.minHeight = '0';
      const els = [...document.body.children].filter(e => {
        if (!e || e.classList.contains('mk-dim') || e.classList.contains('mk-toast') || e.classList.contains('mk-badge')) return false;
        const st = getComputedStyle(e);
        if (st.display === 'none' || st.visibility === 'hidden' || st.position === 'fixed' || st.position === 'absolute') return false;
        const r = e.getBoundingClientRect();
        return r.height > 0;
      });
      if (!els.length) return Math.ceil(document.body.getBoundingClientRect().height) || 500;
      const top0 = document.body.getBoundingClientRect().top;
      const maxB = Math.max(...els.map(e => e.getBoundingClientRect().bottom - top0));
      return Math.max(250, Math.ceil(maxB));
    },
    syncHeight(scrollToY) {
      if (parent === window) return;
      const h = MK.contentHeight();
      if (MK._lastH && Math.abs(MK._lastH - h) <= 2 && scrollToY === undefined) return;
      MK._lastH = h;
      parent.postMessage({ mk: 'resize', h, scrollToY }, '*');
    },
    fitBadges() {
      // 화면에 고정된 바(하단 구매 바 · 담은 상품 바 · 시트)는 배지보다 위 — 그 아래로 지나가는 내용의 배지가 바 위에 뜨지 않게
      const fx = MK._fixScan ? document.querySelectorAll('.fixed, [style*="position:fixed"], [style*="position: fixed"]') : [...document.querySelectorAll('body *')].filter(e => getComputedStyle(e).position === 'fixed');
      MK._fixScan = true;  // 처음 한 번은 전체를 재고(스타일시트로 고정된 바), 그 뒤로는 화면이 새로 붙인 고정 요소만
      fx.forEach(e => { if (e.closest('.mk-dim, .mk-toast, aside')) return;
        const z = parseInt(getComputedStyle(e).zIndex) || 0; if (getComputedStyle(e).position === 'fixed' && z < 70) e.style.setProperty('z-index', String(70 + z), 'important'); });
      const bs = [...document.querySelectorAll('.mk-badge:not(.mk-off)')];
      bs.forEach(b => { if (b.dataset.mkFit !== undefined) { b.style.cssText = b.dataset.mkFit; delete b.dataset.mkFit; } });
      const vis = bs.filter(b => b.getClientRects().length && getComputedStyle(b).display !== 'none' && b.offsetParent);
      if (!vis.length) return;
      const area = r => Math.max(0, r.right - r.left) * Math.max(0, r.bottom - r.top);
      const X = (a, c) => ({ left: Math.max(a.left, c.left), top: Math.max(a.top, c.top), right: Math.min(a.right, c.right), bottom: Math.min(a.bottom, c.bottom) });
      const texts = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t;
      while ((t = w.nextNode())) { const pe = t.parentElement; if (!t.textContent.trim() || !pe || pe.closest('.mk-badge, script, style')) continue;
        const rg = document.createRange(); rg.selectNodeContents(t); for (const q of rg.getClientRects()) if (q.width > 1 && q.height > 1) texts.push(q); }
      const vw = document.documentElement.clientWidth, placed = [];
      vis.sort((a, c) => (+a.textContent || 0) - (+c.textContent || 0));
      for (const b of vis) {
        const host = b.offsetParent, hr = host.getBoundingClientRect(), r0 = b.getBoundingClientRect(), bw = r0.width, bh = r0.height;
        const ox = hr.left + host.clientLeft, oy = hr.top + host.clientTop, hw = host.clientWidth || hr.width, hh = host.clientHeight || hr.height;
        const clips = [{ left: -scrollX, top: -scrollY, right: vw, bottom: 1e9 }];
        // 스크롤 상자는 스크롤해서 볼 수 있는 범위 전체, 숨김 상자는 보이는 범위. 스크롤 상자 바깥 상자는 그 방향으로는 자르지 않는다(스크롤로 닿음)
        let fx = false, fy = false;
        for (let e = b.parentElement; e && e !== document.documentElement; e = e.parentElement) { const s = getComputedStyle(e);
          if (s.overflowX !== 'visible' || s.overflowY !== 'visible') { const c = e.getBoundingClientRect(), L = c.left + e.clientLeft, T = c.top + e.clientTop;
            const sx = /auto|scroll/.test(s.overflowX), sy = /auto|scroll/.test(s.overflowY), I = 1e9;
            clips.push({ left: fx ? -I : sx ? L - e.scrollLeft : L, top: fy ? -I : sy ? T - e.scrollTop : T, right: fx ? I : sx ? L - e.scrollLeft + e.scrollWidth : L + e.clientWidth, bottom: fy ? I : sy ? T - e.scrollTop + e.scrollHeight : T + e.clientHeight });
            fx = fx || sx; fy = fy || sy; } }
        if (fx) { clips[0].left = -1e9; clips[0].right = 1e9; } if (fy) { clips[0].top = -1e9; clips[0].bottom = 1e9; }  // 화면(뷰포트)도 바깥 상자 — 가로 스크롤 표 안 칸은 화면 밖이어도 스크롤로 닿음
        const box = { left: r0.left - 80, top: r0.top - 60, right: r0.right + 80, bottom: r0.bottom + 60 }, hb = { left: hr.left - 80, top: hr.top - 60, right: hr.right + 80, bottom: hr.bottom + 60 };
        const near = texts.filter(q => area(X(q, box)) > 0 || area(X(q, hb)) > 0);
        const score = r => { let v = r; for (const c of clips) v = X(v, c); const clip = 1 - area(v) / (area(r) || 1);
          let ov = 0; for (const p of placed) ov += area(X(r, p)); const g = { left: r.left - 2, top: r.top - 1, right: r.right + 2, bottom: r.bottom + 1 }; let tx = 0; for (const q of near) tx += area(X(g, q));  // 글자와 2px 띄움
          return { clip, ov, tx, s: clip * 4000 + ov * 10 + (tx > 2 ? tx * 2 : 0) + Math.hypot(r.left - r0.left, r.top - r0.top) * 0.3 }; };
        const at = (x, y) => ({ x, y, left: ox + x, top: oy + y, right: ox + x + bw, bottom: oy + y + bh });
        const cur = score(r0);
        let best = { r: r0, ...cur, cur: true };
        if (host.dataset && host.dataset.mkPos === 'right') {
          const rRight = at(hw + 8, (hh - bh) / 2);
          best = { r: rRight, ...score(rRight), cur: false };
        } else if (host.dataset && host.dataset.mkPos === 'topleft') {
          const rTopLeft = at(-bw / 2, -bh / 2);
          best = { r: rTopLeft, ...score(rTopLeft), cur: false };
        } else if (cur.clip > 0.35 || cur.ov > 0) {
          const base = [[-bw / 2, -bh / 2], [2, -bh / 2], [hw + 6, (hh - bh) / 2], [hw - bw / 2, -bh / 2], [2, 2], [hw - bw - 2, 2], [(hw - bw) / 2, -bh - 2], [-bw - 4, (hh - bh) / 2]];
          for (const k of [0, 1, -1, 2, -2, 3, -3]) for (const [x, y] of base) { const r = at(x + k * (bw + 3), y), sc = score(r); if (sc.s < best.s - 0.5) best = { r, ...sc }; }
          if (!best.cur && best.clip > 0.5) best = { r: r0, ...cur, cur: true };
        }
        if (!best.cur) { b.dataset.mkFit = b.style.cssText;
          for (const [k, v] of [['top', best.r.y + 'px'], ['left', best.r.x + 'px'], ['right', 'auto'], ['bottom', 'auto'], ['transform', 'none'], ['margin', '0']]) b.style.setProperty(k, v, 'important'); }
        placed.push(best.cur ? r0 : best.r);
      }
    },
    tidy() {
      MK.ftabs();
      MK.alignCols();
      document.querySelectorAll('.mk-grid th').forEach(th => {
        const tops = new Set(), w = document.createTreeWalker(th, NodeFilter.SHOW_TEXT); let t;
        while ((t = w.nextNode())) { if (!t.textContent.trim() || t.parentElement.closest('.mk-badge')) continue; const r = document.createRange(); r.selectNodeContents(t); [...r.getClientRects()].forEach(b => b.width > 1 && tops.add(Math.round(b.top))); }
        th.classList.toggle('mk-th2', tops.size > 1);
      });
      MK.helpHeads(); MK.searchSpan();
      document.querySelectorAll('.ag-root-wrapper').forEach(g => { if (g.dataset.mkSync) return; g.dataset.mkSync = 1;
        const $ = s => g.querySelector(s), bar = $('.ag-body-horizontal-scroll-viewport'), body = $('.ag-center-cols-viewport'), heads = [...g.querySelectorAll('.ag-header-viewport, .ag-floating-top-viewport, .ag-floating-bottom-viewport')];
        if (!body) return;
        const to = (x, src) => { [bar, body, ...heads].forEach(e => { if (e && e !== src && e.scrollLeft !== x) e.scrollLeft = x; }); };
        [bar, body, ...heads].forEach(e => e && e.addEventListener('scroll', () => to(e.scrollLeft, e), { passive: true }));  // 머리글을 가로로 밀어도 본문이 따라온다
        // 스냅샷의 본문 · 머리글 뷰포트는 overflow 가 막혀 있어 스크롤바가 움직여도 따라가지 않는다 — 가로만 스크롤 가능하게(스크롤바는 AG 가로 막대 1개만 보이게 숨김)
        [body, ...heads].forEach(e => { e.style.overflowX = 'auto'; e.style.scrollbarWidth = 'none'; });
      });
      MK.fitBadges();

    },
    /* 검색 필터 ↔ 목록 칼럼 대응(13차) — 목록에 대응 칼럼이 없는 검색 줄 · 검색 대상 · 기간 기준을 뺀다. 화면 스크립트가 칼럼을 확정한 뒤 부른다.
       dropRow(라벨…) 줄 삭제 · dropOpt(줄 라벨, [값…]) 드롭다운 선택지 삭제(목업 드롭다운 · 원래 select 둘 다) */
    dropRow(...labs) {
      document.querySelectorAll('main [data-search-row]').forEach(r => { const l = r.firstElementChild && r.firstElementChild.textContent.trim(); if (labs.includes(l)) r.remove(); });
    },
    dropOpt(lab, vals) {
      const r = [...document.querySelectorAll('main [data-search-row]')].find(x => x.firstElementChild && x.firstElementChild.textContent.trim() === lab); if (!r) return;
      r.querySelectorAll('option').forEach(o => { if (vals.includes(o.textContent.trim())) o.remove(); });
      const sp = r.querySelector('[role=combobox] span'), sel = r.querySelector('select');
      if (sp && vals.includes(sp.textContent.trim()) && sel && sel.options[0]) sp.textContent = sel.options[0].textContent;
    },
    /* 검색 영역 칸 늘림(13차) — 운영 SearchCols(libs/ui/ui/search-cols.tsx)의 자동 span 을 재현한다. 스냅샷에는 스크립트가 없어
       목업이 필터 선택지를 늘리면(예: 판매상태 「단종」) 칸 폭이 바뀐 뒤에도 span 이 다시 계산되지 않아 입력이 2줄로 접혔다.
       화면이 span 을 지정한 줄(data-span)은 그대로 · 입력부 높이 44px 초과 줄만 한 칸씩 늘린다(열 수까지) */
    searchSpan() {
      document.querySelectorAll('[data-search-cols]').forEach(el => {
        const cols = getComputedStyle(el).gridTemplateColumns.split(' ').length;
        for (let k = 0; k < cols; k++) { let ch = false;
          el.querySelectorAll('[data-search-row]').forEach(row => { if (row.dataset.span) return; const f = row.lastElementChild; if (!f) return;
            const cur = +(row.dataset.autoSpan || 1); if (cur < cols && f.getBoundingClientRect().height > 44) { row.dataset.autoSpan = cur + 1; row.style.gridColumn = 'span ' + (cur + 1); ch = true; } });
          if (!ch) break; }
      });
    },
    /* 칼럼명 옆 「?」 아이콘(13차) — 칼럼명과 아이콘을 한 줄로 묶는다. 칸 폭을 칼럼명 낱말 기준으로만 잡은 표에서 아이콘이 다음 줄로 떨어지던 문제.
       한 줄에 안 들어가면 그 칼럼 폭(colgroup · th 폭)을 모자란 만큼 넓히고, 같은 표에서 여유가 가장 큰 왼쪽 정렬 칼럼(상품명 등)에서 그만큼 뺀다 */
    helpHeads() {
      document.querySelectorAll('.mk-grid th').forEach(th => {
        const q = th.querySelector(':scope > .mk-help, :scope > span > .mk-help'); if (!q) return;
        th.style.whiteSpace = 'nowrap'; th.classList.remove('mk-th2');
        const need = Math.ceil([...th.childNodes].reduce((a, n) => { if (n.nodeType === 1 && n.classList.contains('mk-badge')) return a; const r = document.createRange(); r.selectNode(n); const m = n.nodeType === 1 ? getComputedStyle(n) : null; return a + r.getBoundingClientRect().width + (m ? parseFloat(m.marginLeft) + parseFloat(m.marginRight) : 0); }, 0)) + 2;  // 아이콘 왼쪽 여백 포함
        const cs = getComputedStyle(th), inner = th.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), d = Math.ceil(need - inner); if (d <= 0) return;
        const tb = th.closest('table'), cg = tb.querySelector(':scope > colgroup'), idx = [...th.parentElement.children].slice(0, th.cellIndex).reduce((a, c) => a + (c.colSpan || 1), 0);
        if (cg && cg.children[idx]) {
          const cols = [...cg.children], w = c => parseFloat(c.style.width) || c.getBoundingClientRect().width;
          cols[idx].style.width = (w(cols[idx]) + d) + 'px';
          const donor = cols.map((c, j) => [j, w(c)]).filter(([j]) => j !== idx && [...tb.querySelectorAll('tbody tr')].some(tr => tr.children[j] && getComputedStyle(tr.children[j]).textAlign === 'left')).sort((a, b) => b[1] - a[1])[0];
          if (donor) cols[donor[0]].style.width = (donor[1] - d) + 'px';
        } else th.style.width = th.style.minWidth = (th.getBoundingClientRect().width + d) + 'px';
      });
    },
    /* 그리드 정렬(10/01) — 칼럼명은 전부 가운데. 값은 칼럼 내용으로 정한다:
       금액 · 수량 · 비율(숫자만) = 오른쪽 / 상태 배지 · 버튼 · 체크 · 일시 · 코드 · 번호 · 짧은 값(6자 이하) = 가운데 / 상품명 · 내용 · 사유 등 긴 글 = 왼쪽 */
    alignCols() {
      // 이름 칼럼(사람 · 회사 · 셀러 · 브랜드 · 소속) = 가변 텍스트 → 값이 짧아도 왼쪽(10/02 기준 「가변 텍스트 왼쪽」 · 11차 검수)
      const NAME = /(자명|자|명|유저|소속|셀러|셀러\(셀러코드\))$/, NOTNAME = /(상태|유형|수단|여부|구분|일자|일시|일)$/;
      const isName = h => { h = (h || '').replace(/\s+/g, ' ').replace(/\(.*?\)/g, '').trim(); return !!h && NAME.test(h) && !NOTNAME.test(h); };
      const kind = (cells, head) => {
        if (isName(head)) return 'left';
        const v = cells.map(c => c.innerText.replace(/[ \t]+/g, ' ').trim()).filter(t => t && t !== '-');
        if (!v.length) return 'center';
        if (cells.some(c => c.querySelector('.mk-tag, .mk-stc, button, input, select, [class*="badge"], [class*="rounded-full"]')) && v.every(t => t.length <= 14)) return 'center';
        if (v.every(t => /^\d{8,}(-[A-Z]?\d+)?$/.test(t))) return 'center';  // 주문번호 · 배송번호 등 자릿수 고정 번호(쉼표 없는 8자리 이상) — 금액 판정보다 먼저
        if (v.every(t => /^[-+]?[\d,]+(\.\d+)?\s?(원|%|건|개)?(\s?\([-+]?[\d.,]+%?\))?$/.test(t))) return 'right';
        // 10/02 기준 — 자릿수 고정(코드 · 번호 · 일시) = 가운데 · 정해진 선택값(상태 · 유형) = 가운데 · 가변 글 = 왼쪽 · 숫자 = 오른쪽
        if (v.every(t => /^\d{4}[-.]\s?\d{2}[-.]\s?\d{2}/.test(t) || /^[A-Z][A-Z\d]*(-[A-Z\d]+)*$/.test(t) || /^\d[\d-]{5,}$/.test(t))) return 'center';
        if (v.every(t => t.split('\n').every(x => x.trim().length <= 8))) return 'center';  // 짧은 값(2줄이면 줄마다)
        return 'left';
      };
      document.querySelectorAll('.mk-grid table').forEach(tb => {
        tb.querySelectorAll('thead th').forEach(th => { th.style.textAlign = 'center'; });
        if (tb.closest('[data-mk-align=keep]')) return;  // 화면이 칸별 정렬을 직접 지정한 표
        // 실제 열 번호 — 여러 줄을 합친 칸(rowspan) · 여러 열을 합친 칸(colspan)을 건너 계산한다(줄마다 칸 순서로 세면 합친 줄 아래가 한 칸씩 밀림)
        const rows = [...tb.querySelectorAll('tbody tr')].filter(tr => !tr.classList.contains('mkA-empty'));
        const byCol = {}, hold = [];
        rows.forEach(tr => { let c = 0;
          [...tr.children].forEach(td => { while (hold[c] > 0) c++; const cs = td.colSpan || 1, rs = td.rowSpan || 1;
            if (cs === 1) (byCol[c] = byCol[c] || []).push(td);
            for (let x = 0; x < cs; x++) hold[c + x] = rs; c += cs; });
          for (let x = 0; x < hold.length; x++) if (hold[x] > 0) hold[x]--; });
        const heads = {}, hh = [];  // 머리글 열 번호 → 마지막 줄 머리글 글자(묶음 머리글 아래 칸 우선)
        [...tb.querySelectorAll('thead tr')].forEach(tr => { let c = 0;
          [...tr.children].forEach(th => { while (hh[c] > 0) c++; const cs = th.colSpan || 1, rs = th.rowSpan || 1;
            if (cs === 1) heads[c] = th.innerText; for (let x = 0; x < cs; x++) hh[c + x] = rs; c += cs; });
          for (let x = 0; x < hh.length; x++) if (hh[x] > 0) hh[x]--; });
        for (const j of Object.keys(byCol)) {
          const cells = byCol[j]; if (!cells.length) continue;
          const k = kind(cells, heads[j]);
          cells.forEach(td => { td.style.textAlign = k; td.querySelectorAll(':scope > .mk-stc').forEach(e => { e.style.justifyContent = k === 'center' ? 'center' : ''; }); });
        }
      });
      document.querySelectorAll('.ag-root-wrapper').forEach(g => {
        g.querySelectorAll('.ag-header-cell, .ag-header-group-cell').forEach(h => { h.querySelectorAll('.ag-header-cell-label, .ag-header-group-cell-label, .ag-header-cell-comp-wrapper').forEach(l => { l.style.justifyContent = 'center'; l.style.textAlign = 'center'; }); h.querySelectorAll('.ag-header-cell-comp-wrapper > div').forEach(d => { d.style.alignItems = 'center'; d.style.textAlign = 'center'; }); const t = h.querySelector('.ag-header-cell-text'); if (t) t.style.textAlign = 'center'; });  // 2줄 머리글(사용자 정의 머리글)도 가운데
        const by = {}; g.querySelectorAll('.ag-cell[col-id]').forEach(c => (by[c.getAttribute('col-id')] = by[c.getAttribute('col-id')] || []).push(c));
        Object.entries(by).forEach(([id, cells]) => { const hd = g.querySelector(`.ag-header-cell[col-id="${id}"]`); const k = kind(cells, hd ? hd.innerText : '');
          cells.forEach(c => { c.style.textAlign = k; const jc = k === 'right' ? 'flex-end' : k === 'center' ? 'center' : 'flex-start'; c.style.justifyContent = jc;
            [c, ...c.querySelectorAll(':scope > div, .ag-cell-wrapper, .ag-cell-value, .ag-cell-value > div')].forEach(w => { if (getComputedStyle(w).display.includes('flex')) w.style.justifyContent = jc; w.style.textAlign = k; }); }); });
      });
    },
    /* 가이드 문구 위치 — 그리드가 있는 화면은 그리드 머리 줄(제목 · 건수 · 버튼) 아래 · 그리드 바로 위(stage 상품 일괄 공지 화면 배치).
       팝업 안 · data-mk-place="keep" 은 그대로 둔다 */
    placeGuides() {
      const main = document.querySelector('main'); if (!main) return;
      const grids = [...main.querySelectorAll('.ag-root-wrapper, .mk-grid')].filter(g => !g.closest('.mk-modal, [role=dialog]') && !g.parentElement.closest('.ag-root-wrapper, .mk-grid'));
      if (!grids.length) return;
      const after = (x, y) => !!(x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING);
      for (const p of main.querySelectorAll('.mk-guide')) {
        if (p.closest('.mk-modal, [role=dialog]') || p.dataset.mkPlace === 'keep') continue;
        const g = grids.find(x => after(p, x)) || grids[0];
        const head = [...main.querySelectorAll('h2, h3')].filter(h => after(h, g) && !h.closest('.mk-modal')).pop();
        let n = g; while (n.parentElement && n.parentElement !== main && !(head && n.parentElement.contains(head))) n = n.parentElement;
        if (n.previousElementSibling === p) { p.classList.add('mk-guide-g'); n.style.setProperty('margin-top', '0', 'important'); continue; }
        p.classList.add('mk-guide-g'); n.style.setProperty('margin-top', '0', 'important'); n.before(p);
      }
    },
    /* 가이드 문구 수집(13차 · 가이드 문구 목차) — 화면 안내 박스(.mk-guide) · 칼럼명/항목명 옆 ? 도움말(누르면 팝업 · 올리면 말풍선) · 입력칸 아래 안내(목업이 넣은 회색 작은 글자).
       guide=1 이면 변경 번호를 지우고 가이드 문구에 1..N 번호를 단다. 반환 [{ type, where, text }] */
    async guides() {
      const main = document.querySelector('main'); if (!main) return [];
      document.querySelectorAll('.mk-badge').forEach(b => b.remove()); document.querySelectorAll('.mk-chg').forEach(e => e.classList.remove('mk-chg'));
      const vis = e => e.getClientRects().length && !e.closest('.mk-dim');
      const top = e => e.getBoundingClientRect().top + scrollY, out = [];
      const head = e => { const h = [...main.querySelectorAll('h1, h2')].filter(x => vis(x) && top(x) <= top(e) + 1).pop(); return h ? h.textContent.trim() : ''; };
      main.querySelectorAll('.mk-guide').forEach(g => { if (!vis(g)) return; const gr = g.nextElementSibling && g.nextElementSibling.matches('.mk-grid, .ag-root-wrapper, div') ? '목록 바로 위' : '화면 상단';
        out.push({ el: g, type: '화면 안내', where: `${head(g) || '화면'} · ${g.classList.contains('mk-guide-g') ? '목록 머리 줄 아래 · 목록 바로 위' : gr}`, text: g.innerText.trim() }); });
      for (const q of main.querySelectorAll('.mk-help')) { if (!vis(q)) continue;
        const holder = q.closest('th, .ag-header-cell, div.w-40, label, [class*=w-40]') || q.parentElement, lab = holder.innerText.replace(/\?/g, '').replace(/\s+/g, ' ').trim();
        let text = (q.querySelector('.mk-tip') || {}).textContent || '';
        if (!text) { const n0 = document.querySelectorAll('.mk-dim').length; (q.querySelector('button') || q).click(); await new Promise(r => setTimeout(r, 120)); const ds = document.querySelectorAll('.mk-dim');
          if (ds.length > n0) { const d = ds[ds.length - 1]; text = d.querySelector('.mk-mb').innerText.replace(/\n{2,}/g, '\n').trim(); d.remove(); } }
        out.push({ el: q, type: '도움말(?)', where: `${head(q)} · 「${lab}」 옆 ?`, text: text.trim() }); }
      main.querySelectorAll('p.text-xs.text-slate-500, p.mk-note, span.mk-note').forEach(p => { if (!vis(p) || (MK.orig && MK.orig.has(p))) return;
        const val = p.closest('.min-w-0.flex-1.px-4, td, dd, .mk-sdv, [data-search-row] > :last-child'), lab = val && val.previousElementSibling ? val.previousElementSibling.innerText.replace(/[*?\n]/g, ' ').replace(/\s+/g, ' ').trim() : '';  // 값 칸 바로 앞 라벨 칸(한 줄 2칸 배치도 그 칸의 라벨)
        out.push({ el: p, type: '입력 안내', where: `${head(p)} · ${lab ? '「' + lab + '」 ' : ''}${p.tagName === 'SPAN' ? '오른쪽' : '입력칸 아래'}`, text: p.innerText.trim() }); });
      out.sort((a, b) => top(a.el) - top(b.el) || a.el.getBoundingClientRect().left - b.el.getBoundingClientRect().left);
      out.forEach((g, i) => { g.el.classList.add('mk-chg'); if (getComputedStyle(g.el).position === 'static') g.el.style.position = 'relative'; const b = document.createElement('span'); b.className = 'mk-badge'; b.textContent = i + 1; g.el.appendChild(b); });
      MK.fitBadges();
      return out.map(({ type, where, text }) => ({ type, where, text }));
    },
    /* changes 항목 = { t: 'NN' | ['NN', …], c: 'NN-n' | [...](세부 항목 코드), text: '문구' }. ?task=NN 이면 그 TASK 항목만 남긴다 */
    screen(def) {
      const items = (def.changes || []).map((c, i) => ({ n: i + 1, text: typeof c === 'string' ? c : c.text, t: typeof c === 'string' ? [] : [].concat(c.t), c: typeof c === 'string' ? [] : [].concat(c.c || []) }));
      const shown = TASK ? items.filter(c => c.t.includes(TASK)) : items;
      if (TASK) { MK.num = {}; shown.forEach((c, k) => MK.num[c.n] = k + 1); }
      MK.task = TASK; MK.def = { ...def, changes: shown.map(c => c.text), tasks: shown.map(c => c.t), codes: shown.map(c => (TASK ? c.c.filter(x => x.startsWith(TASK + '-')) : c.c).join(' · ')) };
      const run = () => { window.scrollTo(0, 0); MK.orig = new WeakSet(document.querySelectorAll('body *'));  // 스냅샷 원래 요소 — 부품 측정(목업이 넣은 요소 판별)용
        if (!BEFORE && def.apply) { try { def.apply(); MK.gnb(); MK.placeGuides(); } catch (e) { console.error('[MK] apply 실패', e); } }
        if (!BEFORE) {
          MK.tidy();
          MK.syncHeight();
          setTimeout(() => { MK.tidy(); MK.syncHeight(); }, 180);
          setTimeout(() => { MK.tidy(); MK.syncHeight(); }, 600);
          addEventListener('click', () => setTimeout(() => { MK.tidy(); MK.syncHeight(); }, 80));
        } else {
          setTimeout(() => MK.syncHeight(), 120);
        }
        const send = g => { if (parent !== window) parent.postMessage({ mk: 'ready', changes: BEFORE ? [] : MK.def.changes, tasks: BEFORE ? [] : MK.def.tasks, codes: BEFORE ? [] : MK.def.codes, guides: g || null, h: MK.contentHeight() }, '*'); };
        if (GUIDE && !BEFORE) setTimeout(() => MK.guides().then(send), 600); else send(); };
      document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', run) : run();
    },
  };
  /* PPT 조판용 — 변경 표시 요소의 위치(페이지 좌표 px) */
  MK.rects = () => [...document.querySelectorAll('[data-mk-n]')].map(e => { const r = e.getBoundingClientRect(); return { n: +e.dataset.mkN, x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; });
  window.MK = MK;
})();
