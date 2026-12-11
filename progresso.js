// Progresso dela: nível (XP) e visuais liberados.
// Compartilhado pelo processo principal (menu da bandeja), pela aranha e pelo Ninho.
(function (root) {
  // ---------- nível ----------
  // XP total para chegar ao nível L = K·L². Até a v0.3.0 era 4·L²; agora sobe 3× mais devagar.
  const K = 12;
  const XP_VERSAO = 2;
  // pets salvos na escala antiga: multiplica por 3 (mantém o nível; só os próximos demoram mais)
  const xpDe = (pet) => {
    const xp = (pet && pet.xp) || 0;
    return pet && pet.xpv === XP_VERSAO ? xp : xp * 3;
  };
  const nivel = (xp) => Math.floor(Math.sqrt(Math.max(0, xp || 0) / K));
  const xpDoNivel = (l) => K * l * l;
  // quanto já andou dentro do nível atual
  function progresso(xp) {
    xp = Math.max(0, Math.round(xp || 0));
    const l = nivel(xp), a = xpDoNivel(l), b = xpDoNivel(l + 1);
    return { nivel: l, xp, de: xp - a, para: b - a, falta: b - xp, frac: (xp - a) / (b - a), proximo: l + 1 };
  }

  // ---------- visuais ----------
  // r: raridade (0 comum, 1 incomum, 2 rara, 3 raríssima). Comuns já vêm liberados;
  // os outros se ganham por meta ou por sorte numa troca de pele.
  const VISUAIS = {
    noturna: { r: 0 }, preta: { r: 0 }, listrada: { r: 0 }, zebra: { r: 0 }, parede: { r: 0 },
    laranja: { r: 1, meta: { bug: 'joaninha', n: 10 } },
    limao: { r: 1, meta: { bug: 'gafanhoto', n: 3 } },
    dourada: { r: 1, meta: { dias: 3 } },
    cruzeira: { r: 1, meta: { teias: 10 } },
    caseira: { r: 1, meta: { bug: 'mosquito', n: 25 } },
    formiga: { r: 2, meta: { bug: 'formiga', n: 15 } },
    dorso: { r: 2, meta: { ferroadas: 3 } },
    metalica: { r: 2, meta: { bug: 'cigarra', n: 5 } },
  };
  const SORTE_RARISSIMA = 0.01;
  const ORDEM_VISUAIS = Object.keys(VISUAIS);
  const DIA_MIN = 300; // um "dia de companhia" conta com pelo menos 5 min juntos

  // { tem, precisa } da meta de um visual (null se for comum ou só por sorte).
  // Meta com várias partes ("todas"): cada parte conta só até o que ela pede, então
  // tem >= precisa só quando todas estão cumpridas; "partes" traz o andamento de cada uma.
  function meta(key, stats) {
    const v = VISUAIS[key];
    return v ? metaDe(v.meta, stats || {}) : null;
  }
  function metaDe(m, stats) {
    if (!m || m.sorte) return null;
    if (m.todas) {
      const partes = m.todas.map((q) => metaDe(q, stats)).filter(Boolean);
      return {
        tem: partes.reduce((a, q) => a + Math.min(q.tem, q.precisa), 0),
        precisa: partes.reduce((a, q) => a + q.precisa, 0),
        partes,
      };
    }
    if (m.saltos) return { tem: stats.leaps || 0, precisa: m.saltos };
    if (m.ponteiro) return { tem: stats.cursorCaught || 0, precisa: m.ponteiro };
    if (m.teias) return { tem: stats.webs || 0, precisa: m.teias };
    if (m.sustos) return { tem: stats.startles || 0, precisa: m.sustos };
    if (m.bug) return { tem: (stats.bugs && stats.bugs[m.bug] && stats.bugs[m.bug].n) || 0, precisa: m.n };
    if (m.dias) return { tem: Object.values(stats.days || {}).filter((s) => s >= DIA_MIN).length, precisa: m.dias };
    if (m.ferroadas) return { tem: stats.stings || 0, precisa: m.ferroadas };
    return null;
  }
  // módulos extras: acrescentam visuais e podem decidir quem pode ganhar cada um e sortear os seus
  const ext = { pode: null, sorteios: [] };
  function registrarVisual(key, def) {
    VISUAIS[key] = def;
    if (!ORDEM_VISUAIS.includes(key)) ORDEM_VISUAIS.push(key);
  }
  const pode = (k) => !ext.pode || ext.pode(k) !== false;
  const liberado = (key, stats) => !!VISUAIS[key] && pode(key) && (VISUAIS[key].r === 0 || ((stats && stats.looks) || []).includes(key));
  const liberados = (stats) => ORDEM_VISUAIS.filter((k) => liberado(k, stats));

  // metas cumpridas que ainda não viraram visual liberado: libera e devolve as novas
  function novosVisuais(stats) {
    if (!stats) return [];
    stats.looks = stats.looks || [];
    const novos = [];
    for (const k of ORDEM_VISUAIS) {
      if (liberado(k, stats) || !pode(k)) continue;
      const m = meta(k, stats);
      if (m && m.tem >= m.precisa) { stats.looks.push(k); novos.push(k); }
    }
    return novos;
  }

  // sorteio a cada troca de pele: de vez em quando libera um visual ainda bloqueado; os que têm
  // sorteNivel têm 1% cada, e só a partir desse nível (nivel = nível da troca de pele)
  function sorteioMuda(stats, rnd = Math.random, nivel = 0) {
    stats.looks = stats.looks || [];
    const bloqueados = ORDEM_VISUAIS.filter((k) => !liberado(k, stats) && pode(k));
    if (!bloqueados.length) return null;
    let ganhou = null;
    for (const f of ext.sorteios) { if (!ganhou) ganhou = f(stats, bloqueados, rnd, nivel) || null; }
    if (!ganhou) {
      for (const k of bloqueados) {
        const v = VISUAIS[k];
        if (v.sorteNivel != null && nivel >= v.sorteNivel && rnd() < SORTE_RARISSIMA) { ganhou = k; break; }
      }
    }
    if (!ganhou) {
      const outros = bloqueados.filter((k) => VISUAIS[k].r < 3);
      if (outros.length && rnd() < 0.15) {
        const pesos = outros.map((k) => (VISUAIS[k].r === 1 ? 2 : 1));
        let r = rnd() * pesos.reduce((a, b) => a + b, 0);
        ganhou = outros[outros.length - 1];
        for (let i = 0; i < outros.length; i++) { if ((r -= pesos[i]) < 0) { ganhou = outros[i]; break; } }
      }
    }
    if (ganhou) stats.looks.push(ganhou);
    return ganhou;
  }

  const api = { K, XP_VERSAO, xpDe, nivel, xpDoNivel, progresso, VISUAIS, ORDEM_VISUAIS, meta, liberado, liberados, novosVisuais, sorteioMuda, registrarVisual, ext };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Progresso = api;
})(typeof window !== 'undefined' ? window : this);
