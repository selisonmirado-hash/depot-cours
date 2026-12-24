const fichiers = () => sb.storage.from('documents');
let tousLesDocuments = [];

const typeDe = d => d.chemin.split('.').pop();
const simplifier = t => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, '');

function badgeMatiere(nom) {
  const span = document.createElement('span');
  span.className = 'badge badge-soft badge-primary badge-sm font-semibold';
  span.textContent = nom;
  return span;
}

async function afficherDocuments() {
  const { data, error } = await sb.from('document')
    .select('*, matiere(nom)')
    .order('date_ajout', { ascending: false });
  if (error) return signaler(error);
  tousLesDocuments = data;
  remplir('filtre-matiere', 'Toutes les matières', data.map(d => d.matiere.nom));
  remplir('filtre-type', 'Tous les types', data.map(typeDe));
  filtrer();
}

function remplir(id, libelle, valeurs) {
  const liste = $(id);
  const choix = liste.value;
  const uniques = [...new Set(valeurs)].sort();
  liste.replaceChildren(new Option(libelle, ''), ...uniques.map(v => new Option(v, v)));
  liste.value = uniques.includes(choix) ? choix : '';
}

function filtrer() {
  const texte = simplifier($('recherche').value.trim());
  const matiere = $('filtre-matiere').value;
  const type = $('filtre-type').value;
  const resultat = tousLesDocuments.filter(d =>
    simplifier(d.titre).includes(texte) &&
    (!matiere || d.matiere.nom === matiere) &&
    (!type || typeDe(d) === type));

  if (resultat.length) {
    $('documents').replaceChildren(...resultat.map(ligneDocument));
  } else {
    const vide = document.createElement('li');
    vide.className = 'py-6 text-center text-sm text-base-content/55';
    vide.textContent = 'Aucun document trouvé.';
    $('documents').replaceChildren(vide);
  }
}

$('recherche').oninput = filtrer;
$('filtre-matiere').onchange = filtrer;
$('filtre-type').onchange = filtrer;

function ligneDocument(d) {
  const li = document.createElement('li');
  li.className = 'ligne-item';

  const titre = document.createElement('span');
  titre.className = 'mr-auto break-words text-sm font-medium';
  titre.textContent = d.titre;

  const ext = document.createElement('span');
  ext.className = 'badge badge-ghost badge-xs uppercase tracking-wider text-base-content/60';
  ext.textContent = typeDe(d);

  li.append(
    badgeMatiere(d.matiere.nom),
    titre,
    ext,
    bouton('Lire', () => lire(d)),
    ...(typeDe(d) === 'md' ? [bouton('Modifier', () => modifierDocument(d))] : []),
    bouton('Supprimer', () => supprimer(d))
  );
  return li;
}

async function supprimer(d) {
  if (!confirm('Supprimer ' + d.titre + ' ?')) return;
  let { error } = await fichiers().remove([d.chemin]);
  if (!error) ({ error } = await sb.from('document').delete().eq('id', d.id));
  signaler(error);
  if (!error) fermer();
  afficherDocuments();
}

$('envoi').onsubmit = async e => {
  e.preventDefault();
  signaler('Envoi en cours…');
  const fichier = $('fichier').files[0];
  const { data: { user } } = await sb.auth.getUser();
  const extension = fichier.name.split('.').pop().toLowerCase();
  const chemin = `${user.id}/${crypto.randomUUID()}.${extension}`;

  let { error } = await fichiers().upload(chemin, fichier);
  if (error) return signaler(error);

  ({ error } = await sb.from('document').insert({
    matiere_id: $('matiere').value,
    titre: $('titre').value.trim(),
    chemin
  }));
  if (error) {
    await fichiers().remove([chemin]);
    return signaler(error);
  }
  signaler('Document envoyé');
  e.target.reset();
  afficherDocuments();
};