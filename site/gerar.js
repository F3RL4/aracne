// Gera as páginas estáticas do site (bom para buscadores): index.html e guia.html em inglês na raiz,
// e pt/index.html e pt/guia.html em português. Os textos já vão no HTML; o site.js depois só anima.
// Uso: npm run site
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const RAIZ = path.join(__dirname, '..');
const URL_BASE = 'https://f3rl4.github.io/aracne/';
const TXT = require('./textos.js');
const versao = require('../package.json').version;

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
    if (typeof v === 'string') obj[k] = v.replace(/\{(medalhas|total|aranhas|insetos)\}/g, (m, c) => n[c]);
    else if (v && typeof v === 'object') preencherNumeros(v, n);
  }
}
preencherNumeros(TXT, { medalhas: Conquistas.TOTAL + 1, total: Conquistas.TOTAL, aranhas: Progresso.ORDEM_VISUAIS.length, insetos: Insect.ORDEM.length });

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- trechos que o site.js também monta (mesmo HTML, para não "piscar" ao animar) ----------
function blocos(lang) {
  const T = TXT[lang], I = I18N.make(lang);
  const recursos = T.rec.map(([ic, t, d]) => `<div class="recurso"><div class="ic">${ic}</div><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join('');
  const aranhas = Progresso.ORDEM_VISUAIS.map((k) => {
    const r = Progresso.VISUAIS[k].r, tp = I('n.temper.' + k);
    return `<div class="carta"><canvas data-k="${k}" role="img" aria-label="${esc(I('palettes.' + k))}"></canvas><div class="info"><b>${esc(I('palettes.' + k))}</b><span class="tag r${r}">${esc(T.raridades[r])}</span><p>${esc(I('n.lookDesc.' + k))}</p><p style="color:var(--verde)"><b>${esc(tp[0])}</b> · ${esc(tp[1])}</p></div></div>`;
  }).join('');
  const insetos = Insect.ORDEM.map((k) => {
    const r = Insect.TYPES[k].rarity;
    return `<div class="carta"><canvas data-k="${k}" role="img" aria-label="${esc(I('bugNames.' + k))}"></canvas><div class="info"><b>${esc(I('bugNames.' + k))}</b><span class="tag r${r}">${esc(T.raridades[r])}</span><p>${esc(T.bugInfo[k])}</p></div></div>`;
  }).join('');
  const requisitos = '<dl class="req">' + T.req.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('') + '</dl>';
  const faq = T.faq.map(([p, r]) => `<details class="faq"><summary>${esc(p)}</summary><p>${esc(r)}</p></details>`).join('');
  const passos = T.passos.map(([t, d]) => `<div class="passo"><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join('');
  const gVisuais = `<table class="guia-tabela"><tr><th></th><th>${esc(T.colAranha)}</th><th>${esc(T.colRaridade)}</th><th>${esc(T.colComo)}</th></tr>` + Progresso.ORDEM_VISUAIS.map((k) => {
    const v = Progresso.VISUAIS[k];
    let como = T.jaLiberada;
    if (v.meta && v.meta.sorte) como = I('n.lookLuck');
    else if (v.r > 0) como = I('n.lookHints.' + k) + ' ' + T.ouSorte;
    return `<tr><td><canvas data-k="${k}" width="192" height="144"></canvas></td><td><b>${esc(I('palettes.' + k))}</b><br><span style="color:var(--verde);font-size:13px">${esc(I('n.temper.' + k)[0])}</span></td><td><span class="tag r${v.r}">${esc(T.raridades[v.r])}</span></td><td>${esc(como)}</td></tr>`;
  }).join('') + '</table>';
  const pesoTotal = Insect.ORDEM.reduce((a, k) => a + Insect.TYPES[k].weight, 0);
  const gInsetos = `<table class="guia-tabela"><tr><th></th><th>${esc(T.colInseto)}</th><th>${esc(T.colRaridade)}</th><th>${esc(T.colJeito)}</th><th>${esc(T.colChance)}</th></tr>` + Insect.ORDEM.map((k) => {
    const t = Insect.TYPES[k], pct = (t.weight / pesoTotal) * 100;
    return `<tr><td><canvas data-k="${k}" width="192" height="144"></canvas></td><td><b>${esc(I('bugNames.' + k))}</b></td><td><span class="tag r${t.rarity}">${esc(T.raridades[t.rarity])}</span></td><td>${esc(T.bugInfo[k])}</td><td>${pct.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en', { maximumFractionDigits: 1 })}%</td></tr>`;
  }).join('') + `</table><p class="sub" style="font-size:14px;margin-top:10px">${esc(T.chanceNota)}</p>`;
  let gConq = '';
  for (const [gk, G] of Object.entries(Conquistas.GRUPOS)) {
    gConq += `<div class="grupo-titulo"><i style="background:${G.cor}"></i>${esc(G.nome[lang])}</div><div class="conq-grade">`;
    Conquistas.LISTA.forEach((c, idx) => {
      if (c.g !== gk) return;
      const niveis = c.niveis.map((n, i) => { const metal = c.metal != null ? c.metal : c.niveis.length === 1 ? 2 : i; return `${T.metais[metal]}: ${Conquistas.texto(c, i, lang)}`; });
      gConq += `<div class="conq-linha"><div class="meds">${c.niveis.map((n, i) => `<canvas width="116" height="116" data-c="${idx}" data-i="${i}"></canvas>`).join('')}</div><div><b>${esc(c.nome[lang])}${c.secreta ? ' 🤫' : ''}</b>${niveis.map((t) => `<span>${esc(t)}</span>`).join('')}</div></div>`;
    });
    gConq += '</div>';
  }
  gConq += `<div class="mestra-bloco" style="margin-top:20px"><canvas id="mestraGuia" width="440" height="440"></canvas><div><b>${esc(T.mestraNome)}</b><span>${esc(T.mestraDesc.replace('{total}', Conquistas.TOTAL))}</span></div></div>`;
  // Aracne Plus: só texto e imagens prontas (docs/plus/), nenhum código da Plus vem para este repositório
  const raro = `<span class="tag r3">${esc(T.raridades[3])}</span> <span class="tag plus">Plus</span>`;
  const plusAranhas = Object.entries(T.plusAranhas).map(([k, [nome, desc, jeito]]) =>
    `<div class="carta"><img src="docs/plus/aranha-${k}.png" alt="${esc(nome)}" width="576" height="432" loading="lazy"><div class="info"><b>${esc(nome)}</b>${raro}<p>${esc(desc)}</p><p style="color:var(--verde)"><b>${esc(jeito)}</b></p></div></div>`).join('');
  const plusInsetos = Object.entries(T.plusInsetos).map(([k, [nome, desc]]) =>
    `<div class="carta"><img src="docs/plus/inseto-${k}.png" alt="${esc(nome)}" width="576" height="432" loading="lazy"><div class="info"><b>${esc(nome)}</b>${raro}<p>${esc(desc)}</p></div></div>`).join('');
  const plusRecursos = T.plusRec.map(([ic, t, d]) => `<div class="recurso"><div class="ic">${ic}</div><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join('');
  const guiaPlus = `<p class="sub">${esc(T.gPlusSub)}</p>`
    + `<h3 style="margin-top:22px">${esc(T.plusAranhasTitulo)}</h3><table class="guia-tabela"><tr><th></th><th>${esc(T.colAranha)}</th><th>${esc(T.colRaridade)}</th><th>${esc(T.colComo)}</th></tr>`
    + Object.entries(T.plusAranhas).map(([k, [nome, , jeito, como]]) => `<tr><td><img src="docs/plus/aranha-${k}.png" alt="${esc(nome)}" width="192" height="144" loading="lazy"></td><td><b>${esc(nome)}</b><br><span style="color:var(--verde);font-size:13px">${esc(jeito)}</span></td><td>${raro}</td><td>${esc(como)}</td></tr>`).join('') + '</table>'
    + `<h3 style="margin-top:28px">${esc(T.plusInsetosTitulo)}</h3><table class="guia-tabela"><tr><th></th><th>${esc(T.colInseto)}</th><th>${esc(T.colRaridade)}</th><th>${esc(T.colJeito)}</th></tr>`
    + Object.entries(T.plusInsetos).map(([k, [nome, desc]]) => `<tr><td><img src="docs/plus/inseto-${k}.png" alt="${esc(nome)}" width="192" height="144" loading="lazy"></td><td><b>${esc(nome)}</b></td><td>${raro}</td><td>${esc(desc)}</td></tr>`).join('') + '</table>'
    + `<h3 style="margin-top:28px">${esc(T.plusRecTitulo)}</h3><div class="recursos">${plusRecursos}</div>`;
  return { recursos, galeriaAranhas: aranhas, galeriaInsetos: insetos, passos, requisitos, faq, guiaVisuais: gVisuais, guiaInsetos: gInsetos, guiaConquistas: gConq, plusAranhas, plusInsetos, plusRecursos, guiaPlus };
}

// ---------- cabeçalho: título, descrição, idiomas alternativos e dados estruturados ----------
function cabecalho(lang, pagina) {
  const T = TXT[lang];
  const arq = pagina === 'guia' ? 'guia.html' : '';
  const urlEn = URL_BASE + arq, urlPt = URL_BASE + 'pt/' + arq;
  const url = lang === 'pt' ? urlPt : urlEn;
  const titulo = pagina === 'guia' ? T.metaTituloGuia : T.metaTitulo;
  const desc = pagina === 'guia' ? T.metaDescGuia : T.metaDesc;
  const img = URL_BASE + 'docs/social-preview.png';
  const app = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Aracne',
    alternateName: 'Ferlinha',
    description: T.metaDesc,
    applicationCategory: 'EntertainmentApplication',
    applicationSubCategory: lang === 'pt' ? 'Pet virtual para a área de trabalho' : 'Desktop pet',
    operatingSystem: 'Windows 10, Windows 11',
    softwareVersion: versao,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    downloadUrl: 'https://github.com/F3RL4/aracne/releases/latest',
    installUrl: 'https://github.com/F3RL4/aracne/releases/latest',
    image: img,
    screenshot: [URL_BASE + 'docs/ferlinha-acao.gif', URL_BASE + 'docs/ferlinha.gif'],
    featureList: T.rec.map(([, t, d]) => t + ': ' + d),
    keywords: T.palavras,
    url,
    inLanguage: lang === 'pt' ? 'pt-BR' : 'en',
    isAccessibleForFree: true,
    license: 'https://polyformproject.org/licenses/noncommercial/1.0.0/',
    author: { '@type': 'Person', name: 'Edimar Ferla', url: 'https://github.com/F3RL4' },
    codeRepository: 'https://github.com/F3RL4/aracne',
  };
  const site = { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Aracne', url: URL_BASE, inLanguage: ['en', 'pt-BR'] };
  const dados = pagina === 'guia'
    ? { '@context': 'https://schema.org', '@type': 'Article', headline: T.guiaTitulo, description: desc, url, inLanguage: app.inLanguage, image: img, author: app.author, about: { '@type': 'SoftwareApplication', name: 'Aracne' } }
    : app;
  return [
    // verificação de propriedade no Google Search Console
    `  <meta name="google-site-verification" content="6002jQhSIijjeU4D3xuiDuPQV1GglEDvKNbUEqJ_32Q">`,
    `  <title>${esc(titulo)}</title>`,
    `  <meta name="description" content="${esc(desc)}">`,
    `  <meta name="robots" content="index, follow, max-image-preview:large">`,
    `  <meta name="theme-color" content="#1f6f63">`,
    `  <meta name="author" content="Edimar Ferla">`,
    `  <link rel="canonical" href="${url}">`,
    `  <link rel="alternate" hreflang="en" href="${urlEn}">`,
    `  <link rel="alternate" hreflang="pt-BR" href="${urlPt}">`,
    `  <link rel="alternate" hreflang="x-default" href="${urlEn}">`,
    `  <meta property="og:type" content="${pagina === 'guia' ? 'article' : 'website'}">`,
    `  <meta property="og:site_name" content="Aracne">`,
    `  <meta property="og:title" content="${esc(titulo)}">`,
    `  <meta property="og:description" content="${esc(desc)}">`,
    `  <meta property="og:url" content="${url}">`,
    `  <meta property="og:locale" content="${lang === 'pt' ? 'pt_BR' : 'en_US'}">`,
    `  <meta property="og:locale:alternate" content="${lang === 'pt' ? 'en_US' : 'pt_BR'}">`,
    `  <meta property="og:image" content="${img}">`,
    `  <meta property="og:image:width" content="1280">`,
    `  <meta property="og:image:height" content="640">`,
    `  <meta property="og:image:alt" content="${esc(T.metaTitulo)}">`,
    `  <meta name="twitter:card" content="summary_large_image">`,
    `  <meta name="twitter:title" content="${esc(titulo)}">`,
    `  <meta name="twitter:description" content="${esc(desc)}">`,
    `  <meta name="twitter:image" content="${img}">`,
    `  <link rel="apple-touch-icon" href="build/icon.png">`,
    `  <script type="application/ld+json">${JSON.stringify(dados)}</script>`,
    pagina === 'inicio' ? `  <script type="application/ld+json">${JSON.stringify(site)}</script>` : '',
    pagina === 'inicio' ? `  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: app.inLanguage, mainEntity: T.faq.map(([p, r]) => ({ '@type': 'Question', name: p, acceptedAnswer: { '@type': 'Answer', text: r } })) })}</script>` : '',
  ].filter(Boolean).join('\n');
}

// ---------- monta uma página ----------
function gerar(modelo, lang, pagina) {
  const T = TXT[lang];
  let html = fs.readFileSync(path.join(__dirname, modelo), 'utf8');
  const arq = pagina === 'guia' ? 'guia.html' : '';
  html = html.split('{{HTMLLANG}}').join(lang === 'pt' ? 'pt-BR' : 'en').split('{{L}}').join(lang);
  html = html.split('{{HEAD}}').join(cabecalho(lang, pagina));
  html = html.split('{{imgAlt}}').join(esc(T.imgAlt));
  html = html.split('{{baixarOpcoes}}').join(esc(T.baixarOpcoes));
  const linkPt = lang === 'pt' ? arq || './' : 'pt/' + arq;
  const linkEn = lang === 'en' ? arq || './' : '../' + arq;
  html = html.split('{{LANG}}').join(`<div class="lang"><a data-l="pt" href="${linkPt}" hreflang="pt-BR" lang="pt-BR"${lang === 'pt' ? ' class="on" aria-current="true"' : ''}>PT</a><a data-l="en" href="${linkEn}" hreflang="en" lang="en"${lang === 'en' ? ' class="on" aria-current="true"' : ''}>EN</a></div>`);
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
    html = html.replace(new RegExp(`(<div[^>]*\\bid="${id}"[^>]*>)(</div>)`), (m, a, b) => a + conteudo + b);
  }
  // páginas em pt ficam em /pt/: ajusta os caminhos relativos (menos os links da própria pasta)
  if (lang === 'pt') html = html.replace(/\b(src|href)="(?!https?:|#|mailto:|\.\.\/|data:|\.\/|guia\.html)/g, (m, attr) => `${attr}="../`);
  return html;
}

