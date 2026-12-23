// Gera as páginas estáticas do site (bom para buscadores): index.html e guia.html em inglês na raiz,
// pt/ em português e es/ em espanhol. Os textos já vão no HTML; o site.js depois só anima.
// Uso: npm run site
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const RAIZ = path.join(__dirname, '..');
const URL_BASE = 'https://f3rl4.github.io/aracne/';
const TXT = require('./textos.js');
const versao = require('../package.json').version;
// idiomas do site: pasta, código para hreflang/lang, locale do Open Graph e de números
const IDIOMAS = {
  en: { pasta: '', hl: 'en', og: 'en_US', num: 'en', sub: 'Desktop pet' },
  pt: { pasta: 'pt/', hl: 'pt-BR', og: 'pt_BR', num: 'pt-BR', sub: 'Pet virtual para a área de trabalho' },
  es: { pasta: 'es/', hl: 'es', og: 'es_ES', num: 'es', sub: 'Mascota virtual para el escritorio' },
};
const LANGS = Object.keys(IDIOMAS);

// carrega o motor do app num contexto isolado só para ler listas e nomes (nada é desenhado aqui)
const ctx = { console, Math, Date, JSON };
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ['i18n.js', 'progresso.js', 'renderer/util.js', 'renderer/insects.js', 'renderer/spider.js', 'renderer/conquistas.js']) {
  vm.runInContext(fs.readFileSync(path.join(RAIZ, f), 'utf8'), ctx, { filename: f });
}
const { I18N, Progresso, Insect, Conquistas } = ctx;

// números que mudam com o jogo ({medalhas}, {total}, {aranhas}, {insetos}) entram nos textos aqui
function preencherNumeros(obj, n) {
  for (const k of Object.keys(obj)) {
    const v = obj[k];
    if (typeof v === 'string') obj[k] = v.replace(/\{(medalhasTodas|medalhas|total|aranhasTodas|insetosTodos|aranhas|insetosPlus|insetos|segredos)\}/g, (m, c) => n[c]);
    else if (v && typeof v === 'object') preencherNumeros(v, n);
  }
}
preencherNumeros(TXT, { medalhas: Conquistas.TOTAL + 1, total: Conquistas.TOTAL, aranhas: Progresso.ORDEM_VISUAIS.length, insetos: Insect.ORDEM.length, aranhasTodas: Progresso.ORDEM_VISUAIS.length + Object.keys(TXT.pt.plusAranhas).length, insetosTodos: Insect.ORDEM.length + Object.keys(TXT.pt.plusInsetos).length, medalhasTodas: Conquistas.TOTAL + 1 + TXT.PLUS.nMedalhas(), segredos: Object.keys(TXT.pt.plusAranhas).length, insetosPlus: Object.keys(TXT.pt.plusInsetos).length });

