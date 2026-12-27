// Relatório de fechamento: anota por que o Aracne fechou sem querer (erro, falha da página ou da placa de
// vídeo, falha nativa) e, na próxima vez que ele abrir, pergunta se a pessoa quer mandar o relatório.
// Nada sai do PC sem o clique dela em "Enviar". O relatório leva só a versão do Aracne e do Windows, o motivo
// e as últimas linhas do aracne.log (com a pasta do usuário trocada por ~).
const fs = require('fs');
const path = require('path');
const os = require('os');

// mesmo endereço do formulário da página de suporte (o script aceita "tipo=relatorio" sem e-mail)
const ENVIO = 'https://script.google.com/macros/s/AKfycbzXeYu_fNBcPSKhP_AJUqaoN0jUVpfyM4JxgjnL8BZXQ3QqQxtBTSeFRR6kij7VY4s1/exec';
const MAX_MOTIVOS = 12;
const LINHAS_LOG = 30;

let d = null; // dependências: { app, dialog, shell, net, crashReporter, log, settings, salvar, T, edicao }
let arquivo = null; // sessao.json (existe enquanto o Aracne está aberto)
let sessao = null; // a sessão atual
let anterior = null; // a sessão anterior, lida ao abrir

const pastaDados = () => d.app.getPath('userData');

function gravar() {
  try { fs.writeFileSync(arquivo, JSON.stringify(sessao)); } catch { /* ignora */ }
}

