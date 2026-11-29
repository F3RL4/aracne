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
  // os outros se ganham por meta ou por sorte numa troca de pele (a pavão, só por sorte).
  const VISUAIS = {
    noturna: { r: 0 }, preta: { r: 0 }, listrada: { r: 0 }, zebra: { r: 0 }, parede: { r: 0 },
    laranja: { r: 1, meta: { bug: 'joaninha', n: 10 } },
    limao: { r: 1, meta: { bug: 'gafanhoto', n: 3 } },
    dourada: { r: 1, meta: { dias: 3 } },
    formiga: { r: 2, meta: { bug: 'formiga', n: 15 } },
    dorso: { r: 2, meta: { ferroadas: 3 } },
    metalica: { r: 2, meta: { bug: 'libelula', n: 1 } },
    pavao: { r: 3, meta: { sorte: true } },
  };
  const ORDEM_VISUAIS = Object.keys(VISUAIS);
  const DIA_MIN = 300; // um "dia de companhia" conta com pelo menos 5 min juntos

  // { tem, precisa } da meta de um visual (null se for comum ou só por sorte)
  function meta(key, stats) {
    const v = VISUAIS[key], m = v && v.meta;
    if (!m || m.sorte) return null;
    stats = stats || {};
    if (m.bug) return { tem: (stats.bugs && stats.bugs[m.bug] && stats.bugs[m.bug].n) || 0, precisa: m.n };
    if (m.dias) return { tem: Object.values(stats.days || {}).filter((s) => s >= DIA_MIN).length, precisa: m.dias };
    if (m.ferroadas) return { tem: stats.stings || 0, precisa: m.ferroadas };
    return null;
  }
  const liberado = (key, stats) => !!VISUAIS[key] && (VISUAIS[key].r === 0 || ((stats && stats.looks) || []).includes(key));
  const liberados = (stats) => ORDEM_VISUAIS.filter((k) => liberado(k, stats));

  // metas cumpridas que ainda não viraram visual liberado: libera e devolve as novas
  function novosVisuais(stats) {
    if (!stats) return [];
    stats.looks = stats.looks || [];
    const novos = [];
    for (const k of ORDEM_VISUAIS) {
      if (liberado(k, stats)) continue;
      const m = meta(k, stats);
      if (m && m.tem >= m.precisa) { stats.looks.push(k); novos.push(k); }
    }
    return novos;
  }

  // sorteio a cada troca de pele: a pavão fica mais provável a cada muda sem ela;
  // de vez em quando libera outro visual ainda bloqueado
  function sorteioMuda(stats, rnd = Math.random) {
    stats.looks = stats.looks || [];
    const bloqueados = ORDEM_VISUAIS.filter((k) => !liberado(k, stats));
    if (!bloqueados.length) return null;
    let ganhou = null;
    if (bloqueados.includes('pavao')) {
      const chance = 0.05 + 0.02 * (stats.lookPity || 0);
      if (rnd() < chance) ganhou = 'pavao';
      stats.lookPity = ganhou ? 0 : (stats.lookPity || 0) + 1;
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

  const api = { K, XP_VERSAO, xpDe, nivel, xpDoNivel, progresso, VISUAIS, ORDEM_VISUAIS, meta, liberado, liberados, novosVisuais, sorteioMuda };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Progresso = api;
})(typeof window !== 'undefined' ? window : this);
