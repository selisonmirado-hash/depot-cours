(() => {
  const barre = document.querySelector('.barre-flottante');
  const bulle = barre.firstElementChild;
  bulle.id = 'bulle';
  bulle.tabIndex = 0;
  bulle.setAttribute('role', 'button');
  bulle.setAttribute('aria-label', 'Menu');

  const basculer = ouvert => {
    barre.classList.toggle('ouverte', ouvert);
    bulle.setAttribute('aria-expanded', ouvert);
    [...barre.children].slice(1).forEach(e => e.inert = !ouvert);
  };

  bulle.onclick = () => basculer(!barre.classList.contains('ouverte'));
  bulle.onkeydown = e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    bulle.click();
  };
  basculer(false);
})();
