let historique = [];
let conversation = 0; // change quand on efface

function bulleChat(role, texte) {
  const div = document.createElement('div');
  div.className = role === 'user'
    ? 'ml-8 rounded-2xl bg-primary p-3 text-primary-content whitespace-pre-wrap break-words'
    : 'rendu mr-4 overflow-x-auto rounded-2xl bg-base-200 px-3 py-1';
  $('chat-messages').append(div);
  if (role === 'user') div.textContent = texte;
  else rendre(div, texte);
  div.scrollIntoView({ block: 'nearest' });
  return div;
}

function ouvrirChat(oui) {
  $('chat').hidden = !oui;
  $('chat-ouvrir').hidden = oui;
  $('chat-ouvrir').setAttribute('aria-expanded', oui);
  if (oui) $('chat-texte').focus();
}

function viderChat() {
  conversation++;
  historique = [];
  $('chat-messages').replaceChildren();
  $('chat-envoi').reset();
  $('chat-bouton').disabled = false;
}

$('chat-ouvrir').onclick = () => ouvrirChat(true);
$('chat-fermer').onclick = () => ouvrirChat(false);
$('chat-nouveau').onclick = viderChat;
$('deconnexion').addEventListener('click', () => { viderChat(); ouvrirChat(false); });

$('chat-envoi').onsubmit = async e => {
  e.preventDefault();
  const texte = $('chat-texte').value.trim();
  if (!texte || $('chat-bouton').disabled) return;
  const numero = conversation;
  const messages = [...historique, { role: 'user', texte }];

  const question = bulleChat('user', texte);
  $('chat-texte').value = '';
  $('chat-bouton').disabled = true;
  signaler(null); // efface l’ancienne erreur
  const attente = bulleChat('model', '…');

  const { data, error } = await sb.functions.invoke('ia', { body: { mode: 'chat', messages } });
  const corps = error && await error.context?.json?.().catch(() => null);
  if (numero !== conversation) return;
  attente.remove();
  $('chat-bouton').disabled = false;

  if (error) {
    // la question revient dans le champ pour réessayer
    question.remove();
    $('chat-texte').value = texte;
    signaler(corps?.erreur || error.message);
    return;
  }
  historique = [...messages, { role: 'model', texte: data.texte }];
  bulleChat('model', data.texte);
};
