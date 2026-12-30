/* ==========================================================================
   日本語の文字組み（ja-typeset スキル）
   ・通常モード：ページの長めの文章（p / li / dd）を段落ごとに調整
       行の幅を「1文字の幅 × 文字数」ぴったりにして、両端揃えでも字間が広がらない。
       段落（<br> で区切った塊ごと）の最後の行が 1〜3 文字だけになるときは、
       1行の文字数を 1〜3 文字減らす／文字の大きさを ±3〜5% だけ変えて組み直す。
   ・長文モード：[data-compose] をつけた箱の中の段落をまとめて、
       同じ文字の大きさ・同じ行幅にそろえる（代表メッセージなど）。
   ・中央揃えの文や字詰め（palt）の所は .u-balance（行の長さをそろえるだけ）。
   原稿の文章は一切変えない。画面幅が変わったら組み直す。
   ========================================================================== */
(() => {
  const CONFIG = {
    minLast: 4,                       // 段落の最後の行に最低でもほしい文字数
    phraseMax: 60,                    // この文字数まで＆3行以内の文は、文節の切れ目だけで改行（0で無効）
    minChars: 8,                      // これより短い文は対象外
    target: 'p, li, dd',
    skip: 'header, footer, nav:not(.toc), h1, h2, h3, h4, h5, h6, summary, button, label, '
        + 'table, figcaption, [data-compose], [data-no-typeset]',
    groupRange: [0.88, 1.08],         // 長文モードで文字の大きさを動かしてよい範囲
  };
  if (window.JA_TYPESET) Object.assign(CONFIG, window.JA_TYPESET); // サイトごとに上書き可

  // 塊（<br> で区切られた部分）ごとに、「2行以上ある塊の最後の行」の文字数の最小値
  const shortestLast = (el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    const range = document.createRange();
    let worst = Infinity; let top = null; let count = 0; let lines = 0;
    const close = () => { if (lines >= 2 && count < worst) worst = count; top = null; count = 0; lines = 0; };
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeType === 1) {
        if (node.tagName === 'BR' && node.offsetParent !== null) close();
        continue;
      }
      for (let i = 0; i < node.length; i += 1) {
        if (/\s/.test(node.data[i])) continue;
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const rect = range.getClientRects()[0];
        if (!rect || !rect.width) continue;
        const t = Math.round(rect.top);
        if (top === null || t > top + 2) { top = t; count = 0; lines += 1; }
        count += 1;
      }
    }
    close();
    return worst;
  };

  const metrics = (el) => {
    const cs = getComputedStyle(el);
    const size = parseFloat(cs.fontSize);
    const ls = parseFloat(cs.letterSpacing) || 0;
    const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)
      + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth);
    return { size, pad, ratio: ls / size };
  };

  // 短い文は、文節の切れ目だけで改行する（「身／体」「マンツ／ーマン」のように単語の途中で切らない）
  const segmenter = window.Intl && Intl.Segmenter ? new Intl.Segmenter('ja', { granularity: 'word' }) : null;
  const phrases = (text) => {
    const out = [];
    let glue = false; // 次の語を必ずつなげる（「お」「ご」、開きカッコのあと）
    for (const { segment: w } of segmenter.segment(text)) {
      const prev = out[out.length - 1] || '';
      const honor = /^[おご本各当]$/.test(w);
      const join = glue || !prev
        || /^[、。，．！？）」』】〉》・：；ー～〜%％\s)]/.test(w)
        || (/^[ぁ-んー]+$/.test(w) && !honor && !/[、。！？]$/.test(prev))
        || /^[をにへがはのでと][一-龠々]/.test(w)            // 「を通じて」「に関して」などは前の語につなげる
        || /^(上|中|下|内|外|時|後|前|的|性|用|者|類|等|化|込み)$/.test(w)
        || (/[0-9０-９][かヶカ]$/.test(prev) && /^月/.test(w))
        || (/[A-Za-zＡ-Ｚ]$/.test(prev) && /^[ァ-ヶー一-龠]/.test(w))
        || (/[ァ-ヶー]$/.test(prev) && /^[ァ-ヶー]/.test(w))   // 「パウダールーム」などカタカナの続きは切らない
        || (/[一-龠々0-9０-９]$/.test(prev) && /^[一-龠々0-9０-９]/.test(w));
      if (join && out.length) out[out.length - 1] += w; else out.push(w);
      glue = honor || /[（「『【〈《(※＆]$/.test(w);
    }
    return out;
  };
  const markPhrases = (el) => {
    if (el.dataset.phrased) return;
    el.dataset.phrased = '1';
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((n) => {
      const parts = phrases(n.data);
      if (parts.length < 2) return;
      const frag = document.createDocumentFragment();
      parts.forEach((p, i) => { if (i) frag.append(document.createElement('wbr')); frag.append(p); });
      n.replaceWith(frag);
    });
    // 閉じカッコのすぐあとの助詞（「」で」「）を」）で改行しない：見えない「つなぎ」の文字を入れる
    const w2 = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let before = '';
    const texts = [];
    while (w2.nextNode()) texts.push(w2.currentNode);
    texts.forEach((n) => {
      const joined = /[」』）】]$/.test(before) && /^[ぁ-ん]/.test(n.data) ? `\u2060${n.data}` : n.data;
      before = n.data;
      const next = joined.replace(/([」』）】])(?=[ぁ-ん])/g, '$1\u2060');
      if (next !== n.data) n.data = next;
    });
  };
  const lineCount = (el) => {
    const cs = getComputedStyle(el);
    return Math.round((el.getBoundingClientRect().height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) / parseFloat(cs.lineHeight));
  };

  // 両端揃えで字間が何 px 広がっているか（全角文字どうしの間隔を行ごとに測り、一番広がった行の値を返す）
  const stretch = (el) => {
    const { size, ratio } = metrics(el);
    const base = size * (1 + ratio);
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const lines = [];
    let prev = null;
    while (walker.nextNode()) {
      const n = walker.currentNode;
      for (let i = 0; i < n.length; i += 1) {
        if (/[\s\u2060]/.test(n.data[i])) continue;
        range.setStart(n, i);
        range.setEnd(n, i + 1);
        const r = range.getClientRects()[0];
        if (!r) continue;
        const full = /[ぁ-んァ-ヶー一-龠々]/.test(n.data[i]);
        if (!prev || r.top > prev.top + size * 0.8) lines.push([]);
        else if (full && prev.full) lines[lines.length - 1].push(r.left - prev.left - base);
        prev = { top: r.top, left: r.left, full };
      }
    }
    return Math.max(0, ...lines.filter((l) => l.length).map((l) => l.sort((a, b) => a - b)[l.length >> 1]));
  };

  const MAX_GAP = 0.4; // 両端揃えで広がってよい字間（px）。これを超える段落は左揃えにする
  // 通常モード：1つの段落
  const TRIES = [[1, 0], [1, 1], [0.97, 0], [1.03, 0], [1, 2], [0.97, 1], [1.03, 1],
    [0.95, 0], [1.05, 0], [1, 3], [0.95, 1], [1.05, 1]];
  const setPalt = (el) => {
    el.style.maxWidth = '';
    el.classList.remove('u-balance');
    if (lineCount(el) <= 1) return;
    markPhrases(el);
    el.classList.add('u-phrase-h');
    if (el.dataset.palt === 'center') { el.classList.add('u-balance'); return; }
    if (shortestLast(el) >= CONFIG.minLast) return;
    const { size } = metrics(el);
    const w = el.getBoundingClientRect().width;
    for (let i = 1; i <= 16; i += 1) {   // 行を半文字ずつ短くして、最後の行に4文字以上を送る
      const nw = w - (size * i) / 2;
      if (nw < size * 7) break;
      el.style.maxWidth = `${nw}px`;
      if (shortestLast(el) >= CONFIG.minLast) return;
    }
    el.style.maxWidth = '';
    el.classList.add('u-balance');
  };
  /* v71：本文は、文字の間を変えずに、箱の左右いっぱいにそろえる。
     1行の文字数を変えて試し、単語の途中で切れる行がいちばん少ない組み方を選ぶ。同じ箱の文は同じ大きさに */
  const canFill = (el) => /^(P|DD)$/.test(el.tagName) && el.dataset.palt !== 'center' && el.dataset.palt !== '-webkit-center'
    && (el.dataset.one !== undefined || el.textContent.replace(/\s/g, '').length >= 28) && !el.querySelector('span, .chk, small, svg, img') && ![...el.querySelectorAll('br')].some((b) => getComputedStyle(b).display !== 'none');
  const breaks = (el) => {      // 行の終わりが、単語の途中＝3点、文節の途中＝1点
    const text = el.textContent; const ph = new Set(); const wd = new Set(); let k = 0;
    phrases(text).forEach((x) => { k += x.length; ph.add(k); }); k = 0;
    for (const { segment } of segmenter.segment(text)) { k += segment.length; wd.add(k); }
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const r = document.createRange();
    let top = null; let at = 0; let cost = 0;
    while (w.nextNode()) {
      const n = w.currentNode;
      for (let i = 0; i < n.length; i += 1, at += 1) {
        r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getClientRects()[0]; if (!b || !b.width) continue;
        if (top !== null && b.top > top + 6) cost += /[0-9][^0-9]/.test(text.slice(at - 1, at + 1)) ? 8 : wd.has(at) ? (ph.has(at) ? 0 : 1) : 3;
        top = b.top;
      }
    }
    return cost;
  };
  const clearFill = (e) => { ['width', 'maxWidth', 'fontSize', 'letterSpacing', 'whiteSpace', 'textAlign'].forEach((k) => { e.style[k] = ''; }); };
  const setFill = (all) => {
    const els = all.filter(canFill);   // 画面の幅で改行の入り方が変わる文は、その都度見直す
    if (!els.length) return;
    els.forEach((e) => { e.classList.remove('u-typeset', 'u-phrase', 'u-phrase-h', 'u-balance'); clearFill(e); e.classList.add('u-fill'); });
    const inner = (e) => { const c = getComputedStyle(e); return parseFloat(c.width) - (c.boxSizing === 'border-box' ? metrics(e).pad : 0); };
    const multi = els.filter((e) => e.getClientRects().length && lineCount(e) > 1);
    if (!multi.length) return;
    const base = metrics(multi[0]).size; const A = Math.max(...multi.map(inner)); const small = innerWidth <= 960;
    const full = multi.filter((e) => inner(e) > A - 2);
    if (els.length === 1 && els[0].dataset.one !== undefined) {   // 1行に収まるなら1行に
      const e = els[0]; const len = [...e.textContent].length; const s = Math.floor((A / len) * 100) / 100 - 0.02;
      if (s >= 13.9) { e.style.letterSpacing = '0'; e.style.fontSize = `${Math.min(s, base)}px`; e.style.whiteSpace = 'nowrap'; return; }
    }
    const lo = Math.max(small ? 15 : 0, base * 0.94); const hi = base * 1.06; let best = null;
    const put = (s, ls, W = A) => { els.forEach((e) => { e.style.fontSize = `${s}px`; e.style.letterSpacing = `${ls}px`; });
      full.forEach((e) => { const m = metrics(e); e.style.maxWidth = 'none'; e.style.width = `${W + (getComputedStyle(e).boxSizing === 'border-box' ? m.pad : 0)}px`; }); };
    for (let n = Math.ceil(A / (hi * 1.06)); n <= Math.floor(A / lo); n += 1) {
      const s = Math.round(Math.min(hi, Math.max(lo, A / (n * 1.04))) * 100) / 100;
      const ls = Math.floor(((A - 0.05) / n - s) * 1000) / 1000;
      if (ls < 0) continue;
      put(s, ls);
      let cost = Math.abs(s - base) * 0.5;
      full.forEach((e) => { const l = shortestLast(e); if (l < CONFIG.minLast) cost += (CONFIG.minLast - l) * 4; cost += breaks(e) + Math.max(0, stretch(e) - 0.4) * 10; });
      if (!best || cost < best.cost) best = { s, ls, cost };
    }
    if (!small && groupOf(els[0]).dataset.fill === 'free') {   // 箱の中ではない文は、行の長さも少しだけ動かせる（大きさはそのまま）
      const ls = base * 0.04; const N = Math.floor((A - 0.05) / (base + ls));
      for (let n = N; n >= N - 7; n -= 1) {
        const W = n * (base + ls) + 0.05; put(base, ls, W);
        let cost = (N - n) * 0.2;
        full.forEach((e) => { const l = shortestLast(e); if (l < CONFIG.minLast) cost += (CONFIG.minLast - l) * 4; cost += breaks(e) + Math.max(0, stretch(e) - 0.4) * 10; });
        if (!best || cost < best.cost) best = { s: base, ls, cost, W };
      }
    }
    if (best) put(best.s, best.ls, best.W);
    // それでも字間が広がる／最後の行に1〜3文字だけ残る段落は、その段落だけ組み直す
    // （大きさをごくわずかに変える。吹き出しは1つずつ別の箱なので、幅も縮められる）
    if (best) full.forEach((e) => {
      const own = e.closest('.chat'); const pad = getComputedStyle(e).boxSizing === 'border-box' ? metrics(e).pad : 0;
      const W0 = best.W || A; const lo2 = Math.max(small ? 14.6 : 0, base * 0.93);
      const set = (c) => { e.style.fontSize = `${c.s}px`; e.style.letterSpacing = `${c.ls}px`; e.style.width = `${c.W + pad}px`; };
      const rate = (c) => { set(c); const l = shortestLast(e); return Math.max(0, stretch(e) - 0.4) * 8 + Math.max(0, CONFIG.minLast - l) * 3 + breaks(e) * 0.6 + Math.abs(c.s - best.s) * 1.2 + (W0 - c.W) / base * 0.7; };
      if (own && small) e.style.textAlign = 'left';   // スマホの吹き出しは幅がせまいので、字間をそろえる方を優先
      const now = { s: best.s, ls: best.ls, W: W0 };
      if (shortestLast(e) >= CONFIG.minLast && stretch(e) <= 0.7) return;
      let top = { ...now, v: rate(now) };
      for (let k = 0; k <= (own ? 3 : 0); k += 1) {
        const W = W0 - k * (best.s + best.ls);
        for (let n = Math.ceil(W / (base * 1.12)); n <= Math.floor(W / lo2); n += 1) {
          const s = Math.min(base * 1.04, Math.max(lo2, Math.min(best.s, W / n))); const ls = Math.floor(((W - 0.05) / n - s) * 1000) / 1000;
          if (ls < 0 || ls > base * 0.08) continue;
          const c = { s, ls, W }; const v = rate(c); if (v < top.v - 0.01) top = { ...c, v };
        }
      }
      set(top);
      if (stretch(e) > 0.9) e.style.textAlign = 'left';   // どうしても広がる時は、字間を優先
    });
  };
  const groupOf = (el) => el.closest('[data-fill]') || el.parentElement;
  const fillSets = new Map(); const waiting = new Set();
  const queueFill = (el) => {
    const g = groupOf(el); if (waiting.has(g)) return; waiting.add(g);
    requestAnimationFrame(() => { waiting.delete(g); setFill([...fillSets.get(g)]); });
  };
  const setOne = (el) => {
    if (segmenter && canFill(el)) { const g = groupOf(el); if (!fillSets.has(g)) fillSets.set(g, new Set()); fillSets.get(g).add(el); queueFill(el); return; }
    if (el.dataset.palt) { setPalt(el); return; }
    el.style.maxWidth = '';
    el.style.fontSize = '';
    el.style.textAlign = '';
    el.classList.remove('u-phrase', 'u-balance');
    el.classList.add('u-typeset');
    if (lineCount(el) <= 1) return;
    if (segmenter && el.textContent.replace(/\s/g, '').length <= CONFIG.phraseMax && lineCount(el) <= 3) {
      markPhrases(el);
      el.classList.replace('u-typeset', 'u-phrase');
      if (shortestLast(el) < CONFIG.minLast) el.classList.add('u-balance');
      if (shortestLast(el) > 2) return;
      el.classList.remove('u-phrase', 'u-balance'); // 幅がせまくて収まらない時は、ふつうの組み方に戻す
      el.classList.add('u-typeset');
    }
    const { size, pad, ratio } = metrics(el);
    const avail = el.getBoundingClientRect().width - pad;
    if (avail <= size * 4) return;
    let best = null;
    for (const [k, minus] of TRIES) {
      if (best && best.last >= CONFIG.minLast && k !== 1) continue; // 元の大きさで組めるなら、大きさは変えない
      const s = Math.round(size * k * 100) / 100;
      const adv = s * (1 + ratio);
      const n = Math.floor((avail + 0.01) / adv) - minus;
      if (n < 6) continue;
      el.style.fontSize = k === 1 ? '' : `${s}px`;
      el.style.maxWidth = `${n * adv + pad}px`;
      const last = Math.min(shortestLast(el), CONFIG.minLast);
      const gap = stretch(el);
      if (last >= CONFIG.minLast && gap <= MAX_GAP) return; // これで決まり
      if (!best || last > best.last || (last === best.last && gap < best.gap - 0.05)) best = { k, s, w: n * adv + pad, last, gap };
    }
    if (best) {
      el.style.fontSize = best.k === 1 ? '' : `${best.s}px`;
      el.style.maxWidth = `${best.w}px`;
      if (best.gap > MAX_GAP) el.style.textAlign = 'left'; // 字間が広がる時は、両端揃えより字間をそろえる方を優先
    }
  };

  // 長文モード：箱の中の段落をまとめて同じ大きさ・同じ行幅に
  const setGroup = (box) => {
    const ps = [...box.querySelectorAll('p:not([data-no-typeset])')];
    if (!ps.length) return;
    ps.forEach((p) => { p.style.fontSize = ''; p.style.width = ''; p.classList.add('u-typeset'); });
    const base = parseFloat(getComputedStyle(ps[0]).fontSize);
    const colW = ps[0].parentElement.clientWidth;
    if (!colW) return;
    const [lo, hi] = CONFIG.groupRange;
    let best = null;
    for (let n = Math.ceil(colW / (base * hi)); n <= Math.floor(colW / (base * lo)); n += 1) {
      const s = Math.floor((colW / n) * 100) / 100;
      ps.forEach((p) => { p.style.fontSize = `${s}px`; p.style.width = `${s * n}px`; });
      const shortest = Math.min(...ps.map(shortestLast));
      const score = Math.min(shortest, CONFIG.minLast) * 100 - Math.abs(s - base);
      if (!best || score > best.score) best = { s, n, score };
    }
    if (best) ps.forEach((p) => { p.style.fontSize = `${best.s}px`; p.style.width = `${best.s * best.n}px`; });
  };

  const isTarget = (el) => {
    if (el.closest(CONFIG.skip)) return false;
    if (el.querySelector('p, li, dd, div, ul, ol')) return false;
    if (el.textContent.replace(/\s/g, '').length < CONFIG.minChars) return false;
    const cs = getComputedStyle(el);
    if (/flex|grid/.test(cs.display)) return false; // 中身が横並びの部品は対象外
    // Plié用：字詰め（palt）の文・中央揃えの文は、文節で改行し、最後の行に3文字以下を残さない
    if (cs.fontFeatureSettings.includes('palt') && !/right|end/.test(cs.textAlign)
      && !cs.writingMode.startsWith('vertical')) { el.dataset.palt = cs.textAlign; return true; }
    if (cs.textAlign === 'center' || cs.textAlign === 'right' || cs.textAlign === 'end'
      || cs.fontFeatureSettings.includes('palt') || cs.writingMode.startsWith('vertical')) {
      el.classList.add('u-balance');
      return false;
    }
    return true;
  };

  // 2行以上になる見出しも、文節の切れ目で改行する
  const headings = () => {
    if (!segmenter || !CONFIG.phraseMax) return;
    document.querySelectorAll('h1, h2, h3, h4').forEach((h) => {
      if (h.closest('[data-no-typeset]') || !h.getClientRects().length || shortestLast(h) === Infinity) return;
      markPhrases(h);
      h.classList.add('u-phrase-h');
    });
  };

  const run = () => {
    headings();
    const targets = [...document.querySelectorAll(CONFIG.target)].filter(isTarget);
    targets.forEach((el) => { if (!el.dataset.palt) el.classList.add('u-typeset'); });
    const groups = () => document.querySelectorAll('[data-compose]').forEach(setGroup);
    groups();
    targets.forEach((el) => { if (el.getClientRects().length) setOne(el); });

    // 文字のデータがあとから届いた時／details を開いた時に組み直す
    let fontTimer;
    document.fonts?.addEventListener?.('loadingdone', () => {
      clearTimeout(fontTimer);
      fontTimer = setTimeout(() => {
        groups();
        targets.forEach((el) => { if (el.getClientRects().length) setOne(el); });
      }, 200);
    });
    document.addEventListener('toggle', (e) => {
      if (e.target.open) targets.forEach((el) => { if (e.target.contains(el)) setOne(el); });
    }, true);

    // 閉じたアコーディオンやタブの中身は、開いて幅ができた時に組み直す
    if ('ResizeObserver' in window) {
      const parents = new Map();
      targets.forEach((el) => {
        const p = el.parentElement;
        if (!parents.has(p)) parents.set(p, []);
        parents.get(p).push(el);
      });
      const widths = new WeakMap();
      const ro = new ResizeObserver((entries) => {
        entries.forEach((e) => {
          const w = Math.round(e.contentRect.width);
          if (!w || widths.get(e.target) === w) return;
          widths.set(e.target, w);
          (parents.get(e.target) || []).forEach(setOne);
        });
      });
      parents.forEach((_, p) => { widths.set(p, Math.round(p.getBoundingClientRect().width)); ro.observe(p); });
    }

    // 画面幅が変わったら長文モードも組み直す（スマホのスクロールでの高さ変化は無視）
    let lastW = window.innerWidth;
    let timer;
    window.addEventListener('resize', () => {
      if (window.innerWidth === lastW) return;
      lastW = window.innerWidth;
      clearTimeout(timer);
      timer = setTimeout(() => { headings(); groups(); fillSets.forEach((s) => { s.forEach(clearFill); queueFill([...s][0]); }); }, 150);
    });
  };

  const start = () => (document.fonts ? document.fonts.ready : Promise.resolve()).then(run);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
