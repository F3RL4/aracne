// Página de suporte: manda o formulário para um script do Google (Apps Script) que encaminha por e-mail ao
// desenvolvedor. Sem servidor próprio e sem senha no site. Se o envio falhar (ou o endereço ainda não estiver
// configurado), abre o programa de e-mail da pessoa com a mensagem pronta.
(function () {
  const ENVIO = 'https://script.google.com/macros/s/AKfycbzXeYu_fNBcPSKhP_AJUqaoN0jUVpfyM4JxgjnL8BZXQ3QqQxtBTSeFRR6kij7VY4s1/exec'; // URL do Apps Script implantado (projeto "Aracne Suporte")
  const DESTINO = 'efa.ferla@live.com';
  const $ = (s) => document.querySelector(s);
  const IDIOMAS = ['pt', 'en', 'es'];
  const PAGINA = IDIOMAS.includes(document.documentElement.dataset.lang) ? document.documentElement.dataset.lang : 'en';

  // idioma: o mesmo critério do resto do site (escolha salva, depois o idioma do navegador)
  {
    let quer = null;
    try { const v = localStorage.getItem('aracne-lang'); if (IDIOMAS.includes(v)) quer = v; } catch { /* ignora */ }
    const langs = navigator.languages || [navigator.language || ''];
    if (!quer && PAGINA === 'en') {
      if (langs.some((l) => /^pt/i.test(l))) quer = 'pt';
      else if (langs.some((l) => /^es/i.test(l))) quer = 'es';
    }
    const robo = /bot|crawl|spider|slurp|bing|google|yandex|duckduck|baidu|facebookexternalhit|preview/i.test(navigator.userAgent);
    if (quer && quer !== PAGINA && !robo) {
      const base = PAGINA === 'en' ? '' : '../';
      location.replace(base + (quer === 'en' ? '' : quer + '/') + 'suporte.html' + location.hash);
      return;
    }
    for (const a of document.querySelectorAll('.lang a')) a.addEventListener('click', () => { try { localStorage.setItem('aracne-lang', a.dataset.l); } catch { /* ignora */ } });
  }

  const form = $('#supForm');
  if (!form) return;
  const status = $('#supStatus');
  const botao = form.querySelector('button[type="submit"]');
  const txt = (id) => ($('#' + id) || {}).textContent || '';
  const inicio = Date.now();

  // ?assunto=compra já deixa o assunto certo (link do app ou da Store)
  const assuntoUrl = new URLSearchParams(location.search).get('assunto');
  const opcaoCompra = form.assunto.querySelector('option[data-compra]');
  if (assuntoUrl === 'compra' && opcaoCompra) opcaoCompra.selected = true;

  // número do pedido só aparece quando o assunto é a compra da Plus
  const campoPedido = $('#sPedidoCampo');
  const ehCompra = () => !!(opcaoCompra && opcaoCompra.selected);
  const erroAssunto = $('#sAssuntoErro');
  const ajustarPedido = () => { if (campoPedido) campoPedido.hidden = !ehCompra(); };
  form.assunto.addEventListener('change', () => { ajustarPedido(); erroAssunto.hidden = true; form.assunto.setAttribute('aria-invalid', 'false'); });
  ajustarPedido();

  // e-mail: formato válido (nome@dominio.tld) e sugestão para erros comuns de digitação no domínio
  const campoEmail = form.email;
  const erroEmail = $('#sEmailErro');
  const FORMATO = /^[^\s@"(),:;<>[\]\\]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$/i;
  const TROCAS = {
    'gmail.con': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmail.om': 'gmail.com', 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gnail.com': 'gmail.com', 'gmaill.com': 'gmail.com',
    'hotmail.con': 'hotmail.com', 'hotmail.co': 'hotmail.com', 'hotmial.com': 'hotmail.com', 'hotmal.com': 'hotmail.com', 'hotmai.com': 'hotmail.com', 'hotmail.com.b': 'hotmail.com.br',
    'outlook.con': 'outlook.com', 'outlok.com': 'outlook.com', 'outloo.com': 'outlook.com', 'live.con': 'live.com', 'yahoo.con': 'yahoo.com', 'yaho.com': 'yahoo.com', 'icloud.con': 'icloud.com', 'iclod.com': 'icloud.com',
  };
  const sugestao = (e) => { const i = e.lastIndexOf('@'); const dom = e.slice(i + 1).toLowerCase(); return i > 0 && TROCAS[dom] ? e.slice(0, i + 1) + TROCAS[dom] : ''; };

  // devolve true se o e-mail está bom; senão mostra o aviso embaixo do campo
  function conferirEmail(focar) {
    const e = campoEmail.value.trim();
    erroEmail.textContent = '';
    let ruim = '';
    if (!e) ruim = txt('tEmailVazio');
    else if (!FORMATO.test(e)) ruim = txt('tEmailInvalido');
    const sug = !ruim && sugestao(e);
    if (sug) {
      const [antes, depois] = txt('tEmailSugestao').split('{email}');
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = sug;
      b.addEventListener('click', () => { campoEmail.value = sug; conferirEmail(); campoEmail.focus(); });
      erroEmail.append(antes || '', b, depois || '');
    } else if (ruim) erroEmail.textContent = ruim;
    erroEmail.hidden = !ruim && !sug;
    campoEmail.setAttribute('aria-invalid', ruim ? 'true' : 'false');
    if (ruim && focar) campoEmail.focus();
    return !ruim;
  }
  let tocouEmail = false;
  campoEmail.addEventListener('blur', () => { if (campoEmail.value.trim()) { tocouEmail = true; conferirEmail(); } });
  campoEmail.addEventListener('input', () => { if (tocouEmail) conferirEmail(); });

  // limite neste navegador: 1 mensagem por minuto e até 3 por hora (o script do Google tem o seu próprio teto)
  const CHAVE_ENVIOS = 'aracne-suporte-envios';
  const envios = () => { try { return (JSON.parse(localStorage.getItem(CHAVE_ENVIOS)) || []).filter((t) => Date.now() - t < 3600e3); } catch { return []; } };
  const podeEnviar = () => { const e = envios(); return !(e.length >= 3 || (e.length && Date.now() - e[e.length - 1] < 60e3)); };
  const anotarEnvio = () => { try { localStorage.setItem(CHAVE_ENVIOS, JSON.stringify(envios().concat(Date.now()))); } catch { /* ignora */ } };

  function mostrar(msg, tipo) {
    status.textContent = msg;
    status.className = 'sup-status' + (tipo ? ' ' + tipo : '');
  }

  function porEmail(d) {
    const extra = [d.nome && 'Nome: ' + d.nome, d.pedido && 'Pedido: ' + d.pedido].filter(Boolean);
    const corpo = d.mensagem + (extra.length ? '\n\n—\n' + extra.join('\n') : '');
    location.href = 'mailto:' + DESTINO + '?subject=' + encodeURIComponent('[Aracne] ' + d.assunto) + '&body=' + encodeURIComponent(corpo);
  }

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const d = {
      assunto: form.assunto.value, nome: form.nome.value.trim(), email: form.email.value.trim(),
      pedido: ehCompra() ? form.pedido.value.trim() : '', mensagem: form.mensagem.value.trim(), site: form.site.value,
      t: String(Date.now() - inicio), idioma: PAGINA,
    };
    if (!form.assunto.value) {
      erroAssunto.textContent = txt('tAssuntoFalta');
      erroAssunto.hidden = false;
      form.assunto.setAttribute('aria-invalid', 'true');
      form.assunto.focus();
      mostrar('', '');
      return;
    }
    tocouEmail = true;
    if (!conferirEmail(true)) { mostrar('', ''); return; }
    if (d.mensagem.length < 2) { mostrar(txt('tFaltou'), 'erro'); form.mensagem.focus(); return; }
    if (!podeEnviar()) { mostrar(txt('tLimite'), 'erro'); return; }
    if (!ENVIO) { mostrar(txt('tErro'), 'erro'); porEmail(d); return; }
    botao.disabled = true;
    botao.textContent = txt('tEnviando');
    mostrar('', '');
    try {
      const r = await fetch(ENVIO, { method: 'POST', body: new URLSearchParams(d) });
      const j = await r.json();
      if (j && j.erro === 'limite') { mostrar(txt('tLimite'), 'erro'); return; }
      if (!j || !j.ok) throw new Error(j && j.erro || 'falhou');
      anotarEnvio();
      form.reset();
      ajustarPedido();
      tocouEmail = false;
      erroEmail.hidden = true;
      campoEmail.setAttribute('aria-invalid', 'false');
      // confirmação numa janelinha, com o e-mail em destaque para a pessoa conferir
      const janela = $('#supOk');
      if (janela && typeof janela.showModal === 'function') {
        $('#supOkEmail').textContent = d.email;
        mostrar('', '');
        janela.showModal();
      } else mostrar(txt('tOk').replace('{email}', d.email), 'ok');
    } catch {
      mostrar(txt('tErro'), 'erro');
      porEmail(d);
    } finally {
      botao.disabled = false;
      botao.textContent = txt('tEnviar');
    }
  });
})();
