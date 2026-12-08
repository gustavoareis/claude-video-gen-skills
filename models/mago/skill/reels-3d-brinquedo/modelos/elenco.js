// =====================================================================
// ELENCO DA SÉRIE — fonte única da aparência dos personagens e cenários
// recorrentes. Este arquivo é colado SEM ALTERAÇÕES dentro do HTML de
// cada episódio, entre os marcadores:
//   // ==== ELENCO (copiado de elenco.js) ====
//   // ==== FIM DO ELENCO ====
// Depende de THREE já estar em escopo (import * as THREE from '...').
//
// Para acrescentar um personagem: adicione uma ficha em FICHAS.
// Para acrescentar um cenário recorrente: adicione uma função em CENARIOS.
// Nunca mude uma ficha existente sem registrar no cânone do serie.md.
// =====================================================================

const elenco = (() => {
  // ---------- Fichas dos personagens (dados, não código) ----------
  // Formato de uma ficha (exemplo comentado — o elenco começa vazio):
  //
  // protagonista: {
  //   nome: 'Nome do mascote',
  //   estreia: 1,                 // número do episódio de estreia
  //   altura: 1.8,                // altura total em unidades da cena
  //   pele: '#EDB98F',
  //   cabelo: '#6B3E22',  cabeloEstilo: 'curto',   // 'curto' | 'topete' | 'careca' | 'comprido'
  //   camisa: '#E2553B',  calca: '#2F4F8F',  sapato: '#2A2A2A',
  //   olhos: '#1B1B1B',
  //   acessorios: [               // o traço marcante que o público reconhece
  //     { tipo: 'bone', cor: '#2E9C8E', aba: '#1F6F66' },
  //     // tipos: 'bone', 'oculos', 'cachecol', 'gravata', 'mochila', 'chapeu-coco', 'fone'
  //   ],
  // },
  const FICHAS = {
    // (vazio — o episódio 1 cria o protagonista aqui)
  };

  // ---------- Cenários recorrentes ----------
  // Cada função recebe THREE-helpers e devolve um THREE.Group.
  const CENARIOS = {
    // ex.: casaDoProtagonista: (h) => { const g = new THREE.Group(); ...; return g; },
  };

  // ---------- Construtores (não mexer depois do episódio 1) ----------
  const matCache = new Map();
  const mat = (cor) => {
    if (!matCache.has(cor)) matCache.set(cor, new THREE.MeshLambertMaterial({ color: cor }));
    return matCache.get(cor);
  };
  const caixa = (w, h, d, cor) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(cor));
    m.castShadow = true; m.receiveShadow = true;
    return m;
  };
  const cil = (r, h, cor, seg = 14) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat(cor));
    m.castShadow = true;
    return m;
  };
  const esfera = (r, cor, seg = 16) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg >> 1)), mat(cor));
    m.castShadow = true;
    return m;
  };
  const helpers = { mat, caixa, cil, esfera };

  const ACESSORIOS = {
    bone: (a, u) => {
      const g = new THREE.Group();
      const copa = esfera(u * 0.36, a.cor); copa.scale.set(1, 0.55, 1); copa.position.y = u * 0.2;
      const aba = caixa(u * 0.5, u * 0.04, u * 0.34, a.aba || a.cor); aba.position.set(0, u * 0.12, u * 0.36);
      g.add(copa, aba); return g;
    },
    oculos: (a, u) => {
      const g = new THREE.Group();
      const l = caixa(u * 0.2, u * 0.13, u * 0.03, a.cor); l.position.set(-u * 0.14, 0, u * 0.36);
      const r = l.clone(); r.position.x = u * 0.14;
      const ponte = caixa(u * 0.08, u * 0.025, u * 0.03, a.cor); ponte.position.set(0, 0, u * 0.36);
      g.add(l, r, ponte); g.position.y = -u * 0.02; return g;
    },
    cachecol: (a, u) => {
      const g = new THREE.Group();
      const anel = new THREE.Mesh(new THREE.TorusGeometry(u * 0.25, u * 0.07, 8, 16), mat(a.cor));
      anel.rotation.x = Math.PI / 2; anel.castShadow = true;
      const ponta = caixa(u * 0.12, u * 0.35, u * 0.06, a.cor); ponta.position.set(u * 0.12, -u * 0.18, u * 0.24);
      g.add(anel, ponta); return g;
    },
    gravata: (a, u) => { const t = caixa(u * 0.1, u * 0.4, u * 0.03, a.cor); t.position.z = u * 0.01; return t; },
    mochila: (a, u) => caixa(u * 0.5, u * 0.6, u * 0.22, a.cor),
    'chapeu-coco': (a, u) => {
      const g = new THREE.Group();
      const aba = cil(u * 0.48, u * 0.04, a.cor, 20);
      const copa = cil(u * 0.3, u * 0.32, a.cor, 20); copa.position.y = u * 0.18;
      g.add(aba, copa); return g;
    },
    fone: (a, u) => {
      const g = new THREE.Group();
      const arco = new THREE.Mesh(new THREE.TorusGeometry(u * 0.42, u * 0.035, 6, 20, Math.PI), mat(a.cor));
      const l = cil(u * 0.12, u * 0.08, a.cor); l.rotation.z = Math.PI / 2; l.position.x = -u * 0.42;
      const r = l.clone(); r.position.x = u * 0.42;
      g.add(arco, l, r); return g;
    },
  };

  // Humanoide de blocos: cabeça ≈ 1/3 da altura, corpo-caixa, membros-cilindro.
  // Devolve um Group com .partes para animar (cabeca, bracoE/D, pernaE/D, boca).
  function humanoide(f) {
    const H = f.altura || 1.8;
    const u = H / 3;                         // tamanho da cabeça
    const g = new THREE.Group();
    const p = {};

    const pernaH = H * 0.3, troncoH = H * 0.33;
    const mkPerna = (x) => {
      const piv = new THREE.Group(); piv.position.set(x, pernaH, 0);
      const perna = cil(u * 0.13, pernaH, f.calca); perna.position.y = -pernaH / 2;
      const pe = caixa(u * 0.3, u * 0.16, u * 0.42, f.sapato || '#2A2A2A'); pe.position.set(0, -pernaH + u * 0.08, u * 0.06);
      piv.add(perna, pe); return piv;
    };
    p.pernaE = mkPerna(-u * 0.2); p.pernaD = mkPerna(u * 0.2);

    p.tronco = caixa(u * 0.9, troncoH, u * 0.5, f.camisa);
    p.tronco.position.y = pernaH + troncoH / 2;
    const quadril = caixa(u * 0.9, u * 0.18, u * 0.5, f.calca); quadril.position.y = pernaH + u * 0.05;

    const mkBraco = (x) => {
      const piv = new THREE.Group(); piv.position.set(x, pernaH + troncoH - u * 0.08, 0);
      const manga = cil(u * 0.12, troncoH * 0.35, f.camisa); manga.position.y = -troncoH * 0.17;
      const braco = cil(u * 0.1, troncoH * 0.6, f.pele); braco.position.y = -troncoH * 0.62;
      const mao = esfera(u * 0.13, f.pele); mao.position.y = -troncoH * 0.95;
      piv.add(manga, braco, mao); return piv;
    };
    p.bracoE = mkBraco(-u * 0.58); p.bracoD = mkBraco(u * 0.58);

    p.cabeca = new THREE.Group();
    p.cabeca.position.y = pernaH + troncoH + u * 0.5;
    const cranio = caixa(u * 0.78, u * 0.86, u * 0.72, f.pele);
    const olhoE = esfera(u * 0.06, f.olhos || '#1B1B1B', 10); olhoE.position.set(-u * 0.16, u * 0.06, u * 0.36);
    const olhoD = olhoE.clone(); olhoD.position.x = u * 0.16;
    const sobE = caixa(u * 0.14, u * 0.03, u * 0.02, f.cabelo || '#3A2414'); sobE.position.set(-u * 0.16, u * 0.18, u * 0.365);
    const sobD = sobE.clone(); sobD.position.x = u * 0.16;
    p.boca = caixa(u * 0.18, u * 0.04, u * 0.02, '#7A2E2E'); p.boca.position.set(0, -u * 0.16, u * 0.365);
    p.cabeca.add(cranio, olhoE, olhoD, sobE, sobD, p.boca);

    const est = f.cabeloEstilo || 'curto';
    if (est !== 'careca' && f.cabelo) {
      const topo = caixa(u * 0.82, u * 0.2, u * 0.76, f.cabelo); topo.position.y = u * 0.42;
      const nuca = caixa(u * 0.82, u * 0.5, u * 0.12, f.cabelo); nuca.position.set(0, u * 0.2, -u * 0.34);
      p.cabeca.add(topo, nuca);
      if (est === 'topete') { const t = caixa(u * 0.4, u * 0.18, u * 0.3, f.cabelo); t.position.set(0, u * 0.58, u * 0.18); p.cabeca.add(t); }
      if (est === 'comprido') { const c = caixa(u * 0.9, u * 0.7, u * 0.2, f.cabelo); c.position.set(0, -u * 0.05, -u * 0.32); p.cabeca.add(c); }
    }

    for (const a of f.acessorios || []) {
      const fab = ACESSORIOS[a.tipo];
      if (!fab) continue;
      const obj = fab(a, u);
      if (['bone', 'chapeu-coco', 'fone'].includes(a.tipo)) { obj.position.y += u * 0.38; p.cabeca.add(obj); }
      else if (a.tipo === 'oculos') { obj.position.y += u * 0.06; p.cabeca.add(obj); }
      else if (a.tipo === 'cachecol') { obj.position.y = pernaH + troncoH; g.add(obj); }
      else if (a.tipo === 'gravata') { obj.position.set(0, pernaH + troncoH * 0.62, u * 0.26); g.add(obj); }
      else if (a.tipo === 'mochila') { obj.position.set(0, pernaH + troncoH * 0.55, -u * 0.36); g.add(obj); }
    }

    g.add(p.pernaE, p.pernaD, quadril, p.tronco, p.bracoE, p.bracoD, p.cabeca);
    g.userData.partes = p;
    g.userData.ficha = f;
    return g;
  }

  // Poses/animações de apoio, todas determinísticas a partir de t (segundos).
  const anim = {
    andar(per, t, vel = 1) {
      const p = per.userData.partes, s = Math.sin(t * 7 * vel);
      p.pernaE.rotation.x = s * 0.5; p.pernaD.rotation.x = -s * 0.5;
      p.bracoE.rotation.x = -s * 0.45; p.bracoD.rotation.x = s * 0.45;
      per.rotation.z = Math.sin(t * 7 * vel) * 0.05;
    },
    falar(per, t) { const p = per.userData.partes; p.boca.scale.y = 1 + 2.5 * Math.max(0, Math.sin(t * 18)); },
    apontar(per, k = 1, lado = 'D') { const b = per.userData.partes['braco' + lado]; b.rotation.x = -1.5 * k; },
    acenar(per, t) { const b = per.userData.partes.bracoD; b.rotation.z = 2.6; b.rotation.x = Math.sin(t * 9) * 0.35; },
    pulo(per, t0, t, alt = 0.35) {
      const k = (t - t0) / 0.45;
      per.position.y = k > 0 && k < 1 ? Math.sin(k * Math.PI) * alt : 0;
    },
    neutro(per) {
      const p = per.userData.partes;
      for (const n of ['pernaE', 'pernaD', 'bracoE', 'bracoD']) p[n].rotation.set(0, 0, 0);
      p.boca.scale.y = 1; per.rotation.z = 0;
    },
  };

  return {
    fichas: FICHAS,
    lista: () => Object.keys(FICHAS),
    criar: (id) => {
      if (!FICHAS[id]) throw new Error('Personagem não está no elenco: ' + id);
      return humanoide(FICHAS[id]);
    },
    cenario: (id) => {
      if (!CENARIOS[id]) throw new Error('Cenário não está no elenco: ' + id);
      return CENARIOS[id](helpers);
    },
    humanoide,   // para figurantes de um episódio só (não entram no elenco)
    helpers,
    anim,
  };
})();
