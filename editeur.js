let documentEnEdition = null;
let modifie = false;
let attente;

const apercu = () => rendre($('editeur-apercu'), $('editeur-texte').value);

function viderEditeur() {
  documentEnEdition = null;
  modifie = false;
  $('editeur-titre').value = '';
  $('editeur-texte').value = '';
  apercu();
}

const peutRemplacer = () => !modifie || confirm('Abandonner les changements non enregistrés ?');

async function modifierDocument(d) {
  if (!peutRemplacer()) return;
  const { data, error } = await fichiers().download(d.chemin);
  if (error) return signaler(error);
  documentEnEdition = d;
  modifie = false;
  $('editeur-matiere').value = d.matiere_id;
  $('editeur-titre').value = d.titre;
  $('editeur-texte').value = await data.text();
  apercu();
  fermer();
  montrer('editeur');
}

async function enregistrer() {
  const { data: { user } } = await sb.auth.getUser();
  const chemin = `${user.id}/${crypto.randomUUID()}.md`;
  const contenu = new Blob([$('editeur-texte').value], { type: 'text/markdown' });

  let { error } = await fichiers().upload(chemin, contenu);
  if (error) return signaler(error);

  const { data, error: erreur } = await sb.from('document').insert({
    matiere_id: $('editeur-matiere').value,
    titre: $('editeur-titre').value.trim(),
    chemin
  }).select().single();
  if (erreur) {
    await fichiers().remove([chemin]);
    return signaler(erreur);
  }

  // la nouvelle version est enregistrée : on retire l’ancienne
  const ancien = documentEnEdition;
  documentEnEdition = data;
  modifie = false;
  signaler('Document enregistré');
  if (ancien) {
    ({ error } = await sb.from('document').delete().eq('id', ancien.id));
    if (!error) ({ error } = await fichiers().remove([ancien.chemin]));
    if (error) signaler(error);
  }
  afficherDocuments();
}

$('edition').onsubmit = async e => {
  e.preventDefault();
  $('editeur-enregistrer').disabled = true;
  try {
    await enregistrer();
  } finally {
    $('editeur-enregistrer').disabled = false;
  }
};

$('editeur-texte').oninput = () => {
  modifie = true;
  clearTimeout(attente);
  attente = setTimeout(apercu, 300);
};

const modeles = {
  titre: ['## ', '', 'Titre'],
  gras: ['**', '**', 'texte'],
  formule: ['$', '$', 'x^2'],
  code: ['\n```js\n', '\n```\n', 'code']
};

document.querySelectorAll('[data-inserer]').forEach(b => b.onclick = () => {
  const zone = $('editeur-texte');
  const [avant, apres, defaut] = modeles[b.dataset.inserer];
  const debut = zone.selectionStart;
  const choix = zone.value.slice(debut, zone.selectionEnd) || defaut;
  zone.setRangeText(avant + choix + apres);
  zone.focus();
  zone.setSelectionRange(debut + avant.length, debut + avant.length + choix.length);
  zone.oninput();
});

$('editeur-nouveau').onclick = () => { if (peutRemplacer()) viderEditeur(); };
$('deconnexion').addEventListener('click', viderEditeur);

window.addEventListener('beforeunload', e => { if (modifie) e.preventDefault(); });
