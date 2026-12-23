function montrer(nom) {
  document.querySelectorAll('[data-onglet]').forEach(s => s.hidden = s.dataset.onglet !== nom);
  document.querySelectorAll('nav button').forEach(b => {
    const actif = b.dataset.vers === nom;
    b.className = actif
      ? 'btn justify-start whitespace-nowrap rounded-xl border-0 bg-base-100 font-bold text-primary shadow-md shadow-black/10'
      : 'btn btn-ghost justify-start whitespace-nowrap rounded-xl font-medium text-primary-content/85 transition hover:bg-white/12 hover:text-white';
  });
  if (nom === 'accueil') afficherTableau();
}

const compter = table => sb.from(table).select('*', { count: 'exact', head: true });

function elementListe(...contenu) {
  const li = document.createElement('li');
  li.className = 'ligne-item';
  li.append(...contenu);
  return li;
}

function creerBadgeMatiere(nom) {
  const span = document.createElement('span');
  span.className = 'badge badge-soft badge-primary badge-sm font-semibold';
  span.textContent = nom;
  return span;
}

async function afficherTableau() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return;

  const reponses = await Promise.all([
    compter('matiere'),
    compter('document'),
    compter('memo'),
    compter('devoir').eq('fait', false),
    sb.from('devoir').select('*, matiere(nom)').eq('fait', false).order('date_limite').limit(5),
    sb.from('document').select('*, matiere(nom)').order('date_ajout', { ascending: false }).limit(5)
  ]);
  const echec = reponses.find(r => r.error);
  if (echec) return signaler(echec.error);
  const [matieres, documents, memos, aFaire, urgents, recents] = reponses;

  const compteurs = [
    ['matieres', matieres.count, 'Matières'],
    ['documents', documents.count, 'Documents'],
    ['notes', memos.count, 'Notes'],
    ['devoirs', aFaire.count, 'Devoirs à faire']
  ];
  $('compteurs').replaceChildren(...compteurs.map(([onglet, total, libelle]) => {
    const carte = document.createElement('button');
    carte.type = 'button';
    carte.className = 'group relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-[#1d2d6e] p-4 text-left text-primary-content shadow-sm ring-1 ring-primary/10 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/20';
    const barre = document.createElement('span');
    barre.className = 'absolute inset-x-0 top-0 h-1 bg-secondary';
    const nombre = document.createElement('div');
    nombre.className = 'mt-1 text-3xl font-extrabold tracking-tight tabular-nums';
    nombre.textContent = total;
    const titre = document.createElement('div');
    titre.className = 'mt-0.5 text-xs font-medium text-primary-content/80';
    titre.textContent = libelle;
    carte.append(barre, nombre, titre);
    carte.onclick = () => montrer(onglet);
    return carte;
  }));

  $('urgents').replaceChildren(...urgents.data.map(d => {
    const texte = document.createElement('span');
    texte.className = 'mr-auto break-words text-sm';
    texte.textContent = `${d.titre} · ${echeance(d)}`;
    const li = elementListe(creerBadgeMatiere(d.matiere.nom), texte);
    if (joursRestants(d.date_limite) < 0) texte.classList.add('font-semibold', 'text-error');
    return li;
  }));
  if (!urgents.data.length) {
    const vide = document.createElement('li');
    vide.className = 'py-4 text-sm text-base-content/55';
    vide.textContent = 'Rien à faire';
    $('urgents').replaceChildren(vide);
  }

  $('recents').replaceChildren(...recents.data.map(d => {
    const titre = document.createElement('span');
    titre.className = 'mr-auto break-words text-sm font-medium';
    titre.textContent = d.titre;
    return elementListe(
      creerBadgeMatiere(d.matiere.nom),
      titre,
      bouton('Lire', () => { montrer('documents'); lire(d); })
    );
  }));
  if (!recents.data.length) {
    const vide = document.createElement('li');
    vide.className = 'py-4 text-sm text-base-content/55';
    vide.textContent = 'Aucun document.';
    $('recents').replaceChildren(vide);
  }
}

document.querySelectorAll('nav button').forEach(b => b.onclick = () => montrer(b.dataset.vers));

let utilisateur = null;
sb.auth.onAuthStateChange((evenement, session) => {
  const id = session?.user.id ?? null;
  if (id === utilisateur) return;
  utilisateur = id;
  $('compteurs').replaceChildren();
  $('urgents').replaceChildren();
  $('recents').replaceChildren();
  setTimeout(() => montrer('accueil'));
});