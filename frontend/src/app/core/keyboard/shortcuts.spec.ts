import { isShortcutAllowed } from './shortcuts';

function press(key: string, target: EventTarget = document.body, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, ...init });
  Object.defineProperty(event, 'target', { value: target });
  return event;
}

describe('isShortcutAllowed', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('aceita a tecla quando o foco está na página', () => {
    expect(isShortcutAllowed(press('n'))).toBe(true);
    expect(isShortcutAllowed(press('ArrowLeft'))).toBe(true);
  });

  it('ignora quando a pessoa está digitando num campo', () => {
    expect(isShortcutAllowed(press('n', document.createElement('input')))).toBe(false);
    expect(isShortcutAllowed(press('n', document.createElement('textarea')))).toBe(false);
  });

  it('ignora em componentes que usam as setas (ex.: dropdown aberto)', () => {
    const combobox = document.createElement('span');
    combobox.setAttribute('role', 'combobox');
    expect(isShortcutAllowed(press('ArrowRight', combobox))).toBe(false);
  });

  it('ignora com Ctrl, Alt ou Cmd apertado e tecla segurada', () => {
    expect(isShortcutAllowed(press('n', document.body, { ctrlKey: true }))).toBe(false);
    expect(isShortcutAllowed(press('ArrowLeft', document.body, { altKey: true }))).toBe(false);
    expect(isShortcutAllowed(press('n', document.body, { metaKey: true }))).toBe(false);
    expect(isShortcutAllowed(press('n', document.body, { repeat: true }))).toBe(false);
  });

  it('ignora com um dialog aberto', () => {
    const mask = document.createElement('div');
    mask.className = 'p-overlay-mask';
    document.body.appendChild(mask);

    expect(isShortcutAllowed(press('n'))).toBe(false);
  });
});
