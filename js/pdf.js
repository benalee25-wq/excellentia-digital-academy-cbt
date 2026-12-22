// PDF reports for Excellentia CBT. Needs jsPDF (loaded before this file).
window.PDF = (function () {
  const NAVY = [10, 26, 63], ROYAL = [29, 78, 216], CYAN = [34, 211, 238], GREY = [91, 103, 133], LIGHT = [244, 247, 252], INK = [30, 30, 40];
  const clean = (s) => String(s ?? "").replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "?");   // built-in PDF fonts are Latin-1 only
  const fname = (s) => clean(s).replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "report";
  const fmtDate = (x) => (x ? new Date(x).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "-");
  const fmtDur = (sec) => `${Math.floor((sec || 0) / 60)} min ${(sec || 0) % 60} s`;
  const verifyUrl = () => location.href.replace(/[?#].*$/, "").replace(/[^/]*$/, "") + "verify.html";

  function newDoc() {
    if (!window.jspdf) throw new Error("The PDF library could not load. Check your connection and try again.");
    return new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
  }
  function header(d, title) {
    d.setFillColor(...NAVY); d.rect(0, 0, 210, 28, "F");
    d.setFillColor(...CYAN); d.rect(0, 28, 210, 1.2, "F");
    d.setTextColor(255, 255, 255); d.setFont("helvetica", "bold"); d.setFontSize(18); d.text("EXCELLENTIA CBT", 14, 14);
    d.setFont("helvetica", "normal"); d.setFontSize(9); d.setTextColor(...CYAN); d.text("Practice. Prepare. Perform.", 14, 21);
    d.setTextColor(255, 255, 255); d.setFont("helvetica", "bold"); d.setFontSize(12); d.text(title, 196, 15, { align: "right" });
  }
  function footers(d, text) {
    const n = d.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      d.setPage(i); d.setFontSize(8); d.setFont("helvetica", "normal"); d.setTextColor(...GREY);
      d.text(clean(text), 14, 289); d.text(`Page ${i} of ${n}`, 196, 289, { align: "right" });
    }
  }

  /* ---------------- student result slip ---------------- */
  function resultSlip(x) {
    const d = newDoc(); header(d, "Examination Result Slip");
    let y = 42;
    d.setTextColor(...NAVY); d.setFont("helvetica", "bold"); d.setFontSize(15); d.text(clean(x.exam), 14, y, { maxWidth: 182 }); y += 9;
    d.setFontSize(10);
    [["Candidate", x.candidate], ["Institution", x.institution || "Independent candidate"], ["Category", x.category || "-"],
     ["Date submitted", fmtDate(x.date)], ["Time used", fmtDur(x.timeUsed)]].forEach(([k, v]) => {
      d.setFont("helvetica", "normal"); d.setTextColor(...GREY); d.text(k, 14, y);
      d.setFont("helvetica", "bold"); d.setTextColor(...INK); d.text(clean(v), 52, y); y += 6.5;
    });
    y += 4;
    d.setFillColor(...LIGHT); d.roundedRect(14, y, 182, 36, 3, 3, "F");
    d.setTextColor(...ROYAL); d.setFont("helvetica", "bold"); d.setFontSize(32); d.text(`${Number(x.percentage).toFixed(1)}%`, 22, y + 21);
    d.setFontSize(9); d.setTextColor(...GREY); d.setFont("helvetica", "normal"); d.text("PERCENTAGE", 22, y + 29);
    d.setTextColor(...INK); d.setFont("helvetica", "bold"); d.setFontSize(16); d.text(`${x.totalMarks} / ${x.possible}`, 92, y + 19);
    d.setFontSize(9); d.setTextColor(...GREY); d.setFont("helvetica", "normal"); d.text("TOTAL MARKS", 92, y + 27);
    d.setFillColor(...NAVY); d.roundedRect(150, y + 6, 38, 24, 3, 3, "F");
    d.setTextColor(...CYAN); d.setFontSize(8); d.setFont("helvetica", "bold"); d.text("GRADE", 169, y + 12, { align: "center" });
    d.setTextColor(255, 255, 255); d.setFontSize(22); d.text(clean(x.grade), 169, y + 25, { align: "center" });
    y += 46;

    const st = [["Questions", x.total], ["Attempted", x.attempted], ["Correct", x.correct], ["Incorrect", x.incorrect], ["Unanswered", x.unanswered]];
    st.forEach(([k, v], i) => {
      const bx = 14 + i * 36.8;
      d.setDrawColor(221, 228, 242); d.setFillColor(255, 255, 255); d.roundedRect(bx, y, 34, 18, 2, 2, "FD");
      d.setTextColor(...ROYAL); d.setFont("helvetica", "bold"); d.setFontSize(14); d.text(String(v), bx + 17, y + 9, { align: "center" });
      d.setTextColor(...GREY); d.setFont("helvetica", "normal"); d.setFontSize(8); d.text(k, bx + 17, y + 15, { align: "center" });
    });
    y += 28;

    d.setTextColor(...NAVY); d.setFont("helvetica", "bold"); d.setFontSize(12); d.text("Subject performance", 14, y); y += 5;
    d.setFillColor(...NAVY); d.rect(14, y, 182, 8, "F");
    d.setTextColor(255, 255, 255); d.setFontSize(9); d.text("Subject", 17, y + 5.4); d.text("Questions", 120, y + 5.4, { align: "right" });
    d.text("Correct", 150, y + 5.4, { align: "right" }); d.text("Score", 192, y + 5.4, { align: "right" }); y += 8;
    (x.subjects || []).forEach((s, i) => {
      if (y > 262) { d.addPage(); header(d, "Examination Result Slip"); y = 40; }
      if (i % 2 === 0) { d.setFillColor(...LIGHT); d.rect(14, y, 182, 7.5, "F"); }
      d.setTextColor(...INK); d.setFont("helvetica", "normal"); d.setFontSize(9.5);
      d.text(clean(s.name), 17, y + 5.2); d.text(String(s.total), 120, y + 5.2, { align: "right" });
      d.text(String(s.correct), 150, y + 5.2, { align: "right" }); d.text(String(s.score), 192, y + 5.2, { align: "right" }); y += 7.5;
    });

    y = Math.max(y + 12, 250); if (y > 272) { d.addPage(); header(d, "Examination Result Slip"); y = 60; }
    d.setDrawColor(221, 228, 242); d.line(14, y, 196, y); y += 6;
    d.setTextColor(...GREY); d.setFont("helvetica", "normal"); d.setFontSize(8.5);
    d.text(`Verification code: ${clean(x.code)}`, 14, y); d.text(`Verify this slip at: ${verifyUrl()}`, 14, y + 5);
    footers(d, `Computer-generated on ${fmtDate(new Date())}. No signature required.`);
    d.save(`Result-${fname(x.candidate)}-${fname(x.exam)}.pdf`);
  }

  /* ---------------- class / exam result sheet ---------------- */
  function classReport(x) {
    const d = newDoc(); header(d, "Examination Result Sheet");
    let y = 42;
    d.setTextColor(...NAVY); d.setFont("helvetica", "bold"); d.setFontSize(15); d.text(clean(x.exam), 14, y, { maxWidth: 182 }); y += 7;
    d.setFont("helvetica", "normal"); d.setFontSize(9.5); d.setTextColor(...GREY);
    d.text(`${clean(x.institution || "Platform examination")}  |  Generated ${fmtDate(new Date())}`, 14, y); y += 8;

    const s = x.summary || {};
    [["Candidates", s.total], ["Average", `${s.avg}%`], ["Highest", `${s.max}%`], ["Lowest", `${s.min}%`], [`Pass rate (${s.pass_mark}%+)`, `${s.pass_rate}%`]].forEach(([k, v], i) => {
      const bx = 14 + i * 36.8;
      d.setDrawColor(221, 228, 242); d.setFillColor(...LIGHT); d.roundedRect(bx, y, 34, 17, 2, 2, "FD");
      d.setTextColor(...ROYAL); d.setFont("helvetica", "bold"); d.setFontSize(13); d.text(String(v ?? "-"), bx + 17, y + 8, { align: "center" });
      d.setTextColor(...GREY); d.setFont("helvetica", "normal"); d.setFontSize(7.5); d.text(k, bx + 17, y + 14, { align: "center" });
    });
    y += 24;
    const gr = s.grades || {};
    d.setTextColor(...INK); d.setFontSize(9); d.setFont("helvetica", "bold"); d.text("Grades:", 14, y);
    d.setFont("helvetica", "normal"); d.text(["A", "B", "C", "D", "E", "F"].map((g) => `${g}: ${gr[g] || 0}`).join("    "), 30, y); y += 8;

    const head = () => {
      d.setFillColor(...NAVY); d.rect(14, y, 182, 8, "F"); d.setTextColor(255, 255, 255); d.setFont("helvetica", "bold"); d.setFontSize(9);
      d.text("No", 17, y + 5.4); d.text("Candidate", 28, y + 5.4); d.text("Marks", 128, y + 5.4, { align: "right" });
      d.text("%", 148, y + 5.4, { align: "right" }); d.text("Grade", 164, y + 5.4, { align: "center" }); d.text("Time", 192, y + 5.4, { align: "right" }); y += 8;
    };
    head();
    (x.rows || []).forEach((r, i) => {
      if (y > 278) { d.addPage(); header(d, "Examination Result Sheet"); y = 38; head(); }
      if (i % 2 === 0) { d.setFillColor(...LIGHT); d.rect(14, y, 182, 7, "F"); }
      d.setTextColor(...INK); d.setFont("helvetica", "normal"); d.setFontSize(9);
      d.text(String(i + 1), 17, y + 4.9); d.text(clean(r.name).slice(0, 48), 28, y + 4.9); d.text(String(r.marks), 128, y + 4.9, { align: "right" });
      d.text(Number(r.pct).toFixed(1), 148, y + 4.9, { align: "right" }); d.text(clean(r.grade), 164, y + 4.9, { align: "center" });
      d.text(`${Math.round((r.time || 0) / 60)} min`, 192, y + 4.9, { align: "right" }); y += 7;
    });
    footers(d, "Computer-generated result sheet. Confidential: for examiners and administrators only.");
    d.save(`Result-sheet-${fname(x.exam)}.pdf`);
  }

  /* ---------------- generic analytics report ----------------
     x = { title, scope, filters, kpis:[[label,value]], sections:[{ title, cols:[{h,w,a}], rows:[[...]] }] }  (col widths sum to 182) */
  function report(x) {
    const d = newDoc(); header(d, x.title || "Analytics Report");
    let y = 42;
    d.setTextColor(...NAVY); d.setFont("helvetica", "bold"); d.setFontSize(15); d.text(clean(x.scope), 14, y, { maxWidth: 182 }); y += 7;
    d.setFont("helvetica", "normal"); d.setFontSize(9); d.setTextColor(...GREY);
    const fl = d.splitTextToSize(clean(x.filters || ""), 182); d.text(fl, 14, y); y += fl.length * 4.2 + 4;

    (x.kpis || []).forEach(([k, v], i) => {
      const col = i % 5, bx = 14 + col * 36.8; if (i > 0 && col === 0) y += 20;
      d.setDrawColor(221, 228, 242); d.setFillColor(...LIGHT); d.roundedRect(bx, y, 34, 17, 2, 2, "FD");
      d.setTextColor(...ROYAL); d.setFont("helvetica", "bold"); d.setFontSize(13); d.text(clean(v), bx + 17, y + 8, { align: "center" });
      d.setTextColor(...GREY); d.setFont("helvetica", "normal"); d.setFontSize(7.5); d.text(clean(k), bx + 17, y + 14, { align: "center", maxWidth: 32 });
    });
    y += 26;

    (x.sections || []).forEach((sec) => {
      if (!sec.rows.length) return;
      const drawHead = () => {
        d.setFillColor(...NAVY); d.rect(14, y, 182, 7.5, "F"); d.setTextColor(255, 255, 255); d.setFont("helvetica", "bold"); d.setFontSize(8.5);
        let cx = 14; sec.cols.forEach((c) => { d.text(clean(c.h), c.a === "r" ? cx + c.w - 2 : cx + 2, y + 5.2, { align: c.a === "r" ? "right" : "left" }); cx += c.w; }); y += 7.5;
      };
      if (y > 245) { d.addPage(); header(d, x.title || "Analytics Report"); y = 40; }
      d.setTextColor(...NAVY); d.setFont("helvetica", "bold"); d.setFontSize(11.5); d.text(clean(sec.title), 14, y); y += 4; drawHead();
      sec.rows.forEach((r, i) => {
        if (y > 278) { d.addPage(); header(d, x.title || "Analytics Report"); y = 38; drawHead(); }
        if (i % 2 === 0) { d.setFillColor(...LIGHT); d.rect(14, y, 182, 6.8, "F"); }
        d.setTextColor(...INK); d.setFont("helvetica", "normal"); d.setFontSize(8.5);
        let cx = 14; sec.cols.forEach((c, j) => { const t = clean(r[j]).slice(0, Math.floor(c.w * 0.62)); d.text(t, c.a === "r" ? cx + c.w - 2 : cx + 2, y + 4.7, { align: c.a === "r" ? "right" : "left" }); cx += c.w; }); y += 6.8;
      });
      y += 8;
    });
    footers(d, `Computer-generated on ${fmtDate(new Date())}. Confidential: for authorised staff only.`);
    d.save(`Report-${fname(x.scope)}.pdf`);
  }

  return { resultSlip, classReport, report };
})();
