function fermer() {
  $('lecteur').hidden = true;
  $('contenu').replaceChildren();
}

async function lire(d) {
  fermer();
  signaler(null);

  // lien temporaire (1 heure) vers le fichier privé
  const { data, error } = await fichiers().createSignedUrl(d.chemin, 3600);
  if (error) return signaler(error);

  const extension = d.chemin.split('.').pop();

  if (extension === 'md') {
    const { data: blob, error } = await fichiers().download(d.chemin);
    if (error) return signaler(error);
    const html = marked.parse(await blob.text());
    $('contenu').innerHTML = DOMPurify.sanitize(html);  // retire tout script
  } else if (extension === 'pdf') {
    const cadre = document.createElement('iframe');
    cadre.src = data.signedUrl;
    $('contenu').append(cadre);
  } else if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(extension)) {
    const image = document.createElement('img');
    image.src = data.signedUrl;
    $('contenu').append(image);
  } else {
    $('contenu').textContent = 'Pas d’aperçu pour ce type de fichier : utilise le lien ci-dessus.';
  }

  $('lecteur-titre').textContent = d.titre;
  $('lecteur-lien').href = data.signedUrl;
  $('lecteur').hidden = false;
  $('lecteur').scrollIntoView();
}

$('fermer').onclick = fermer;
$('deconnexion').addEventListener('click', fermer);