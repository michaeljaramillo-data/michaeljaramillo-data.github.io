import es from '../i18n/es.json';
import en from '../i18n/en.json';

export type Lang = 'es' | 'en';
const dictionaries: Record<Lang, unknown> = { es, en };

function lookup(lang: Lang, path: string): string | undefined {
  let node: unknown = dictionaries[lang];
  for (const key of path.split('.')) {
    if (node && typeof node === 'object' && key in node) {
      node = (node as Record<string, unknown>)[key];
    } else {
      return undefined;
    }
  }
  return typeof node === 'string' ? node : undefined;
}

export function currentLang(): Lang {
  return document.documentElement.dataset.lang === 'en' ? 'en' : 'es';
}

/** Aplica el idioma a todo el documento. Solo usa textContent/setAttribute (sin HTML). */
export function applyLang(lang: Lang): void {
  const root = document.documentElement;
  root.lang = lang;
  root.dataset.lang = lang;

  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const value = lookup(lang, el.dataset.i18n ?? '');
    if (value !== undefined) el.textContent = value;
  });

  // data-i18n-attr="aria-label:nav.label;title:otra.clave"
  document.querySelectorAll<HTMLElement>('[data-i18n-attr]').forEach((el) => {
    for (const pair of (el.dataset.i18nAttr ?? '').split(';')) {
      const [attr, path] = pair.split(':');
      if (!attr || !path) continue;
      const value = lookup(lang, path);
      if (value !== undefined) el.setAttribute(attr, value);
    }
  });

  const description = lookup(lang, 'meta.description');
  if (description) document.querySelector('meta[name="description"]')?.setAttribute('content', description);

  root.classList.remove('i18n-pending');
}

export function initLangToggle(onChange?: (lang: Lang) => void): void {
  applyLang(currentLang());

  document.querySelectorAll<HTMLButtonElement>('[data-lang-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next: Lang = currentLang() === 'es' ? 'en' : 'es';
      applyLang(next);
      try {
        localStorage.setItem('lang', next);
      } catch {
        /* almacenamiento bloqueado: el cambio sigue valiendo en esta visita */
      }
      onChange?.(next);
    });
  });
}
