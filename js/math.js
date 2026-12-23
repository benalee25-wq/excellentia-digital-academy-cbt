// Renders maths written in LaTeX inside questions, options and explanations (KaTeX).
// Teachers write:  $x^2 + 3x = 10$   or   \(x^2\)   (inline)    $$\frac{a}{b}$$  or  \[ ... \]  (display)
window.mathify = function (el) {
  try {
    if (!el || !window.renderMathInElement) return;
    window.renderMathInElement(el, {
      delimiters: [{ left: "$$", right: "$$", display: true }, { left: "\\[", right: "\\]", display: true },
                   { left: "\\(", right: "\\)", display: false }, { left: "$", right: "$", display: false }],
      throwOnError: false, ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code"],
    });
  } catch (e) { /* plain text stays readable if rendering fails */ }
};
