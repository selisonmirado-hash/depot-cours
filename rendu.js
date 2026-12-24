// Affiche du Markdown avec formules ($...$) et code coloré
let fileFormules = Promise.resolve();

const echapper = t => t.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

function rendre(zone, texte) {
  // on met les formules de côté pour que marked ne les abîme pas
  const formules = [];
  const motif = /(```[\s\S]*?(?:```|$)|`[^`\n]*`)|(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\s)(?:\\.|[^$\\\n])+?(?<!\s)\$)/g;
  const protege = texte.replace(motif, (tout, code) =>
    code ?? `FORMULE${formules.push(tout) - 1}FIN`);

  const html = DOMPurify.sanitize(marked.parse(protege))  // retire tout script
    .replace(/FORMULE(\d+)FIN/g, (tout, i) => i in formules ? echapper(formules[i]) : tout);

  window.MathJax?.typesetClear?.([zone]);
  zone.innerHTML = html;
  zone.querySelectorAll('pre code').forEach(bloc => window.hljs?.highlightElement(bloc));
  if (window.MathJax?.typesetPromise) {
    fileFormules = fileFormules.then(() => MathJax.typesetPromise([zone])).catch(() => {});
  }
}
