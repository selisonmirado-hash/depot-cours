async function afficherDevoirs() {
  const { data, error } = await sb.from('devoir')
    .select('*, matiere(nom)')
    .order('fait')
    .order('date_limite');
  if (error) return signaler(error);
  $('devoirs').replaceChildren(...data.map(ligneDevoir));
}

function joursRestants(date) {
  const aujourdhui = new Date().toLocaleDateString('en-CA');
  return (new Date(date) - new Date(aujourdhui)) / 86400000;
}

function echeance(d) {
  if (d.fait) return 'fait';
  const j = joursRestants(d.date_limite);
  if (j < 0) return `en retard de ${-j} j`;
  if (j === 0) return 'pour aujourd’hui';
  if (j === 1) return 'pour demain';
  return `dans ${j} j`;
}

function ligneDevoir(d) {
  const li = document.createElement('li');
  li.className = 'ligne-item';

  const case_ = document.createElement('input');
  case_.type = 'checkbox';
  case_.className = 'checkbox checkbox-secondary checkbox-sm rounded-md';
  case_.checked = d.fait;
  case_.onchange = async () => {
    const { error } = await sb.from('devoir').update({ fait: case_.checked }).eq('id', d.id);
    signaler(error);
    afficherDevoirs();
  };

  const badge = document.createElement('span');
  badge.className = 'badge badge-soft badge-primary badge-sm font-semibold';
  badge.textContent = d.matiere.nom;

  const texte = document.createElement('span');
  texte.className = 'mr-auto break-words text-sm';
  if (d.fait) texte.classList.add('line-through', 'text-base-content/50');
  else if (joursRestants(d.date_limite) < 0) texte.classList.add('font-semibold', 'text-error');
  texte.textContent = `${d.titre} · ${d.date_limite} (${echeance(d)})`;

  li.append(case_, badge, texte, bouton('Supprimer', async () => {
    if (!confirm('Supprimer ' + d.titre + ' ?')) return;
    const { error } = await sb.from('devoir').delete().eq('id', d.id);
    signaler(error);
    afficherDevoirs();
  }));
  return li;
}

$('ajout-devoir').onsubmit = async e => {
  e.preventDefault();
  const { error } = await sb.from('devoir').insert({
    matiere_id: $('devoir-matiere').value,
    titre: $('devoir-titre').value.trim(),
    date_limite: $('devoir-date').value
  });
  signaler(error);
  if (!error) $('devoir-titre').value = '';
  afficherDevoirs();
};