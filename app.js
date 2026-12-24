const sb = supabase.createClient(SUPABASE_URL, SUPABASE_CLE);
const $ = id => document.getElementById(id);

let modeAuth = 'connexion';

function signaler(error) {
  const el = $('message');
  el.className = 'toast toast-top toast-center z-[60] empty:hidden';
  if (!error) {
    el.replaceChildren();
    return;
  }
  const texte = typeof error === 'string' ? error : error.message;
  const estSucces =
    texte === 'Document envoyé' || texte === 'Document enregistré' ||
    texte === 'Compte créé. Vérifie ta boîte mail pour confirmer l’adresse.';
  const boite = document.createElement('div');
  boite.className = `alert ${estSucces ? 'alert-success' : 'alert-error'} text-sm font-medium shadow-lg ring-1 ring-black/5`;
  boite.textContent = texte;
  el.replaceChildren(boite);
}

function definirModeAuth(mode) {
  modeAuth = mode;
  const estInscription = mode === 'inscription';

  const ongletConnexion = $('onglet-connexion');
  const ongletInscription = $('onglet-inscription');
  const valider = $('valider-auth');
  const champMdp = $('motdepasse');

  if (ongletConnexion && ongletInscription) {
    ongletConnexion.setAttribute('aria-selected', String(!estInscription));
    ongletInscription.setAttribute('aria-selected', String(estInscription));

    ongletConnexion.classList.toggle('btn-primary', !estInscription);
    ongletConnexion.classList.toggle('btn-ghost', estInscription);

    ongletInscription.classList.toggle('btn-primary', estInscription);
    ongletInscription.classList.toggle('btn-ghost', !estInscription);
  }

  if (champMdp) {
    champMdp.autocomplete = estInscription ? 'new-password' : 'current-password';
  }

  if (valider) {
    valider.textContent = estInscription ? 'Créer un compte' : 'Se connecter';
  }

  signaler(null);
}

function reinitialiserMotDePasse() {
  const champ = $('motdepasse');
  const btn = $('voir-mdp');
  if (!champ || !btn) return;
  champ.type = 'password';
  btn.setAttribute('aria-pressed', 'false');
  btn.setAttribute('aria-label', 'Afficher le mot de passe');
  btn.classList.remove('text-primary');
  $('icone-oeil').innerHTML = '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" /><circle cx="12" cy="12" r="3" />';
}

async function afficher() {
  const { data: { session } } = await sb.auth.getSession();
  $('connexion').hidden = !!session;
  $('appli').hidden = !session;
  $('liste').replaceChildren();
  $('documents').replaceChildren();
  $('notes').replaceChildren();
  $('devoirs').replaceChildren();
  if (!session) return;

  const { data, error } = await sb.from('matiere').select().order('nom');
  if (error) return signaler(error);
  $('liste').replaceChildren(...data.map(ligne));
  $('matiere').replaceChildren(...data.map(m => new Option(m.nom, m.id)));
  afficherDocuments();

  const matiereEditeur = $('editeur-matiere').value;
  $('editeur-matiere').replaceChildren(...data.map(m => new Option(m.nom, m.id)));
  if (data.some(m => String(m.id) === matiereEditeur)) $('editeur-matiere').value = matiereEditeur;

  const choix = $('note-matiere').value;
  $('note-matiere').replaceChildren(
    new Option('Sans matière', ''),
    ...data.map(m => new Option(m.nom, m.id))
  );
  $('note-matiere').value = data.some(m => String(m.id) === choix) ? choix : '';

  const filtreMatiere = $('filtre-note-matiere').value;
  $('filtre-note-matiere').replaceChildren(
    new Option('Toutes les matières', ''),
    new Option('Sans matière', '__sans__'),
    ...data.map(m => new Option(m.nom, m.id))
  );
  $('filtre-note-matiere').value =
    filtreMatiere === '__sans__' || data.some(m => String(m.id) === filtreMatiere)
      ? filtreMatiere
      : '';

  afficherNotes();

  const avant = $('devoir-matiere').value;
  $('devoir-matiere').replaceChildren(...data.map(m => new Option(m.nom, m.id)));
  if (data.some(m => String(m.id) === avant)) $('devoir-matiere').value = avant;
  afficherDevoirs();
}

function bouton(texte, action) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = texte;
  if (texte === 'Supprimer') {
    b.className = 'btn-plat bg-error/12 text-error hover:bg-error/20';
  } else if (texte === 'Lire') {
    b.className = 'btn-plat bg-primary/12 text-primary hover:bg-primary/20';
  } else {
    b.className = 'btn-plat bg-base-200 text-base-content hover:bg-base-300';
  }
  b.onclick = action;
  return b;
}

function ligne(m) {
  const li = document.createElement('li');
  li.className = 'ligne-item';

  const nom = document.createElement('span');
  nom.className = 'mr-auto font-medium text-base-content';
  nom.textContent = m.nom;

  li.append(
    nom,
    bouton('Renommer', async () => {
      const nouveauNom = prompt('Nouveau nom', m.nom)?.trim();
      if (!nouveauNom) return;
      const { error } = await sb.from('matiere').update({ nom: nouveauNom }).eq('id', m.id);
      signaler(error);
      afficher();
    }),
    bouton('Supprimer', async () => {
      if (!confirm('Supprimer ' + m.nom + ' ?')) return;
      const { error } = await sb.from('matiere').delete().eq('id', m.id);
      signaler(error);
      afficher();
    })
  );
  return li;
}

$('onglet-connexion').onclick = () => definirModeAuth('connexion');
$('onglet-inscription').onclick = () => definirModeAuth('inscription');

$('voir-mdp').onclick = () => {
  const champ = $('motdepasse');
  const visible = champ.type === 'password';
  champ.type = visible ? 'text' : 'password';

  const btn = $('voir-mdp');
  btn.setAttribute('aria-pressed', String(visible));
  btn.setAttribute('aria-label', visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
  btn.classList.toggle('text-primary', visible);

  $('icone-oeil').innerHTML = visible
    ? '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" /><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" /><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" /><path d="m2 2 20 20" />'
    : '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" /><circle cx="12" cy="12" r="3" />';
};

$('connexion').onsubmit = async e => {
  e.preventDefault();
  const email = $('email').value.trim();
  const password = $('motdepasse').value;
  const btnValider = $('valider-auth');
  if (btnValider) btnValider.disabled = true;

  try {
    if (modeAuth === 'inscription') {
      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin + window.location.pathname
        }
      });
      if (error) {
        signaler(error);
        return;
      }

      if (!data.session) {
        reinitialiserMotDePasse();
        definirModeAuth('connexion');
        signaler('Compte créé. Vérifie ta boîte mail pour confirmer l’adresse.');
        return;
      }

      signaler(null);
      reinitialiserMotDePasse();
      await afficher();
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      signaler(error);
      if (!error) reinitialiserMotDePasse();
      await afficher();
    }
  } finally {
    if (btnValider) btnValider.disabled = false;
  }
};

$('ajout').onsubmit = async e => {
  e.preventDefault();
  const nom = $('nom').value.trim();
  if (!nom) return;
  const { error } = await sb.from('matiere').insert({ nom });
  signaler(error);
  if (!error) $('nom').value = '';
  afficher();
};

$('deconnexion').onclick = async () => {
  await sb.auth.signOut();
  reinitialiserMotDePasse();
  definirModeAuth('connexion');
  signaler(null);
  afficher();
};

document.addEventListener('DOMContentLoaded', () => {
  definirModeAuth('connexion');
  afficher();
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}