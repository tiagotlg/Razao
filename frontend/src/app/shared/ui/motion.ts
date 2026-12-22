/**
 * "Reduzir movimento" ligado no sistema? O CSS já zera as animações sozinho (styles/motion.css);
 * isto é para os efeitos feitos em código (ex.: o número que conta).
 */
export function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}
