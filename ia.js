let documentLu = null;
let reponseIA = null;
let demande = 0; // pour ignorer une réponse arrivée trop tard

function bloquerIA(oui) {
  document.querySelectorAll('#ia button').forEach(b => b.disabled = oui);
}

function viderIA() {
  demande++;
  documentLu = null;
  reponseIA = null;
  $('ia').hidden = true;
  $('ia-etat').textContent = '';
  $('ia-reponse').replaceChildren();
  $('ia-reponse').hidden = true;
  $('ia-enregistrer').hidden = true;
  $('ia-question').reset();
  bloquerIA(false);
}

function preparerIA(d) {
  documentLu = d;
  $('ia').hidden = !['md', 'pdf'].includes(typeDe(d));
}

async function demanderIA(mode, question) {
  const numero = ++demande;
  const d = documentLu;
  bloquerIA(true);
  $('ia-etat').textContent = 'L’IA lit le document…';
  $('ia-reponse').hidden = true;
  $('ia-enregistrer').hidden = true;

  const { data, error } = await sb.functions.invoke('ia', { body: { id: d.id, mode, question } });
  let message = null;
  if (error) {
    const corps = await error.context?.json?.().catch(() => null);
    message = corps?.erreur || error.message;
  }
  if (numero !== demande) return;
  bloquerIA(false);
  $('ia-etat').textContent = message || '';
  if (message) return;

  const noms = { resume: 'Résumé', fiche: 'Fiche', question: 'Question' };
  reponseIA = {
    matiere_id: d.matiere_id,
    titre: `${noms[mode]} : ${d.titre}`,
    texte: mode === 'question' ? `**${question}**\n\n${data.texte}` : data.texte
  };
  $('ia-reponse').hidden = false;
  rendre($('ia-reponse'), reponseIA.texte);
  $('ia-enregistrer').hidden = false;
}

document.querySelectorAll('[data-ia]').forEach(b => b.onclick = () => demanderIA(b.dataset.ia));

$('ia-question').onsubmit = e => {
  e.preventDefault();
  const question = $('question').value.trim();
  if (question) demanderIA('question', question);
};

$('ia-enregistrer').onclick = async () => {
  const { matiere_id, titre, texte } = reponseIA;
  $('ia-enregistrer').disabled = true;
  const { data: { user } } = await sb.auth.getUser();
  const chemin = `${user.id}/${crypto.randomUUID()}.md`;

  let { error } = await fichiers().upload(chemin, new Blob([texte], { type: 'text/markdown' }));
  if (!error) {
    ({ error } = await sb.from('document').insert({ matiere_id, titre, chemin }));
    if (error) await fichiers().remove([chemin]);
  }
  if (error) {
    $('ia-enregistrer').disabled = false;
    return signaler(error);
  }
  $('ia-enregistrer').hidden = true;
  $('ia-enregistrer').disabled = false;
  signaler('Document enregistré');
  afficherDocuments();
};
