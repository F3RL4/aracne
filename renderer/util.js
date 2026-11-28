// Utilitários compartilhados (matemática e projeção pseudo-3D).
(function () {
  const TAU = Math.PI * 2;

  const U = {
    TAU,
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp: (a, b, t) => a + (b - a) * t,
    rand: (a, b) => a + Math.random() * (b - a),
    chance: (p) => Math.random() < p,
    pick: (arr) => arr[(Math.random() * arr.length) | 0],
    dist: (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay),
    angDiff(a, b) {
      let d = (b - a) % TAU;
      if (d > Math.PI) d -= TAU;
      if (d < -Math.PI) d += TAU;
      return d;
    },
    approach(v, target, step) {
      if (v < target) return Math.min(target, v + step);
      return Math.max(target, v - step);
    },
    easeInOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    easeOut: (t) => 1 - (1 - t) * (1 - t),

    // Câmera levemente oblíqua: altura (z) desloca o ponto para cima na tela.
    PROJ_X: -0.08,
    PROJ_Y: -0.3,
    // Luz vinda de cima/esquerda: a sombra vai para baixo/direita conforme a altura.
    SHADOW_X: 0.55,
    SHADOW_Y: 0.75,
    px(x, z) { return x + z * U.PROJ_X; },
    py(y, z) { return y + z * U.PROJ_Y; },
    sx(x, z) { return x + z * U.SHADOW_X; },
    sy(y, z) { return y + z * U.SHADOW_Y; },

    // Ruído suave 1D barato (soma de senos) para movimentos orgânicos.
    wobble(t, seed) {
      return (
        Math.sin(t * 1.7 + seed) * 0.5 +
        Math.sin(t * 3.1 + seed * 2.3) * 0.3 +
        Math.sin(t * 5.3 + seed * 4.1) * 0.2
      );
    },

    // Gerador pseudoaleatório determinístico (para detalhes estáveis por aranha).
    rng(seed) {
      let s = seed >>> 0 || 1;
      return () => {
        s ^= s << 13; s >>>= 0;
        s ^= s >> 17;
        s ^= s << 5; s >>>= 0;
        return s / 4294967296;
      };
    },
  };

  window.U = U;
})();