const ARQ = { inicio: '', guia: 'guia.html', suporte: 'suporte.html' };
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- trechos que o site.js também monta (mesmo HTML, para não "piscar" ao animar) ----------
function blocos(lang) {
  const T = TXT[lang], I = I18N.make(lang), base = lang === 'en' ? '' : '../', P = TXT.PLUS;
  const LOJA = 'https://apps.microsoft.com/detail/9P8JLPX15J3L', SOLTAS = 'https://github.com/F3RL4/aracne/releases/latest';
  const tag = (r) => `<span class="tag r${r}">${esc(T.raridades[r])}</span>`;
  const recursos = T.rec.map(([ic, t, d]) => `<div class="recurso rev"><div class="ic" aria-hidden="true">${ic}</div><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join('');
  const aranhas = Progresso.ORDEM_VISUAIS.map((k) => {
    const r = Progresso.VISUAIS[k].r, tp = I('n.temper.' + k);
    return `<article class="carta rar${r}" data-r="${r}"><div class="palco"><canvas data-aranha="${k}" role="img" aria-label="${esc(I('palettes.' + k))}"></canvas></div><div class="info"><b>${esc(I('palettes.' + k))}</b><div class="tags">${tag(r)}</div><p>${esc(I('n.lookDesc.' + k))}</p><p class="jeito"><b>${esc(tp[0])}</b> · ${esc(tp[1])}</p></div></article>`;
  }).join('') + P.cartas(T, 'aranhas', base)
    + `<a class="carta-cta" href="${LOJA}" data-baixar="loja"><b>${esc(T.cartaCta[0])}</b><span>${esc(T.cartaCta[1])}</span><span class="btn prim">${esc(T.baixarGratis)}</span></a>`;
  const insetos = Insect.ORDEM.map((k) => {
    const r = Insect.TYPES[k].rarity;
    return `<article class="carta rar${r}"><div class="palco"><canvas data-inseto="${k}" role="img" aria-label="${esc(I('bugNames.' + k))}"></canvas></div><div class="info"><b>${esc(I('bugNames.' + k))}</b><div class="tags">${tag(r)}</div><p>${esc(T.bugInfo[k])}</p></div></article>`;
  }).join('') + P.cartas(T, 'insetos', base);
  const requisitos = '<dl class="req">' + T.req.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('') + '</dl>';
  const faq = T.faq.map(([p, r]) => `<details class="faq"><summary>${esc(p)}</summary><p>${esc(r)}</p></details>`).join('');
  const passos = T.passos.map(([t, d]) => `<div class="passo rev"><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join('');
  const opcoes = [['optLoja', LOJA, 'loja'], ['optInst', SOLTAS, 'inst'], ['optPort', SOLTAS, 'port']]
    .map(([k, u, b], i) => `<a class="opcao${i ? '' : ' melhor'}" href="${u}" data-baixar="${b}"><strong>${esc(T[k])}</strong><small>${esc(T[k + 'Desc'])}</small></a>`).join('');
  const numeros = T.numeros.map(([n, t]) => `<div class="num"><b data-conta>${esc(n)}</b><span>${esc(t)}</span></div>`).join('');
  const faixa = '<div>' + T.faixa.concat(T.faixa).map((t) => `<span>${esc(t)}</span>`).join('') + '</div>';
  const filtros = ['todas', '0', '1', '2', '3', 'plus'].map((f, i) => `<button type="button" data-f="${f}"${i ? '' : ' class="on" aria-pressed="true"'}>${esc(T.filtros[i])}</button>`).join('');
  const fichaDados = T.ficha.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
  const gratisLista = T.gratisLista.map((t) => `<li><span>${esc(t)}</span></li>`).join('');
  // amostra de medalhas da faixa (o site.js desenha nos canvas)
  const AMOSTRA = [['cacadora', 2], ['bote', 1], ['tecela', 2], ['ponteiro', 0], ['companhia', 1], ['cigarra', 2], ['gourmet', 0], ['visual_metalica', 0], ['ferroada', 0], ['mudas', 2], ['coruja', 1], ['armadilha', 2]];
  const faixaMedalhas = AMOSTRA.map(([id, nv]) => `<canvas width="156" height="156" data-m="${id}" data-nv="${nv}"></canvas>`).join('') + P.faixa(base);
  const gVisuais = `<div class="rola"><table class="guia-tabela"><tr><th></th><th>${esc(T.colAranha)}</th><th>${esc(T.colRaridade)}</th><th>${esc(T.colComo)}</th></tr>` + Progresso.ORDEM_VISUAIS.map((k) => {
    const v = Progresso.VISUAIS[k];
    let como = T.jaLiberada;
    if (v.meta && v.meta.sorte) como = I('n.lookLuck');
    else if (v.r > 0) como = I('n.lookHints.' + k) + ' ' + T.ouSorte;
    return `<tr><td><canvas data-k="${k}" width="192" height="144"></canvas></td><td><b>${esc(I('palettes.' + k))}</b><br><span style="color:var(--verde);font-size:13px">${esc(I('n.temper.' + k)[0])}</span></td><td><span class="tag r${v.r}">${esc(T.raridades[v.r])}</span></td><td>${esc(como)}</td></tr>`;
  }).join('') + P.linhasAranhas(T, base) + '</table></div>';
  const pesoTotal = Insect.ORDEM.reduce((a, k) => a + Insect.TYPES[k].weight, 0);
  const numNutri = (v) => v.toLocaleString(IDIOMAS[lang].num, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const gInsetos = `<div class="rola"><table class="guia-tabela"><tr><th></th><th>${esc(T.colInseto)}</th><th>${esc(T.colRaridade)}</th><th>${esc(T.colJeito)}</th><th>${esc(T.colChance)}</th><th>${esc(T.colNutri)}</th></tr>` + Insect.ORDEM.map((k) => {
    const t = Insect.TYPES[k], pct = (t.weight / pesoTotal) * 100;
    return `<tr><td><canvas data-k="${k}" width="192" height="144"></canvas></td><td><b>${esc(I('bugNames.' + k))}</b></td><td><span class="tag r${t.rarity}">${esc(T.raridades[t.rarity])}</span></td><td>${esc(T.bugInfo[k])}</td><td>${pct.toLocaleString(IDIOMAS[lang].num, { maximumFractionDigits: 1 })}%</td><td>${numNutri(Insect.nutricao(k))}</td></tr>`;
  }).join('') + P.linhasInsetos(T, base, numNutri) + `</table></div><p class="sub" style="font-size:14px">${esc(T.chanceNota)}</p>`;
  let gConq = '';
  for (const [gk, G] of Object.entries(Conquistas.GRUPOS)) {
    gConq += `<div class="grupo-titulo"><i style="background:${G.cor}"></i>${esc(G.nome[lang])}</div><div class="conq-grade">`;
    Conquistas.LISTA.forEach((c, idx) => {
      if (c.g !== gk) return;
      const niveis = c.niveis.map((n, i) => { const metal = c.metal != null ? c.metal : c.niveis.length === 1 ? 2 : i; return `${T.metais[metal]}: ${Conquistas.texto(c, i, lang)}`; });
      gConq += `<div class="conq-linha"><div class="meds">${c.niveis.map((n, i) => `<canvas width="116" height="116" data-c="${idx}" data-i="${i}"></canvas>`).join('')}</div><div><b>${esc(c.nome[lang])}${c.secreta ? ' 🤫' : ''}</b>${niveis.map((t) => `<span>${esc(t)}</span>`).join('')}</div></div>`;
    });
    gConq += P.conqGrupo(T, gk, lang, base) + '</div>';
  }
  gConq += `<div class="mestra-bloco" style="margin-top:20px"><canvas id="mestraGuia" width="440" height="440"></canvas><div><b>${esc(T.mestraNome)}</b><span>${esc(T.mestraDesc.replace('{total}', Conquistas.TOTAL))}</span><span class="segredo-txt">${esc(T.mestraSegredo)}</span></div></div>` + P.mestra(T, lang, base);
  const supCasos = T.supCasos.map(([p, r]) => `<details class="faq"><summary>${esc(p)}</summary><p>${esc(r)}</p></details>`).join('');
  const sAssunto = `<option value="" disabled selected>${esc(T.fEscolha)}</option>` + T.fAssuntos.map((a, i) => `<option value="${esc(a)}"${i ? '' : ' data-compra'}>${esc(a)}</option>`).join('');
  return { supCasos, sAssunto, recursos, galeriaAranhas: aranhas, galeriaInsetos: insetos, passos, requisitos, faq, opcoes, numeros, faixa, filtros, fichaDados, gratisLista, plusLista: P.lista(T), faixaMedalhas, guiaVisuais: gVisuais, guiaInsetos: gInsetos, guiaConquistas: gConq, mestraPlus: P.mestra(T, lang, base) };
}

// ---------- cabeçalho: título, descrição, idiomas alternativos e dados estruturados ----------
function cabecalho(lang, pagina) {
  const T = TXT[lang];
  const arq = ARQ[pagina];
  const urlDe = (l) => URL_BASE + IDIOMAS[l].pasta + arq;
  const urlEn = urlDe('en');
  const url = urlDe(lang);
  const titulo = { inicio: T.metaTitulo, guia: T.metaTituloGuia, suporte: T.metaTituloSuporte }[pagina];
  const desc = { inicio: T.metaDesc, guia: T.metaDescGuia, suporte: T.metaDescSuporte }[pagina];
  const img = URL_BASE + 'docs/social-preview' + (lang === 'en' ? '' : '-' + lang) + '.png?v=3'; // molde em notas/modelos/social.html
  const app = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Aracne',
    alternateName: 'Ferlinha',
    description: T.metaDesc,
    applicationCategory: 'EntertainmentApplication',
    applicationSubCategory: IDIOMAS[lang].sub,
    operatingSystem: 'Windows 10, Windows 11',
    softwareVersion: versao,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    downloadUrl: 'https://apps.microsoft.com/detail/9P8JLPX15J3L',
    installUrl: 'https://apps.microsoft.com/detail/9P8JLPX15J3L',
    image: img,
    screenshot: [URL_BASE + 'docs/ferlinha-acao.gif', URL_BASE + 'docs/ferlinha.gif'],
    featureList: T.rec.map(([, t, d]) => t + ': ' + d),
    keywords: T.palavras,
    url,
    inLanguage: IDIOMAS[lang].hl,
    isAccessibleForFree: true,
    license: 'https://polyformproject.org/licenses/noncommercial/1.0.0/',
    author: { '@type': 'Person', name: 'Edimar Ferla', url: 'https://github.com/F3RL4' },
    codeRepository: 'https://github.com/F3RL4/aracne',
  };
  const site = { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Aracne', url: URL_BASE, inLanguage: LANGS.map((l) => IDIOMAS[l].hl) };
  const dados = pagina === 'guia'
    ? { '@context': 'https://schema.org', '@type': 'Article', headline: T.guiaTitulo, description: desc, url, inLanguage: app.inLanguage, image: img, author: app.author, about: { '@type': 'SoftwareApplication', name: 'Aracne' } }
    : pagina === 'suporte'
      ? { '@context': 'https://schema.org', '@type': 'ContactPage', name: titulo, description: desc, url, inLanguage: app.inLanguage, about: { '@type': 'SoftwareApplication', name: 'Aracne' } }
      : app;
  return [
    // verificação de propriedade no Google Search Console
    `  <meta name="google-site-verification" content="6002jQhSIijjeU4D3xuiDuPQV1GglEDvKNbUEqJ_32Q">`,
    `  <title>${esc(titulo)}</title>`,
    `  <meta name="description" content="${esc(desc)}">`,
    `  <meta name="robots" content="index, follow, max-image-preview:large">`,
    `  <meta name="theme-color" content="#ff5b24">`,
    `  <meta name="author" content="Edimar Ferla">`,
    `  <link rel="canonical" href="${url}">`,
    ...LANGS.map((l) => `  <link rel="alternate" hreflang="${IDIOMAS[l].hl}" href="${urlDe(l)}">`),
    `  <link rel="alternate" hreflang="x-default" href="${urlEn}">`,
    `  <meta property="og:type" content="${pagina === 'guia' ? 'article' : 'website'}">`,
    `  <meta property="og:site_name" content="Aracne">`,
    `  <meta property="og:title" content="${esc(titulo)}">`,
    `  <meta property="og:description" content="${esc(desc)}">`,
    `  <meta property="og:url" content="${url}">`,
    `  <meta property="og:locale" content="${IDIOMAS[lang].og}">`,
    ...LANGS.filter((l) => l !== lang).map((l) => `  <meta property="og:locale:alternate" content="${IDIOMAS[l].og}">`),
    `  <meta property="og:image" content="${img}">`,
    `  <meta property="og:image:width" content="1200">`,
    `  <meta property="og:image:height" content="630">`,
    `  <meta property="og:image:alt" content="${esc(T.metaTitulo)}">`,
    `  <meta name="twitter:card" content="summary_large_image">`,
    `  <meta name="twitter:title" content="${esc(titulo)}">`,
    `  <meta name="twitter:description" content="${esc(desc)}">`,
    `  <meta name="twitter:image" content="${img}">`,
    `  <link rel="apple-touch-icon" href="build/apple-touch-icon.png">`,
    `  <script type="application/ld+json">${JSON.stringify(dados)}</script>`,
    pagina === 'inicio' ? `  <script type="application/ld+json">${JSON.stringify(site)}</script>` : '',
    pagina === 'inicio' ? `  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: app.inLanguage, mainEntity: T.faq.map(([p, r]) => ({ '@type': 'Question', name: p, acceptedAnswer: { '@type': 'Answer', text: r } })) })}</script>` : '',
  ].filter(Boolean).join('\n');
}

// ---------- monta uma página ----------
function gerar(modelo, lang, pagina) {
  const T = TXT[lang];
  let html = fs.readFileSync(path.join(__dirname, modelo), 'utf8');
  const arq = ARQ[pagina];
  html = html.split('{{HTMLLANG}}').join(IDIOMAS[lang].hl).split('{{L}}').join(lang);
  html = html.split('{{HEAD}}').join(cabecalho(lang, pagina));
  html = html.split('{{imgAlt}}').join(esc(T.imgAlt));
  html = html.split('{{esconder}}').join(esc(T.esconder)).split('{{mostrar}}').join(esc(T.mostrar));
  // link para a mesma página em outro idioma, relativo à pasta desta
  const linkDe = (l) => (l === lang ? arq || './' : (lang === 'en' ? '' : '../') + IDIOMAS[l].pasta + arq || './');
  html = html.split('{{LANG}}').join('<div class="lang">' + ['pt', 'en', 'es'].map((l) => `<a data-l="${l}" href="${linkDe(l)}" hreflang="${IDIOMAS[l].hl}" lang="${IDIOMAS[l].hl}"${l === lang ? ' class="on" aria-current="true"' : ''}>${l.toUpperCase()}</a>`).join('') + '</div>');
  // carimbo nos .css/.js locais: depois de cada mudança o navegador baixa de novo (sem cache velho)
  const carimbo = versao + '-' + Date.now().toString(36);
  html = html.replace(/\b(src|href)="(?!https?:)([^"?#]+\.(?:js|css))"/g, (m0, at, arq2) => at + '="' + arq2 + '?v=' + carimbo + '"');
  // textos marcados com data-t
  html = html.replace(/(<(\w+)\b[^>]*\bdata-t="(\w+)"[^>]*>)([\s\S]*?)(<\/\2>)/g, (m, abre, tag, chave, dentro, fecha) => {
    const v = T[chave];
    if (typeof v !== 'string') return m;
    return abre + v.replace('{v}', versao).replace('{total}', Conquistas.TOTAL) + fecha;
  });
  // blocos montados (cartões, tabelas)
  const B = blocos(lang);
  for (const [id, conteudo] of Object.entries(B)) {
    html = html.replace(new RegExp(`(<(\\w+)[^>]*\\bid="${id}"[^>]*>)(</\\2>)`), (m, a, t, b) => a + conteudo + b);
  }
  // páginas em pt e es ficam em /pt/ e /es/: ajusta os caminhos relativos (menos os links da própria pasta)
  if (lang !== 'en') html = html.replace(/\b(src|href)="(?!https?:|#|mailto:|\.\.\/|data:|\.\/|guia\.html|suporte\.html)/g, (m, attr) => `${attr}="../`);
  return html;
}

const saidas = [
  ['modelo-inicio.html', 'en', 'inicio', 'index.html'],
  ['modelo-guia.html', 'en', 'guia', 'guia.html'],
  ['modelo-inicio.html', 'pt', 'inicio', 'pt/index.html'],
  ['modelo-guia.html', 'pt', 'guia', 'pt/guia.html'],
  ['modelo-inicio.html', 'es', 'inicio', 'es/index.html'],
  ['modelo-guia.html', 'es', 'guia', 'es/guia.html'],
  ['modelo-suporte.html', 'en', 'suporte', 'suporte.html'],
  ['modelo-suporte.html', 'pt', 'suporte', 'pt/suporte.html'],
  ['modelo-suporte.html', 'es', 'suporte', 'es/suporte.html'],
];
fs.mkdirSync(path.join(RAIZ, 'pt'), { recursive: true });
fs.mkdirSync(path.join(RAIZ, 'es'), { recursive: true });
for (const [modelo, lang, pagina, destino] of saidas) {
  fs.writeFileSync(path.join(RAIZ, destino), gerar(modelo, lang, pagina));
  console.log('gerado', destino);
}

// política de privacidade (PRIVACY.md, nas duas línguas) vira privacidade.html, endereço usado na Microsoft Store
{
  const md = fs.readFileSync(path.join(RAIZ, 'PRIVACY.md'), 'utf8');
  const escH = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const fmt = (t) => escH(t)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  const corpo = [];
  for (const bloco of md.split(/\n\s*\n/)) {
    const b = bloco.trim();
    if (!b) continue;
    if (b === '---') corpo.push('<hr>');
    else if (b.startsWith('# ')) corpo.push(`<h1>${fmt(b.slice(2))}</h1>`);
    else if (b.startsWith('## ')) { const t = b.slice(3); corpo.push(`<h2 id="${t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-')}">${fmt(t)}</h2>`); }
    else if (b.startsWith('- ')) corpo.push('<ul>' + b.split(/\n(?=- )/).map((i) => `<li>${fmt(i.slice(2).replace(/\n\s*/g, ' '))}</li>`).join('') + '</ul>');
    else corpo.push(`<p>${fmt(b.replace(/\n/g, ' '))}</p>`);
  }
  fs.writeFileSync(path.join(RAIZ, 'privacidade.html'), `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Aracne · Privacy Policy · Política de privacidade · Política de privacidad</title>
  <meta name="description" content="Aracne has no account, no ads and no analytics and sends no personal data. A Aracne não coleta dados pessoais. Aracne no recoge datos personales.">
  <link rel="canonical" href="${URL_BASE}privacidade.html">
  <link rel="icon" type="image/png" href="build/icon.png?v=3">
  <link rel="stylesheet" href="site/site.css">
  <style>.politica{max-width:780px;padding-top:40px;padding-bottom:70px}.politica h1{font-size:clamp(28px,4vw,42px)}.politica h2{margin-top:34px;font-size:22px}.politica li{margin:8px 0}.politica p,.politica li{line-height:1.6}.politica code{font-size:.9em}</style>
</head>
<body>
  <header class="topo"><div class="wrap"><a class="marca" href="./"><img src="build/icon.png" alt="" width="30" height="30"><span>Aracne</span></a></div></header>
  <main class="wrap politica">
${corpo.join('\n')}
  </main>
</body>
</html>
`);
  console.log('gerado privacidade.html');
}

// sitemap (com as versões de idioma) e robots
const hoje = new Date().toISOString().slice(0, 10);
const entrada = (arq, prio) => {
  const urls = LANGS.map((l) => URL_BASE + IDIOMAS[l].pasta + arq);
  const alt = LANGS.map((l, i) => `\n    <xhtml:link rel="alternate" hreflang="${IDIOMAS[l].hl}" href="${urls[i]}"/>`).join('') + `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${urls[0]}"/>`;
  return urls.map((u) => `  <url>\n    <loc>${u}</loc>\n    <lastmod>${hoje}</lastmod>\n    <priority>${prio}</priority>${alt}\n  </url>`).join('\n');
};
fs.writeFileSync(path.join(RAIZ, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entrada('', '1.0')}
${entrada('guia.html', '0.8')}
${entrada('suporte.html', '0.5')}
  <url>
    <loc>${URL_BASE}privacidade.html</loc>
    <lastmod>${hoje}</lastmod>
    <priority>0.3</priority>
  </url>
</urlset>
`);
fs.writeFileSync(path.join(RAIZ, 'robots.txt'), `User-agent: *
Allow: /
Disallow: /site/modelo-inicio.html
Disallow: /site/modelo-guia.html
Disallow: /site/modelo-suporte.html

Sitemap: ${URL_BASE}sitemap.xml
`);
console.log('gerado sitemap.xml e robots.txt');
