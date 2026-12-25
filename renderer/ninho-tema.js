// Tema do Ninho: claro, escuro ou o do sistema. Vem no <head>, antes do desenho, para a janela não piscar na cor errada.
// A escolha fica guardada na própria janela (localStorage); o Ninho liga os botões de tema depois (ninho.js).
(function () {
  let t = 'auto';
  try { t = localStorage.getItem('ninho-tema') || 'auto'; } catch (e) { /* sem armazenamento: fica no automático */ }
  const claroDoSistema = matchMedia('(prefers-color-scheme: light)');
  window.aplicarTema = function (v) {
    t = v === 'claro' || v === 'escuro' ? v : 'auto';
    try { localStorage.setItem('ninho-tema', t); } catch (e) { /* idem */ }
    document.documentElement.dataset.tema = t === 'claro' || (t === 'auto' && claroDoSistema.matches) ? 'claro' : 'escuro';
    for (const b of document.querySelectorAll('button[data-tema]')) b.setAttribute('aria-pressed', String(b.dataset.tema === t));
  };
  aplicarTema(t);
  claroDoSistema.addEventListener('change', () => aplicarTema(t));
  addEventListener('DOMContentLoaded', () => {
    aplicarTema(t);
    for (const b of document.querySelectorAll('button[data-tema]')) b.addEventListener('click', () => aplicarTema(b.dataset.tema));
    for (const b of document.querySelectorAll('.troca-tema')) b.addEventListener('click', () => aplicarTema(document.documentElement.dataset.tema === 'claro' ? 'escuro' : 'claro'));
  });
})();