// pasta do usuário e nome de usuário não vão no relatório
function semDadosPessoais(t) {
  let s = String(t);
  try {
    const casa = os.homedir();
    for (const v of [casa, casa.replace(/\\/g, '/')]) if (v) s = s.split(v).join('~');
    const u = os.userInfo().username;
    if (u && u.length > 2) s = s.replace(new RegExp(u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '<usuario>');
  } catch { /* ignora */ }
  return s;
}

// Chamar o quanto antes (antes do app ficar pronto): guarda falhas nativas só no PC e abre a sessão.
function iniciar(dep) {
  d = dep;
  try { d.crashReporter.start({ uploadToServer: false, compress: true }); } catch { /* ignora */ }
  arquivo = path.join(pastaDados(), 'sessao.json');
  try { anterior = JSON.parse(fs.readFileSync(arquivo, 'utf8')); } catch { anterior = null; }
  sessao = { versao: d.app.getVersion(), inicio: Date.now(), motivos: [], limpo: false };
  gravar();
}

// Algo sério aconteceu nesta sessão (fica no aracne.log e na sessão, para perguntar na próxima vez).
// leve = o app seguiu de pé (erro pego, processo encerrado por fora): só pergunta se a sessão não terminou direito.
// Depois de MAX_MOTIVOS, ou se repetir o último, não grava nada (um erro em laço não enche o disco).
function anotar(motivo, leve = false) {
  const m = semDadosPessoais(String(motivo)).slice(0, 300);
  if (sessao) {
    const ult = sessao.motivos[sessao.motivos.length - 1];
    if (sessao.motivos.length >= MAX_MOTIVOS || (ult && ult.m === m)) return;
  }
  if (d && d.log) d.log(`[fechamento] ${m}`);
  if (!sessao) return;
  sessao.motivos.push({ quando: new Date().toISOString(), m, leve: !!leve });
  gravar();
}

// Fechou direito (Sair, desligar o Windows): sem motivos, a sessão some; com motivos, fica para perguntar.
function encerrar() {
  if (!sessao) return;
  if (!sessao.motivos.length) { try { fs.unlinkSync(arquivo); } catch { /* ignora */ } return; }
  sessao.limpo = true;
  gravar();
}

// falhas nativas gravadas desde o começo da sessão anterior
function falhasNativas(desde) {
  const achadas = [];
  const olhar = (dir, fundo) => {
    let itens = [];
    try { itens = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const it of itens) {
      const p = path.join(dir, it.name);
      if (it.isDirectory() && fundo < 3) olhar(p, fundo + 1);
      else if (/\.dmp$/i.test(it.name)) {
        try { const t = fs.statSync(p).mtimeMs; if (t >= desde) achadas.push(new Date(t).toISOString()); } catch { /* ignora */ }
      }
    }
  };
  try { olhar(d.app.getPath('crashDumps'), 0); } catch { /* ignora */ }
  return achadas;
}

function ultimasLinhasDoLog() {
  try {
    const t = fs.readFileSync(path.join(pastaDados(), 'aracne.log'), 'utf8');
    return semDadosPessoais(t.split(/\r?\n/).filter(Boolean).slice(-LINHAS_LOG).join('\n'));
  } catch { return '(sem aracne.log)'; }
}

function montar(ant, dumps) {
  const onde = process.windowsStore ? 'Microsoft Store' : (d.app.isPackaged ? 'instalador/portátil' : 'código-fonte');
  return [
    `Aracne ${ant.versao} (${d.edicao || 'grátis'}, ${onde})`,
    `Windows ${os.release()} ${process.arch} · Electron ${process.versions.electron}`,
    `Sessão aberta em ${new Date(ant.inicio).toISOString()} · ${ant.limpo ? 'fechou normalmente depois do problema' : 'fechou sem aviso'}`,
    '',
    'Motivos:',
    ...(ant.motivos.length ? ant.motivos.map((x) => `- ${x.quando} ${x.m}`) : ['- (nenhum anotado)']),
    `Falhas nativas gravadas: ${dumps.length}${dumps.length ? ' (' + dumps.slice(-5).join(', ') + ')' : ''}`,
    '',
    `Últimas ${LINHAS_LOG} linhas do aracne.log:`,
    ultimasLinhasDoLog(),
  ].join('\n');
}

async function enviar(texto, versao) {
  const corpo = new URLSearchParams({ tipo: 'relatorio', t: '99999', versao, relatorio: texto.slice(0, 8000) });
  const r = await d.net.fetch(ENVIO, { method: 'POST', body: corpo.toString(), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) throw new Error(j.erro || `HTTP ${r.status}`);
}

// Depois que o app abriu: se a sessão anterior terminou por um problema, pergunta se pode mandar o relatório.
async function perguntarSePreciso() {
  const ant = anterior;
  anterior = null;
  if (!ant || !ant.versao) return;
  if (ant.versao !== d.app.getVersion()) { d.log(`[fechamento] a versão ${ant.versao} fechou para atualizar`); return; }
  ant.motivos = Array.isArray(ant.motivos) ? ant.motivos : [];
  const dumps = falhasNativas(ant.inicio || 0);
  if (!ant.motivos.length && !dumps.length) {
    if (!ant.limpo) d.log('[fechamento] a sessão anterior terminou sem aviso (Windows desligado ou app finalizado)');
    return;
  }
  // só erros leves e a sessão terminou direito: o app não fechou por causa deles, não pergunta
  if (ant.limpo && !dumps.length && ant.motivos.every((x) => x && x.leve)) {
    d.log('[fechamento] a sessão anterior teve erros leves, mas fechou direito');
    return;
  }
  if (d.settings().relatorioNaoPerguntar) return;
  // jogo ou apresentação em tela cheia: espera sair dela para não abrir a janelinha por cima
  for (let k = 0; k < 240 && d.podePerguntar && !d.podePerguntar(); k++) await new Promise((r) => setTimeout(r, 30000));
  if (d.podePerguntar && !d.podePerguntar()) return;
  const T = d.T();
  const texto = montar(ant, dumps);
  const arquivoTxt = path.join(pastaDados(), 'relatorio.txt');
  try { fs.writeFileSync(arquivoTxt, texto); } catch { /* ignora */ }
  for (;;) {
    const r = await d.dialog.showMessageBox({
      type: 'warning', title: 'Aracne', message: T('relTitle'), detail: T('relDetail'),
      buttons: [T('relSend'), T('relSee'), T('relNotNow')], defaultId: 0, cancelId: 2, noLink: true,
      checkboxLabel: T('relDontAsk'), checkboxChecked: false,
    });
    if (r.checkboxChecked) { d.settings().relatorioNaoPerguntar = true; d.salvar(); }
    if (r.response === 1) { await d.shell.openPath(arquivoTxt); continue; }
    if (r.response !== 0) return;
    try {
      await enviar(texto, ant.versao);
      d.log('[fechamento] relatório enviado');
      await d.dialog.showMessageBox({ type: 'info', title: 'Aracne', message: T('relThanks'), buttons: ['OK'], noLink: true });
    } catch (e) {
      d.log(`[fechamento] relatório não foi enviado: ${e.message}`);
      const f = await d.dialog.showMessageBox({ type: 'info', title: 'Aracne', message: T('relFailed'), buttons: [T('relSee'), 'OK'], defaultId: 1, cancelId: 1, noLink: true });
      if (f.response === 0) await d.shell.openPath(arquivoTxt);
    }
    return;
  }
}

module.exports = { iniciar, anotar, encerrar, perguntarSePreciso };
