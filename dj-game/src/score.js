// What a pass takes, shown before, during and after a level.
const LOWER = { beat: 'the kicks drifted apart', phrase: 'the 1s did not line up', bass: 'the bass clashed or vanished', key: 'the keys rubbed', level: 'the volume dipped or jumped' };
const HOW = {
  beat: ['Do the kicks of both songs land together?', 'Full marks inside 9 thousandths of a second. Zero past 60.'], phrase: ['Did you press play on the 1 of a 32 beat phrase?', 'Half a phrase off still earns 84. A stray beat earns 6.'], bass: ['Is there one bassline at a time, and always one?', 'Every beat with two basslines costs points. So does a long hole with none.'],
  key: ['Do the two songs belong together?', 'Same key or one step on the key wheel is full marks. Short blends are forgiven.'], level: ['Did the room stay equally loud?', 'A dip, a bump, or coming out louder than you went in costs points.'],
};
const showVal = (g, v) => (v == null ? '' : g.fmt ? g.fmt(v) : v + g.unit);

const Score = {
  // A bar with the pass mark drawn on it.
  meterBar({ label = '', val = null, marks = [], note = '', of = 100, id = '' }) {
    const hit = marks.length && val != null && val >= marks[0]; return `<div class="mb ${hit ? 'hit' : ''}" ${id ? `id="${id}"` : ''}><div class="mbh"><span>${label}</span><b>${val ?? '\u2013'}</b></div><div class="mbt"><i style="width:${clamp((val ?? 0) / of) * 100}%"></i>${marks.map((m, k) => `<u class="${k ? 'x' : ''}" style="left:${m / of * 100}%"></u>`).join('')}</div>${note ? `<small>${note}</small>` : ''}</div>`;
  },
  againAttr: v => (v.L.practice ? `data-blend="${v.L.tech}"` : `data-level="${v.i}"`),

  // ---- the card on the left
  renderCard() {
    if (this.les.def || this.drill || this.mode === 'home') return; const el = $('#lesson'), v = this.lv, G = this.guide; if (v && v.over) return; if (!v) return this.renderTechs(el, G); const L = v.L, total = L.mixes || 1, done = v.run.mixes.length, tech = G && G.def.name;
    const ask = Array.isArray(L.want) ? L.want[Math.min(done, L.want.length - 1)] : null, sig = [v.i, L.id, done, tech, v.busy, ask].join('|'); if (sig !== this.card) {
      this.card = sig; el.hidden = false; const [pass, ...more] = L.goals;
      el.innerHTML = `<h2>${L.practice ? esc(L.name) : `Level ${v.i + 1}. ${esc(L.name)}`}</h2><p class="stage"><b>${done >= total ? 'Done' : total > 1 ? `Blend ${done + 1} of ${total}` : 'One blend'}</b>${tech && done < total ? `<span>${esc(tech)}</span>` : ''}</p>${v.busy ? '<p class="say">Setting up the decks\u2026</p>' : `
        <div class="pass"><p><b>To pass:</b> ${esc(pass.text[0].toLowerCase() + pass.text.slice(1))}</p>${this.meterBar({ id: 'passbar', label: 'So far', marks: [pass.need], note: '<span></span>' })}</div>
        <ul class="more">${more.map((g, k) => `<li data-g="${k + 1}">${star(false)}<span>${esc(g.text)}</span><em></em></li>`).join('')}</ul>${ask != null ? `<p class="ask">${L.ask ? 'They want' : 'This moment wants'} energy <b>${Math.round(ask * 10)}</b> of 10.</p>` : ''}`}
        <div class="btns"><button ${this.againAttr(v)}>Start over</button><button id="leave">Leave</button></div>`;
    }
    this.paintCard();
  },
  renderTechs(el, G) {
    const sig = 'free|' + (G && G.tech); if (sig === this.card) return; this.card = sig; el.hidden = !G; if (!G) return;
    el.innerHTML = `<h2>${esc(G.def.name)}</h2><p class="say">${esc(G.def.line)}</p><div class="tech">${Object.entries(TECHS).map(([k, t]) => `<button data-tech="${k}" class="${k === G.tech ? 'on' : ''}">${esc({ long: 'Long blend', cut: 'Cut', xfade: 'Crossfader' }[k] || t.name)}</button>`).join('')}</div>`;
  },
  // Numbers move many times a second, so they are painted into the card, not rebuilt.
  paintCard() {
    const v = this.lv, bar = $('#passbar'); if (!v || !bar || v.busy) return; const L = v.L, run = { ...v.run, crowd: this.crowd.hype, low: this.crowd.low }, total = L.mixes || 1, n = run.mixes.length, P = L.goals[0], live = this.peeked, sum = run.mixes.reduce((a, m) => a + m.score, 0), now = live ? Math.round((sum + live.score) / (n + 1)) : P.val(run), put = (e, t) => { if (e && e._t !== t) { e._t = t; e.textContent = t; } };
    const need = needFrom(P, run, total), more = total - n > 1 ? ' a blend' : ''; bar.classList.toggle('hit', now != null && now >= P.need); bar.classList.toggle('live', !!live); $('i', bar).style.width = (now ?? 0) + '%'; put($('b', bar), now == null ? '\u2013' : String(now)); put($('.mbh span', bar), live ? 'Right now' : n ? 'Average so far' : 'Your score');
    put($('small span', bar), n >= total ? '' : need == null ? '' : need > 100 ? 'Out of reach now. Start over for a fresh run.' : n ? (need <= 0 ? 'You are there. Finish the set.' : `From here you need ${Math.ceil(need)}${more}.`) : total > 1 ? `${total} blends, each out of 100. The average counts.` : 'One blend, scored out of 100.');
    $$('#lesson .more li').forEach(li => { const g = L.goals[+li.dataset.g], s = goalNow(g, run, total - n), k = s.state; if (li._s !== k) { li._s = k; li.className = k; $('.star', li).classList.toggle('on', k === 'on'); } put($('em', li), s.v == null ? '' : k === 'lost' ? `missed, ${showVal(g, s.v)}` : `now ${showVal(g, s.v)}`); });
  },

  // ---- the blend in progress, on the right
  paintLive() {
    const el = $('#lb'), J = this.judge, lv = this.lv, on = this.mode === 'level' || this.mode === 'free' || this.mode === 'night'; const p = on && J.mix ? J.peek(this.snap) : null; if (p) { this.peeked = p; this.peekT = performance.now(); } else if (!J.mix) this.peeked = null;
    const last = !p && this.report && performance.now() - (this.reportT || 0) < 9000 ? this.report : null, r = p || last, show = !!r || (on && this.mode === 'level' && !!lv && !lv.busy); if (el.hidden === show) el.hidden = !show; if (!show) return;
    const key = r ? r.score + (last ? 'x' : '') + Object.values(r.parts).join() : 'none'; if (el._k === key) return; el._k = key; const m = lv && !lv.L.practice ? lv.L.goals[0].need : lv ? 70 : 72;
    el.innerHTML = `<div class="lbh"><span>${last ? 'Last blend' : r ? 'This blend, so far' : 'This blend'}</span><b class="${r ? (r.score >= m ? 'ok' : 'low') : ''}">${r ? r.score : '\u2013'}</b></div>${Object.keys(WEIGHTS).map(k => { const n = r ? r.parts[k] : null; return `<div class="lp ${n != null && n < 60 ? 'low' : ''}"><span>${PART_NAMES[k]}</span><div class="t"><i style="width:${n ?? 0}%"></i></div><b>${n ?? '\u2013'}</b></div>`; }).join('')}`;
  },
  // Marks on the crowd bar for goals that are about the crowd.
  crowdMarks() { const v = this.lv, G = v && v.L.goals.filter(g => g.live === 'crowd') || [], el = $('#hypebar'), sig = G.map(g => g.need).join(); if (el._m === sig) return; el._m = sig; $$('u', el).forEach(u => u.remove()); for (const g of G) { const u = document.createElement('u'); u.style.left = g.need + '%'; u.title = g.text; el.append(u); } },

  // ---- after the level
  renderResult(res) {
    const el = $('#result'), { i, L, g, saved, run, failed } = res, P = g.goals[0], pg = P.goal, drill = L.type === 'drill', nx = L.practice ? null : career.after(i), opened = saved.newRoom != null ? ROOMS[saved.newRoom] : null, best = L.practice ? this.bestOf(L.id) : career.best(i), of = run.mixes.length;
    const title = g.pass ? (g.stars === 3 ? 'Held the floor' : L.practice ? 'Passed' : 'Level passed') : failed ? 'The floor emptied' : 'Not yet', gap = pg.need != null && P.val != null ? pg.need - P.val : null;
    const verdict = failed ? 'The crowd meter hit zero, so the set ended early. Keep one song in the speakers the whole time.' : pg.need == null ? (g.pass ? `You finished every step${run.skips ? `, ${run.skips} skipped` : ''}.` : 'Finish every step to pass.') : g.pass ? `You needed ${pg.need}. You got ${P.val}.` : `You needed ${pg.need}. You got ${P.val ?? 0}${gap > 0 && gap <= 8 ? ', so close' : ''}.`;
    const worst = of ? [...run.mixes].sort((a, b) => a.score - b.score)[0] : null, sel = worst ? run.mixes.indexOf(worst) : 0; this.resSel = sel;
    el.innerHTML = `<div class="rmain"><div class="big3" role="img" aria-label="${g.stars} of 3 stars">${[0, 1, 2].map(k => star(k < g.stars).replace('<svg ', `<svg style="--i:${k}" `)).join('')}</div><h2 class="wide">${title}</h2><p class="verdict">${esc(verdict)}</p>
      ${pg.need != null && !failed ? this.meterBar({ label: drill ? 'Best take' : of > 1 ? `Average of ${of} blends` : 'Your score', val: P.val ?? 0, marks: drill ? STARS_AT : [pg.need], note: saved.was && P.val > saved.was ? `Your best yet. It was ${saved.was}.` : best && best > (P.val ?? 0) ? `Your best is ${best}.` : '' }) : ''}
      <ul class="crit">${g.goals.map((x, k) => { const need = x.goal.need, gap = !x.ok && need != null && x.val != null ? Math.round(Math.abs(need - x.val)) : 0, got = x.val == null ? '' : `${x.goal.say || 'you got'} ${showVal(x.goal, x.val)}${gap ? `, ${gap}${x.goal.fmt ? ' seconds' : ''} ${x.goal.less ? 'over' : 'short'}` : ''}`; return `<li class="${x.ok ? 'ok' : 'no'}"><i>${x.ok ? '\u2713' : '\u2717'}</i><span>${k === 0 ? '<b>To pass:</b> ' : ''}${esc(x.text)}</span><em>${esc(got)}</em></li>`; }).join('')}</ul>
      <div class="btns">${g.pass && nx != null ? `<button class="go" data-level="${nx}">Play level ${nx + 1}</button>` : ''}<button class="${g.pass && nx != null ? '' : 'go'}" ${this.againAttr({ i, L })}>${g.pass ? 'Play it again' : 'Go again'}</button>${L.practice ? '<button data-panel="shop">Workshop</button>' : ''}${this.take && of ? '<button data-listen>Listen back</button>' : ''}${res.tape ? '<button data-save>Save the set</button>' : ''}<button id="homer">Home</button></div></div>
      <aside>${opened ? `<div class="opened"><b>${esc(opened.name)} just opened</b><p>${esc(opened.line)}</p></div>` : ''}<div id="where"></div></aside>`;
    if (opened && this.stills) { const c = document.createElement('canvas'), s = this.stills[saved.newRoom]; c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); $('.opened', el).prepend(c); }
    this.renderWhere(res); el.hidden = false; document.body.classList.add('done'); $('#report').classList.remove('on'); const b = $('.go', el); b && b.focus({ preventScroll: true });
  },
  // Where the points went, one blend at a time, and the drill that wins them back.
  renderWhere(res = this.lastRes) {
    this.lastRes = res; const el = $('#where'), M = res.run.mixes; if (!el) return;
    if (!M.length) { el.innerHTML = res.L.type === 'drill' && res.run.takes ? `<h3>Your takes</h3><div class="takes big">${res.run.takes.map(n => `<b class="${n >= STARS_AT[0] ? 'ok' : ''}">${n}</b>`).join('')}</div><p>${esc(res.run.tip || '')}</p><div class="btns"><button data-drill="${res.L.drill}">Practise it in the Workshop, no limit</button></div>` : ''; return; }
    const r = M[this.resSel] || M[0], cost = Object.keys(WEIGHTS).map(k => [k, (100 - r.parts[k]) * WEIGHTS[k] / 100]).sort((a, b) => b[1] - a[1]), [k0, lost] = cost[0], late = r.hands && r.hands.filter(h => h.verdict === 'miss' || h.verdict === 'ok'), id = PRACTISE[k0], dr = id && DRILLS.find(d => d.id === id);
    el.innerHTML = `<h3>Where the points went</h3>${M.length > 1 ? `<div class="mixrow">${M.map((m, k) => `<button data-where="${k}" class="${m === r ? 'on' : ''}" title="${esc(m.from)} into ${esc(m.to)}"><b>${m.score}</b>Blend ${k + 1}</button>`).join('')}</div>` : ''}<p class="into">${esc(r.from)} into ${esc(r.to)}, <b>${r.score}</b></p>
      ${Object.keys(WEIGHTS).map(k => `<div class="part ${k === k0 && lost >= 4 ? 'low' : ''}"><span>${PART_NAMES[k]}</span><div class="t"><i style="width:${r.parts[k]}%"></i></div><b>${r.parts[k]}</b><small>${esc(r.notes[k])}</small></div>`).join('')}
      <p class="tip">${esc(lost >= 4 ? r.tip : 'Nothing big to fix. Clean blend.')}${late && late.length ? ` Off the count: ${esc([...new Set(late.map(h => h.label.toLowerCase()))].join(', '))}.` : ''}</p>
      <div class="btns">${lost >= 4 && dr ? `<button data-drill="${dr.id}">Practise: ${esc(dr.name)}</button>` : lost >= 4 && k0 === 'key' ? `<button data-les="${LESSONS.findIndex(l => l.id === 'key')}">Lesson: songs that fit</button>` : ''}<button data-report="${M.indexOf(r)}">Full report</button></div>`;
  },

  // ---- how it all works, in one place
  renderScore() {
    const sum = Object.values(WEIGHTS).reduce((a, b) => a + b, 0);
    $('#p-score').innerHTML = `<header><h2>How scoring works</h2><button data-close>Close</button></header><p class="lede">Every blend gets a score out of 100, made of five parts. You see it move while both songs play, and your weakest part pulls it down a little extra.</p>
      <div class="how">${Object.keys(WEIGHTS).map(k => `<div class="hw"><b class="wide">${Math.round(WEIGHTS[k] / sum * 100)}</b><div><h3>${PART_NAMES[k]}</h3><p>${HOW[k][0]}</p><small>${HOW[k][1]}</small></div>${PRACTISE[k] ? `<button data-drill="${PRACTISE[k]}">Practise</button>` : `<button data-les="${LESSONS.findIndex(l => l.id === 'key')}">Lesson</button>`}</div>`).join('')}</div>
      <div class="cols" style="margin-top:26px"><div><h3>Passing a level</h3><p>Every level has one line marked <b>To pass</b>. Reach it and the next level opens. On a set, the average of all your blends counts, and the card tells you what the rest have to score.</p><p>The two lines below it are bonus stars. They only count once you have passed.</p></div><div><h3>Opening a room</h3><p>Pass ${TO_OPEN} of the 6 levels in a room and the next room opens. Stuck on one level? Go around it and come back.</p></div><div><h3>Losing a level</h3><p>If the crowd meter hits zero, the set ends. Silence empties a room fastest, then kicks that do not line up, then a song that runs far too long.</p></div></div>`;
  },
};
