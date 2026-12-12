/**
 * Correo ofuscado: el HTML solo trae la dirección invertida y en base64 (data-mail).
 * Al cargar se arma el enlace mailto: y se muestra la dirección. Sin JS, el botón no lleva
 * a ningún correo y un <noscript> sugiere LinkedIn.
 */
export function initContact(): void {
  document.querySelectorAll<HTMLAnchorElement>('a[data-mail]').forEach((link) => {
    try {
      const address = atob(link.dataset.mail ?? '').split('').reverse().join('');
      if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(address)) return;
      link.href = `mailto:${address}`;
      link.removeAttribute('aria-disabled');
      const text = link.querySelector<HTMLElement>('[data-mail-text]');
      if (text) text.textContent = address;
    } catch {
      /* data-mail inválido: el botón se queda sin enlace */
    }
  });
}
