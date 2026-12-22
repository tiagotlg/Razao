/**
 * Atalhos de teclado de uma letra (N, O) e das setas. Eles NÃO podem atrapalhar quem está digitando,
 * então esta função decide se a tecla é um atalho ou só uma tecla normal.
 */
const TYPING_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);
/** Componentes do PrimeNG que usam as setas (dropdown, lista, calendário...). */
const TYPING_ROLES = new Set(['combobox', 'listbox', 'option', 'spinbutton', 'textbox', 'slider', 'menu', 'menuitem', 'grid']);

export function isShortcutAllowed(event: KeyboardEvent, doc: Document = document): boolean {
  if (event.defaultPrevented || event.repeat) return false;
  if (event.ctrlKey || event.altKey || event.metaKey) return false; // Ctrl+C, Alt+←... são do navegador

  const target = event.target;
  if (target instanceof HTMLElement) {
    if (TYPING_TAGS.has(target.tagName) || target.isContentEditable) return false;
    const role = target.getAttribute('role');
    if (role && TYPING_ROLES.has(role)) return false;
  }

  // Dialog, confirmação ou gaveta aberta: as teclas são de quem está na frente
  return doc.querySelector('.p-overlay-mask') === null;
}
