let noteEnEdition = null;

function extraireDateISO(note) {
  const brute = note.date_modif || note.created_at || note.date || '';
  return String(brute).slice(0, 10);
}

function rendreNotes(notes) {
  const liste = $('notes');
  if (!notes.length) {
    const vide = document.createElement('li');
    vide.className = 'py-4 text-center text-sm text-base-content/55';
    vide.textContent = 'Aucune note trouvée.';
    liste.replaceChildren(vide);
    return;
  }

  liste.replaceChildren(...notes.map(n => {
    const li = document.createElement('li');
    li.className = 'ligne-item flex-col items-stretch gap-2';

    const entete = document.createElement('div');
    entete.className = 'flex flex-wrap items-center gap-2';

    const badge = document.createElement('span');
    badge.className = 'badge badge-ghost badge-sm font-medium text-primary';
    badge.textContent = n.matiere?.nom || 'Sans matière';

    const date = extraireDateISO(n);
    const meta = document.createElement('span');
    meta.className = 'mr-auto text-xs text-base-content/55';
    meta.textContent = date ? new Date(date + 'T00:00:00').toLocaleDateString('fr-FR') : '';

    const texte = document.createElement('p');
    texte.className = 'whitespace-pre-wrap text-sm leading-relaxed text-base-content';
    texte.textContent = n.contenu;

    entete.append(
      badge,
      meta,
      bouton('Modifier', () => {
        noteEnEdition = n.id;
        $('note-matiere').value = n.matiere_id || '';
        $('contenu-note').value = n.contenu;
        $('contenu-note').focus();
      }),
      bouton('Supprimer', async () => {
        if (!confirm('Supprimer cette note ?')) return;
        const { error } = await sb.from('memo').delete().eq('id', n.id);
        signaler(error);
        if (!error && noteEnEdition === n.id) {
          noteEnEdition = null;
          $('ajout-note').reset();
        }
        afficherNotes();
      })
    );

    li.append(entete, texte);
    return li;
  }));
}

async function afficherNotes() {
  const { data, error } = await sb
    .from('memo')
    .select('*, matiere(nom)')
    .order('id', { ascending: false });

  if (error) return signaler(error);

  const matiereFiltre = $('filtre-note-matiere')?.value || '';
  const dateFiltre = $('filtre-note-date')?.value || '';

  const notesFiltrees = (data || []).filter(n => {
    const okMatiere =
      !matiereFiltre ||
      (matiereFiltre === '__sans__' && !n.matiere_id) ||
      String(n.matiere_id) === matiereFiltre;

    const okDate = !dateFiltre || extraireDateISO(n) === dateFiltre;
    return okMatiere && okDate;
  });

  rendreNotes(notesFiltrees);
}

$('ajout-note').onsubmit = async e => {
  e.preventDefault();
  const contenu = $('contenu-note').value.trim();
  const matiere_id = $('note-matiere').value || null;
  if (!contenu) return;

  const { data: { session } } = await sb.auth.getSession();
  const user_id = session?.user?.id;

  const payload = noteEnEdition
    ? { contenu, matiere_id, date_modif: new Date().toISOString() }
    : { contenu, matiere_id, user_id };

  const { error } = noteEnEdition
    ? await sb.from('memo').update(payload).eq('id', noteEnEdition)
    : await sb.from('memo').insert(payload);

  signaler(error);
  if (!error) {
    noteEnEdition = null;
    $('ajout-note').reset();
    afficherNotes();
  }
};

$('annuler-note').onclick = () => {
  noteEnEdition = null;
  $('ajout-note').reset();
};

$('filtre-note-matiere')?.addEventListener('change', afficherNotes);
$('filtre-note-date')?.addEventListener('change', afficherNotes);
$('reset-filtre-notes')?.addEventListener('click', () => {
  $('filtre-note-matiere').value = '';
  $('filtre-note-date').value = '';
  afficherNotes();
});