const saidas = [
  ['modelo-inicio.html', 'en', 'inicio', 'index.html'],
  ['modelo-guia.html', 'en', 'guia', 'guia.html'],
  ['modelo-inicio.html', 'pt', 'inicio', 'pt/index.html'],
  ['modelo-guia.html', 'pt', 'guia', 'pt/guia.html'],
];
fs.mkdirSync(path.join(RAIZ, 'pt'), { recursive: true });
for (const [modelo, lang, pagina, destino] of saidas) {
  fs.writeFileSync(path.join(RAIZ, destino), gerar(modelo, lang, pagina));
  console.log('gerado', destino);
}

// sitemap (com as versões de idioma) e robots
const hoje = new Date().toISOString().slice(0, 10);
const entrada = (arq, prio) => {
  const en = URL_BASE + arq, pt = URL_BASE + 'pt/' + arq;
  const alt = `\n    <xhtml:link rel="alternate" hreflang="en" href="${en}"/>\n    <xhtml:link rel="alternate" hreflang="pt-BR" href="${pt}"/>\n    <xhtml:link rel="alternate" hreflang="x-default" href="${en}"/>`;
  return [en, pt].map((u) => `  <url>\n    <loc>${u}</loc>\n    <lastmod>${hoje}</lastmod>\n    <priority>${prio}</priority>${alt}\n  </url>`).join('\n');
};
fs.writeFileSync(path.join(RAIZ, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entrada('', '1.0')}
${entrada('guia.html', '0.8')}
</urlset>
`);
fs.writeFileSync(path.join(RAIZ, 'robots.txt'), `User-agent: *
Allow: /
Disallow: /site/modelo-inicio.html
Disallow: /site/modelo-guia.html

Sitemap: ${URL_BASE}sitemap.xml
`);
console.log('gerado sitemap.xml e robots.txt');
