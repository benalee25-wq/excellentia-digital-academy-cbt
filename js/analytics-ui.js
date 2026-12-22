// Shared analytics rendering (needs Chart.js and js/config.js loaded first)
window.AUI = (function () {
  const C = { royal: "#1d4ed8", cyan: "#22d3ee", navy: "#0a1a3f", ok: "#059669", warn: "#d97706", bad: "#dc2626", grid: "#e2e8f0" };
  const fmtD = (d) => new Date(d).toLocaleDateString([], { day: "numeric", month: "short" });
  const colorFor = (p) => (p >= 70 ? C.ok : p >= 50 ? C.warn : C.bad);

  function make(canvas, cfg) {
    if (!canvas) return null;
    if (!window.Chart) { canvas.parentElement.innerHTML = '<p style="color:var(--muted);font-size:.9rem">Charts could not load. The tables below still show your data.</p>'; return null; }
    const old = window.Chart.getChart(canvas); if (old) old.destroy();
    return new window.Chart(canvas, cfg);
  }
  const base = { responsive: true, maintainAspectRatio: false, animation: false };

  function line(canvas, labels, data, label) {
    return make(canvas, { type: "line", data: { labels, datasets: [{ label: label || "Score %", data, borderColor: C.royal, backgroundColor: "rgba(29,78,216,.12)", fill: true, tension: 0.3, pointRadius: 4 }] },
      options: { ...base, scales: { y: { min: 0, max: 100, grid: { color: C.grid }, ticks: { callback: (v) => v + "%" } }, x: { grid: { display: false } } }, plugins: { legend: { display: false } } } });
  }
  function hbar(canvas, labels, data) {
    return make(canvas, { type: "bar", data: { labels, datasets: [{ data, backgroundColor: data.map(colorFor), borderRadius: 4 }] },
      options: { ...base, indexAxis: "y", scales: { x: { min: 0, max: 100, grid: { color: C.grid }, ticks: { callback: (v) => v + "%" } }, y: { grid: { display: false } } }, plugins: { legend: { display: false } } } });
  }
  function vbar(canvas, labels, data) {
    return make(canvas, { type: "bar", data: { labels, datasets: [{ data, backgroundColor: data.map(colorFor), borderRadius: 4 }] },
      options: { ...base, scales: { y: { min: 0, max: 100, grid: { color: C.grid }, ticks: { callback: (v) => v + "%" } }, x: { grid: { display: false } } }, plugins: { legend: { display: false } } } });
  }
  function combo(canvas, labels, counts, avgs) {
    return make(canvas, { data: { labels, datasets: [
      { type: "bar", label: "Exams taken", data: counts, backgroundColor: "rgba(34,211,238,.6)", yAxisID: "y", borderRadius: 3 },
      { type: "line", label: "Average %", data: avgs, borderColor: C.royal, backgroundColor: C.royal, tension: 0.3, yAxisID: "y1", pointRadius: 3 }] },
      options: { ...base, scales: { y: { beginAtZero: true, grid: { color: C.grid }, ticks: { precision: 0 }, title: { display: true, text: "Taken" } },
        y1: { position: "right", min: 0, max: 100, grid: { display: false }, ticks: { callback: (v) => v + "%" } }, x: { grid: { display: false } } }, plugins: { legend: { position: "bottom" } } } });
  }

  /* ---------- one student's performance ---------- */
  let seq = 0;
  function studentView(el, d, opts) {
    opts = opts || {};
    const h = d.history || [];
    if (!h.length) { el.innerHTML = '<div class="panel">No results to analyse yet.' + (opts.self ? " Take an examination and your released results will appear here." : "") + "</div>"; return; }
    const id = "c" + ++seq;
    const pcts = h.map((x) => Number(x.pct));
    const avg = pcts.reduce((a, b) => a + b, 0) / pcts.length, best = Math.max(...pcts), latest = pcts[pcts.length - 1];
    let trend = null;
    if (pcts.length >= 6) { const l = pcts.slice(-3), p = pcts.slice(-6, -3); trend = l.reduce((a, b) => a + b, 0) / 3 - p.reduce((a, b) => a + b, 0) / 3; }
    else if (pcts.length >= 2) trend = latest - pcts[0];
    const tTxt = trend === null ? "–" : (trend >= 0 ? "▲ +" : "▼ ") + trend.toFixed(1) + " pts";
    const tCol = trend === null ? "var(--muted)" : trend >= 0 ? "var(--ok)" : "var(--bad)";

    const topics = (d.topics || []).filter((t) => t.total >= 3);
    const weak = topics.filter((t) => Number(t.pct) < 50).sort((a, b) => a.pct - b.pct).slice(0, 5);
    const strong = topics.filter((t) => Number(t.pct) >= 70).sort((a, b) => b.pct - a.pct).slice(0, 5);
    const tn = (t) => (t.topic === "General" ? "questions without a topic" : t.topic);
    const subj = d.subjects || [];
    const weakSubj = subj.filter((s) => Number(s.pct) < 50).sort((a, b) => a.pct - b.pct);

    const rec = [];
    const links = (s, t) => (opts.self ? ` <a href="practice.html?subject=${encodeURIComponent(s)}${t && t !== "General" ? "&topic=" + encodeURIComponent(t) : ""}">Practise</a> · <a href="learn.html?subject=${encodeURIComponent(s)}">Study materials</a>` : "");
    weak.forEach((t) => rec.push(`<b>${esc(tn(t))}</b> (${esc(t.subject)}): ${esc(t.correct)} of ${esc(t.total)} correct (${esc(t.pct)}%). Re-read your notes, then practise this topic again.${links(t.subject, t.topic)}`));
    weakSubj.forEach((s) => { if (!weak.some((t) => t.subject === s.name)) rec.push(`<b>${esc(s.name)}</b> overall: ${esc(s.pct)}% correct. Spend extra study time on this subject.${links(s.name, "")}`); });

    el.innerHTML = `
      <div class="stats">
        <div class="stat"><b>${h.length}</b><span>Exams taken</span></div>
        <div class="stat"><b>${avg.toFixed(1)}%</b><span>Average</span></div>
        <div class="stat"><b>${best}%</b><span>Best score</span></div>
        <div class="stat"><b>${latest}%</b><span>Latest</span></div>
        <div class="stat"><b style="color:${tCol};font-size:1.2rem">${tTxt}</b><span>Trend</span></div>
      </div>
      <div class="panel"><h2>Score progression</h2><div style="position:relative;height:230px"><canvas id="${id}a" aria-label="Line chart of scores over time"></canvas></div></div>
      <div class="panel"><h2>Subject performance</h2><div style="position:relative;height:${Math.max(120, subj.length * 44 + 40)}px"><canvas id="${id}b" aria-label="Bar chart of subject performance"></canvas></div>
        <div style="font-size:.8rem;color:var(--muted);margin-top:6px">Share of questions answered correctly. Green 70%+, amber 50–69%, red below 50%.</div></div>
      <div class="row2">
        <div class="panel"><h2>Strengths</h2>${strong.length ? "<ul style='margin-left:18px'>" + strong.map((t) => `<li style="margin:6px 0"><b>${esc(tn(t))}</b> · ${esc(t.subject)} · ${esc(t.pct)}%</li>`).join("") + "</ul>" : '<p style="color:var(--muted)">Not enough data yet. Strong topics (70%+ over at least 3 questions) will show here.</p>'}</div>
        <div class="panel"><h2>Needs work</h2>${weak.length ? "<ul style='margin-left:18px'>" + weak.map((t) => `<li style="margin:6px 0"><b>${esc(tn(t))}</b> · ${esc(t.subject)} · ${esc(t.pct)}%</li>`).join("") + "</ul>" : '<p style="color:var(--muted)">No weak topics found. Well done.</p>'}</div>
      </div>
      <div class="panel"><h2>${opts.self ? "Your revision plan" : "Revision recommendations"}</h2>
        ${rec.length ? "<ol style='margin-left:18px'>" + rec.map((r) => `<li style="margin:8px 0">${r}</li>`).join("") + "</ol>" : '<p style="color:var(--muted)">No weak areas to flag. Keep practising to stay sharp.</p>'}</div>
      <div class="panel"><h2>All topics</h2><div class="scroll"><table><thead><tr><th>Subject</th><th>Topic</th><th>Correct</th><th>Score</th></tr></thead><tbody>
        ${(d.topics || []).length ? d.topics.map((t) => `<tr><td>${esc(t.subject)}</td><td>${esc(t.topic === "General" ? "(no topic set)" : t.topic)}</td><td>${esc(t.correct)} / ${esc(t.total)}</td>
          <td><b style="color:${colorFor(Number(t.pct))}">${esc(t.pct)}%</b></td></tr>`).join("") : '<tr><td colspan="4">No topic data yet.</td></tr>'}</tbody></table></div></div>
      <div class="panel"><h2>Exam history</h2><div class="scroll"><table><thead><tr><th>Date</th><th>Examination</th><th>Score</th><th>Grade</th></tr></thead><tbody>
        ${[...h].reverse().map((x) => `<tr><td>${esc(fmtD(x.date))}</td><td>${esc(x.title)}</td><td>${esc(x.pct)}%</td><td>${esc(x.grade)}</td></tr>`).join("")}</tbody></table></div></div>`;

    line(document.getElementById(id + "a"), h.map((x) => fmtD(x.date)), pcts);
    hbar(document.getElementById(id + "b"), subj.map((s) => s.name), subj.map((s) => Number(s.pct)));
  }

  return { studentView, line, hbar, vbar, combo, colorFor, fmtD };
})();
