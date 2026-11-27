/* Mandala Disk — site açılışı için hafif 3B sahne (three.js r128, oyunun yerel kopyası).
   Ölçüler oyunla aynı (R_TOP 3,0 · duvar 2,77-3,0 · mızrak 1,389-2,915). Ahşap dokusu oyunun üretecinden önceden pişirilmiş (ahsap.jpg).
   Kullanım: var s = MandalaSahne.kur(canvas, { tema:'ahsap', elle:false, ... });  s.diyarKonum(0..5);  s.firlat();  s.olay = fn; */
(function () {
  'use strict';
  var TAU = Math.PI * 2, R_TOP = 3.0, RIM_IN = 2.77, RIM_H = 0.60, MZ_X0 = 1.389, MZ_X1 = 2.915, HEAD_L = 0.40;
  var DIZI = ['ahsap', 'buz', 'ates', 'orman', 'cark', 'kum'];
  // ust/kenar: doku çarpanı · yayim/yg: oyma mandala ışıması · parca: toz rengi · py: toz yönü · isik/gok: ışık renkleri
  var TEMA = {
    ahsap: { ust: '#ffffff', kenar: '#ffffff', yayim: '#000000', yg: 0, parca: '#ffe7a6', py: [0.02, 0.16, 0], isik: '#fff2dc', gok: '#dff3ee' },
    buz: { ust: '#bfe2ff', kenar: '#93bcd8', yayim: '#49a8ff', yg: 0.55, parca: '#ffffff', py: [0.12, -0.75, 0], isik: '#e6f4ff', gok: '#cfeaff' },
    ates: { ust: '#ff9d73', kenar: '#7a3b28', yayim: '#ff5a14', yg: 1.25, parca: '#ffb24a', py: [0.0, 1.1, 0], isik: '#ffd9b8', gok: '#ffc7a0' },
    orman: { ust: '#c3d79a', kenar: '#56703f', yayim: '#3d7a2a', yg: 0.25, parca: '#a6e87c', py: [0.35, -0.22, 0.1], isik: '#f2ffd9', gok: '#d6f0c0' },
    cark: { ust: '#e9cf9c', kenar: '#b98f4e', yayim: '#ffc35a', yg: 0.5, parca: '#ffd98a', py: [0.0, 0.3, 0], isik: '#fff0d0', gok: '#f0e2c4' },
    kum: { ust: '#ffe0a6', kenar: '#d2a86c', yayim: '#c07a1e', yg: 0.2, parca: '#f8dc9a', py: [0.9, 0.05, 0.1], isik: '#fff3d6', gok: '#ffe9c0' },
    gece: { ust: '#4a4a86', kenar: '#3a3a70', yayim: '#ffc861', yg: 1.5, parca: '#cfd6ff', py: [0.0, 0.05, 0], isik: '#c9d2ff', gok: '#7f86d8' }
  };

  function rng(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function gurultu(seed, S) {
    var r = rng(seed), g = new Float32Array(S * S), i; for (i = 0; i < g.length; i++) g[i] = r();
    var M = S - 1, at = function (i, j) { return g[(j & M) * S + (i & M)]; }, sm = function (t) { return t * t * (3 - 2 * t); };
    return function (x, y) {
      var i = Math.floor(x), j = Math.floor(y), fx = sm(x - i), fy = sm(y - j);
      var a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1);
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    };
  }
  function tuval(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function dusukMu() {
    var n = navigator, cek = n.hardwareConcurrency || 4, bel = n.deviceMemory || 4;
    return cek <= 4 || bel <= 3;
  }
  function aciFark(a, b) { var d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
  function yum(t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); }

  function kur(canvas, o) {
    o = o || {};
    var T = window.THREE;
    var dusuk = o.dusuk != null ? o.dusuk : dusukMu();
    var kucukEkran = Math.min(window.innerWidth, window.innerHeight) < 520;
    var azHareket = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var kokYol = o.kok || '';
    var egim = o.egim != null ? o.egim : 0.74, fov = o.fov || 30, bosluk = o.bosluk || 1.12, hiz = (o.hiz != null ? o.hiz : 0.7) * (azHareket ? 0.35 : 1);
    var golgeli = !dusuk && o.golge !== false;
    var SEG = dusuk ? 56 : 112;

    var renderer = new T.WebGLRenderer({ canvas: canvas, alpha: true, antialias: !dusuk, powerPreference: 'high-performance' });
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dusuk ? 1.25 : kucukEkran ? 1.6 : 2));
    if (golgeli) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; }
    var scene = new T.Scene(), cam = new T.PerspectiveCamera(fov, 1, 0.5, 80);

    /* ortam yansıması: küçük renk geçişli küre → PMREM (çelik uç ve çiviler kararmasın) */
    (function () {
      var c = tuval(16, 128), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, '#f4f1ea'); g.addColorStop(0.3, '#b9b2a2'); g.addColorStop(0.55, '#5c605c'); g.addColorStop(1, '#101616');
      x.fillStyle = g; x.fillRect(0, 0, 16, 128);
      var es = new T.Scene(), tx = new T.CanvasTexture(c);
      es.add(new T.Mesh(new T.SphereGeometry(10, 24, 12), new T.MeshBasicMaterial({ map: tx, side: T.BackSide })));
      var p = new T.PMREMGenerator(renderer); scene.environment = p.fromScene(es, 0.03).texture; p.dispose(); tx.dispose();
    })();

    var yarim = new T.HemisphereLight('#dff3ee', '#3a2a1c', 0.6); scene.add(yarim);
    var gunes = new T.DirectionalLight('#fff2dc', 1.05); gunes.position.set(-4.5, 9, 5); scene.add(gunes);
    if (golgeli) {
      gunes.castShadow = true; gunes.shadow.mapSize.set(1024, 1024); gunes.shadow.bias = -0.0006; gunes.shadow.normalBias = 0.02; gunes.shadow.radius = 3;
      var sc = gunes.shadow.camera; sc.left = -4.2; sc.right = 4.2; sc.top = 4.2; sc.bottom = -4.2; sc.near = 2; sc.far = 22;
    }
    var kenarIsik = new T.DirectionalLight('#9fd8ff', 0.35); kenarIsik.position.set(5, 3, -6); scene.add(kenarIsik);
    var korIsik = new T.PointLight('#ff6a1e', 0, 9); korIsik.position.set(0, 1.4, 0); scene.add(korIsik);

    var kok = new T.Group(); scene.add(kok);
    var tilt = new T.Group(); kok.add(tilt);
    var disk = new T.Group(); tilt.add(disk);

    /* ---- dokular ---- */
    var BARK = (function () {
      var W = 512, H = 128, cv = tuval(W, H), x = cv.getContext('2d'), img = x.createImageData(W, H), d = img.data, n = gurultu(401, 64), m = gurultu(977, 256);
      for (var py = 0; py < H; py++) for (var px = 0; px < W; px++) {
        var u = px / W, v = py / H, sirt = n(u * 64, v * 4), ince = m(u * 256, v * 64) - 0.5;
        var yarik = Math.pow(Math.max(0, 0.42 - sirt) / 0.42, 1.5), k = (1 - yarik * 0.75) * (0.85 + ince * 0.3), q = (py * W + px) * 4;
        d[q] = 96 * k; d[q + 1] = 72 * k; d[q + 2] = 54 * k; d[q + 3] = 255;
      }
      x.putImageData(img, 0, 0);
      var t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(10, 1); t.encoding = T.sRGBEncoding; return t;
    })();
    var MANDALA = (function () {           // oyma mandala çizgileri (ışıma haritası): diyarlarda parlar, ahşapta kapalı
      var N = dusuk ? 256 : 512, cv = tuval(N, N), x = cv.getContext('2d'), c = N / 2;
      x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.strokeStyle = '#fff'; x.lineCap = 'round';
      x.shadowColor = '#fff'; x.shadowBlur = N / 60;
      function halka(n, r0, r1, en, w) {
        x.lineWidth = w;
        for (var i = 0; i < n; i++) {
          var a = i * TAU / n, ax = Math.cos(a), ay = Math.sin(a), tx = -ay, ty = ax, rm = (r0 + r1) / 2;
          x.beginPath(); x.moveTo(c + ax * r0, c + ay * r0);
          x.quadraticCurveTo(c + ax * rm + tx * en, c + ay * rm + ty * en, c + ax * r1, c + ay * r1);
          x.quadraticCurveTo(c + ax * rm - tx * en, c + ay * rm - ty * en, c + ax * r0, c + ay * r0); x.stroke();
        }
      }
      var u = N / 512;
      halka(8, 16 * u, 96 * u, 30 * u, 2.6 * u); halka(16, 92 * u, 168 * u, 26 * u, 2.2 * u); halka(24, 160 * u, 232 * u, 22 * u, 2 * u);
      x.lineWidth = 2 * u; [14, 96, 166, 238].forEach(function (r) { x.beginPath(); x.arc(c, c, r * u, 0, TAU); x.stroke(); });
      return new T.CanvasTexture(cv);
    })();
    var NOKTA = (function () {
      var cv = tuval(64, 64), x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(cv);
    })();

    /* ---- disk gövdesi ---- */
    var ustTaban = new T.Color('#b98a58'), ustYuklu = false;
    var topMat = new T.MeshStandardMaterial({ color: '#b98a58', roughness: 0.72, metalness: 0, emissive: '#000000', emissiveMap: MANDALA });
    var sideMat = new T.MeshStandardMaterial({ color: '#2A2420', roughness: 0.8 });
    var topMesh = new T.Mesh(new T.CylinderGeometry(R_TOP - 0.04, R_TOP - 0.04, 0.22, SEG), [sideMat, topMat, sideMat]);
    topMesh.position.y = -0.11; topMesh.receiveShadow = true; disk.add(topMesh);
    new T.TextureLoader().load(kokYol + (dusuk || kucukEkran ? 'ahsap_k.jpg' : 'ahsap.jpg'), function (t) {
      t.encoding = T.sRGBEncoding; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      topMat.map = t; if (!dusuk) { topMat.bumpMap = t; topMat.bumpScale = 0.016; }
      topMat.needsUpdate = true; ustTaban.set('#ffffff'); ustYuklu = true; kirli = true;
    });
    var rimMat = new T.MeshStandardMaterial({ color: '#ffffff', map: BARK, roughness: 0.86, side: T.DoubleSide });
    var PROFIL = [[RIM_IN, 0], [RIM_IN, RIM_H - 0.02], [RIM_IN + 0.025, RIM_H], [R_TOP - 0.02, RIM_H], [R_TOP + 0.004, RIM_H - 0.025],
      [R_TOP + 0.004, -0.19], [R_TOP - 0.03, -0.225], [R_TOP - 0.04, -0.225]].map(function (p) { return new T.Vector2(p[0], p[1]); });
    var rim = new T.Mesh(new T.LatheGeometry(PROFIL, SEG), rimMat); rim.castShadow = true; rim.receiveShadow = true; disk.add(rim);
    var altin = new T.MeshStandardMaterial({ color: '#D9B36C', metalness: 1, roughness: 0.3 });
    var demir = new T.MeshStandardMaterial({ color: '#6b6f76', metalness: 1, roughness: 0.42 });
    (function () {
      var n = dusuk ? 36 : 72, st = new T.InstancedMesh(new T.SphereGeometry(0.034, 10, 5, 0, TAU, 0, Math.PI / 2), altin, n), m = new T.Matrix4();
      for (var i = 0; i < n; i++) { var a = i * TAU / n, r = (RIM_IN + R_TOP) / 2; m.makeScale(1, 0.6, 1).setPosition(Math.cos(a) * r, RIM_H, -Math.sin(a) * r); st.setMatrixAt(i, m); }
      disk.add(st);
      var hg = new T.TorusGeometry(0.115, 0.024, 8, 18), pts = [];
      for (i = 0; i < 10; i++) {
        var h = new T.Mesh(hg, demir), b = i * TAU / 10; h.position.set(Math.cos(b) * 3.035, -0.2, -Math.sin(b) * 3.035); h.rotation.y = b + Math.PI / 2; disk.add(h);
        for (var k = 0; k < 4; k++) { var c = (i + k / 4) * TAU / 10, s = Math.sin(Math.PI * k / 4); pts.push(new T.Vector3(Math.cos(c) * (3.07 + s * 0.03), -0.3 - s * 0.24, -Math.sin(c) * (3.07 + s * 0.03))); }
      }
      var halat = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), dusuk ? 90 : 180, 0.034, 6, true),
        new T.MeshStandardMaterial({ color: '#94753f', roughness: 1 }));
      disk.add(halat);
    })();

    /* ---- mızrak ---- */
    var sapMat = new T.MeshStandardMaterial({ color: '#b07a3e', roughness: 0.7 });
    var celik = new T.MeshStandardMaterial({ color: '#c6ccd4', metalness: 1, roughness: 0.3, envMapIntensity: 1.6 });
    var MX0 = MZ_X0 + 0.08, MX1 = MZ_X1 - HEAD_L - 0.04, SR = 0.07;
    var SAP_G = new T.CylinderGeometry(SR, SR, MX1 - MX0, dusuk ? 8 : 14, 1), HALKA_G = new T.CylinderGeometry(SR * 1.5, SR * 1.5, 0.06, dusuk ? 8 : 14, 1);
    var DIP_G = new T.SphereGeometry(SR * 1.25, 10, 8);
    var UC_G = new T.LatheGeometry([[0, 0], [0.06, 0.004], [0.115, 0.07], [0.105, 0.14], [0.075, 0.24], [0.04, 0.33], [0, HEAD_L]].map(function (p) { return new T.Vector2(p[0], p[1]); }), dusuk ? 10 : 20);
    function mizrakYap() {
      var g = new T.Group(), ic = new T.Group(); g.add(ic);
      var sap = new T.Mesh(SAP_G, sapMat); sap.rotation.z = -Math.PI / 2; sap.position.x = (MX0 + MX1) / 2;
      var hl = new T.Mesh(HALKA_G, celik); hl.rotation.z = -Math.PI / 2; hl.position.x = MX1 + 0.02;
      var uc = new T.Mesh(UC_G, celik); uc.rotation.z = -Math.PI / 2; uc.scale.set(0.34, 1, 1); uc.position.x = MZ_X1 - HEAD_L;
      var dip = new T.Mesh(DIP_G, celik); dip.position.x = MX0;
      [sap, hl, uc, dip].forEach(function (m) { m.castShadow = true; ic.add(m); });
      ic.position.y = SR + 0.005; g.visible = false;
      return { g: g, ic: ic, durum: 'bos', t: 0, aci: 0, kes: false };
    }
    var atisGrup = new T.Group(); tilt.add(atisGrup);
    var MIZ = []; for (var mi = 0; mi < 14; mi++) { var mz = mizrakYap(); MIZ.push(mz); atisGrup.add(mz.g); }
    var AF = 1.213;                          // atış yönü (sahnede sabit): ekranın üst-sağına doğru

    /* ---- karpuz ---- */
    var KR = 0.66, KY = 0.60, KRAD = 1.72;
    var karpuzGrup = new T.Group(), yarimA = new T.Group(), yarimB = new T.Group();
    (function () {
      var cv = tuval(256, 128), x = cv.getContext('2d'), r = rng(77), i, y;
      x.fillStyle = '#3f9a3a'; x.fillRect(0, 0, 256, 128);
      for (i = 0; i < 12; i++) {
        var cx = i * 256 / 12 + 10; x.strokeStyle = '#17541f'; x.lineWidth = 9 + r() * 4; x.beginPath();
        for (y = 0; y <= 128; y += 6) { var px = cx + Math.sin(y * 0.35 + i) * 3.2 + (r() - 0.5) * 3; if (y) x.lineTo(px, y); else x.moveTo(px, y); }
        x.stroke();
      }
      var kab = new T.CanvasTexture(cv); kab.encoding = T.sRGBEncoding; kab.wrapS = T.RepeatWrapping;
      var cv2 = tuval(256, 256), z = cv2.getContext('2d'), g = z.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, '#ff5a5f'); g.addColorStop(0.72, '#ee2f3f'); g.addColorStop(0.8, '#ff9c9c'); g.addColorStop(0.86, '#f3f7d6'); g.addColorStop(0.93, '#bfe29a'); g.addColorStop(1, '#2f7d32');
      z.fillStyle = g; z.fillRect(0, 0, 256, 256); z.fillStyle = '#2a1410';
      for (i = 0; i < 22; i++) { var a = r() * TAU, rr = 34 + r() * 52; z.save(); z.translate(128 + Math.cos(a) * rr, 128 + Math.sin(a) * rr); z.rotate(a + Math.PI / 2); z.beginPath(); z.ellipse(0, 0, 3.4, 6.2, 0, 0, TAU); z.fill(); z.restore(); }
      var ic = new T.CanvasTexture(cv2); ic.encoding = T.sRGBEncoding;
      var kabMat = new T.MeshStandardMaterial({ map: kab, roughness: 0.42 }), icMat = new T.MeshStandardMaterial({ map: ic, roughness: 0.5 });
      var yg = new T.SphereGeometry(KR, dusuk ? 20 : 32, dusuk ? 12 : 18, 0, Math.PI), cg = new T.CircleGeometry(KR, dusuk ? 20 : 32);
      [yarimA, yarimB].forEach(function (h, j) {
        var m = new T.Mesh(yg, kabMat), c = new T.Mesh(cg, icMat); c.rotation.y = Math.PI; m.castShadow = c.castShadow = true;
        var ic2 = new T.Group(); ic2.add(m); ic2.add(c); if (j) ic2.rotation.y = Math.PI; h.add(ic2); karpuzGrup.add(h);
      });
      karpuzGrup.scale.set(1, 0.9, 1); disk.add(karpuzGrup);
    })();
    var karpuz = { durum: 'yok', t: 0.85, aci: 0 };
    karpuzGrup.visible = false;

    /* ---- sıçrama (karpuz suyu / altın toz) ---- */
    var SN = dusuk ? 28 : 56, sPos = new Float32Array(SN * 3), sHiz = new Float32Array(SN * 3), sOmur = 0;
    var sGeo = new T.BufferGeometry(); sGeo.setAttribute('position', new T.BufferAttribute(sPos, 3));
    var sMat = new T.PointsMaterial({ color: '#ff3347', size: 0.2, map: NOKTA, transparent: true, depthWrite: false, opacity: 0 });
    var sicrama = new T.Points(sGeo, sMat); sicrama.frustumCulled = false; sicrama.visible = false; kok.add(sicrama);
    var gv = new T.Vector3();
    function patlat(v, renk, guc, boy) {
      sMat.color.set(renk); sMat.size = boy; sOmur = 1; sicrama.visible = true;
      for (var i = 0; i < SN; i++) {
        var a = Math.random() * TAU, e = Math.random() * 1.3, s = guc * (0.4 + Math.random() * 0.8);
        sPos[i * 3] = v.x; sPos[i * 3 + 1] = v.y; sPos[i * 3 + 2] = v.z;
        sHiz[i * 3] = Math.cos(a) * Math.cos(e) * s; sHiz[i * 3 + 1] = Math.sin(e) * s + 1.2; sHiz[i * 3 + 2] = Math.sin(a) * Math.cos(e) * s;
      }
    }

    /* ---- havada süzülen toz / kar / kıvılcım ---- */
    var PN = o.parca === false ? 0 : (dusuk ? 60 : 140), pPos = new Float32Array(PN * 3), pTohum = new Float32Array(PN), parcalar = null, pMat = null, pYon = new T.Vector3();
    if (PN) {
      for (var pi = 0; pi < PN; pi++) { pPos[pi * 3] = (Math.random() - 0.5) * 16; pPos[pi * 3 + 1] = Math.random() * 9 - 3; pPos[pi * 3 + 2] = (Math.random() - 0.5) * 14; pTohum[pi] = Math.random() * 100; }
      var pGeo = new T.BufferGeometry(); pGeo.setAttribute('position', new T.BufferAttribute(pPos, 3));
      pMat = new T.PointsMaterial({ color: '#ffe7a6', size: o.parcaBoy || 0.13, map: NOKTA, transparent: true, depthWrite: false, opacity: 0.85, blending: o.parcaDuz ? T.NormalBlending : T.AdditiveBlending });
      parcalar = new T.Points(pGeo, pMat); parcalar.frustumCulled = false; scene.add(parcalar);
    }

    /* ---- diyar süsleri: ağırlıkla büyüyüp küçülür ---- */
    var SUS = {};
    function susGrup(ad, ebeveyn) { var g = new T.Group(); g.visible = false; g.scale.setScalar(0.001); (ebeveyn || disk).add(g); SUS[ad] = { g: g, w: 0 }; return g; }
    (function () {
      var r = rng(4242), i, a, m;
      var buz = susGrup('buz'), buzMat = new T.MeshStandardMaterial({ color: '#cdeeff', emissive: '#3d8fd6', emissiveIntensity: 0.35, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.9, flatShading: true });
      var kg = new T.OctahedronGeometry(0.2, 0);
      for (i = 0; i < 14; i++) {
        a = i * TAU / 14 + (r() - 0.5) * 0.2; m = new T.Mesh(kg, buzMat); var b = 0.7 + r() * 1.3;
        m.scale.set(0.7 * b, 2.1 * b, 0.7 * b); m.position.set(Math.cos(a) * 2.9, RIM_H + 0.2 * b, -Math.sin(a) * 2.9); m.rotation.set((r() - 0.5) * 0.7, r() * 3, (r() - 0.5) * 0.7); m.castShadow = true; buz.add(m);
      }
      var ates = susGrup('ates'), alev = new T.MeshBasicMaterial({ color: '#ff8a2a', transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false });
      var ag = new T.ConeGeometry(0.17, 0.75, 7); ag.translate(0, 0.375, 0);
      for (i = 0; i < 16; i++) { a = i * TAU / 16; m = new T.Mesh(ag, alev); m.position.set(Math.cos(a) * 2.89, RIM_H - 0.02, -Math.sin(a) * 2.89); m.userData.f = r() * 10; ates.add(m); }
      var orman = susGrup('orman'), diken = new T.MeshStandardMaterial({ color: '#3f5a2a', roughness: 0.8, flatShading: true }), sarm = new T.MeshStandardMaterial({ color: '#4f8a34', roughness: 0.75 });
      var dg = new T.ConeGeometry(0.085, 0.62, 6); dg.translate(0, 0.31, 0);
      for (i = 0; i < 22; i++) {
        a = i * TAU / 22; m = new T.Mesh(dg, diken); m.position.set(Math.cos(a) * 3.02, 0.28 + (i % 2) * 0.16, -Math.sin(a) * 3.02);
        m.rotation.y = a; m.rotation.z = -(0.95 + r() * 0.5); m.rotation.order = 'YZX'; m.castShadow = true; orman.add(m);
      }
      var sp = []; for (i = 0; i < 60; i++) { a = i * TAU / 60; sp.push(new T.Vector3(Math.cos(a) * 3.05, 0.2 + Math.sin(a * 5) * 0.2, -Math.sin(a) * 3.05)); }
      orman.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(sp, true), 120, 0.055, 6, true), sarm));
      var cark = susGrup('cark', kok), bronz = new T.MeshStandardMaterial({ color: '#9a6a2c', metalness: 0.85, roughness: 0.5 });
      var sh = new T.Shape(), n = 22, q;
      for (i = 0; i <= n * 4; i++) { a = i / (n * 4) * TAU + (i % 2 ? 0.012 : -0.012); q = (i % 4 < 2) ? 4.05 : 3.66; if (i) sh.lineTo(Math.cos(a) * q, Math.sin(a) * q); else sh.moveTo(Math.cos(a) * q, Math.sin(a) * q); }
      var del = new T.Path(); del.absarc(0, 0, 3.22, 0, TAU, true); sh.holes.push(del);
      var cg = new T.ExtrudeGeometry(sh, { depth: 0.24, bevelEnabled: false, curveSegments: 40 }); cg.rotateX(-Math.PI / 2);
      m = new T.Mesh(cg, bronz); m.position.y = -0.62; m.castShadow = true; cark.add(m); SUS.cark.don = m;
      var kum = susGrup('kum', kok), kumMat = new T.MeshStandardMaterial({ color: '#8f6a38', roughness: 1 });
      m = new T.Mesh(new T.TorusGeometry(3.25, 0.85, 10, 48), kumMat); m.rotation.x = Math.PI / 2; m.scale.set(1, 1, 0.3); m.position.y = -0.62; kum.add(m);
      for (i = 0; i < 5; i++) { a = r() * TAU; m = new T.Mesh(new T.SphereGeometry(0.9 + r() * 0.5, 14, 8), kumMat); m.scale.y = 0.32; m.position.set(Math.cos(a) * 3.9, -0.75, Math.sin(a) * 3.9); kum.add(m); }
    })();

    /* ---- tema karışımı ---- */
    var konum = (typeof o.tema === 'number') ? o.tema : 0, sabitTema = (typeof o.tema === 'string' && o.tema !== 'ahsap') ? o.tema : null, kirli = true;
    var cA = new T.Color(), cB = new T.Color();
    function kar(alan, a, b, k, hedef) { cA.set(a[alan]); cB.set(b[alan]); hedef.copy(cA).lerp(cB, k); }
    var yg = 0;
    function temaUygula() {
      var a, b, k;
      if (sabitTema) { a = b = TEMA[sabitTema]; k = 0; }
      else { var p = Math.max(0, Math.min(DIZI.length - 1, konum)), i = Math.floor(p); k = yum(p - i); a = TEMA[DIZI[i]]; b = TEMA[DIZI[Math.min(DIZI.length - 1, i + 1)]]; }
      kar('ust', a, b, k, topMat.color); topMat.color.multiply(ustTaban);
      kar('kenar', a, b, k, rimMat.color); kar('yayim', a, b, k, topMat.emissive);
      yg = a.yg + (b.yg - a.yg) * k; kar('isik', a, b, k, gunes.color); kar('gok', a, b, k, yarim.color);
      if (pMat) { kar('parca', a, b, k, pMat.color); pYon.set(a.py[0] + (b.py[0] - a.py[0]) * k, a.py[1] + (b.py[1] - a.py[1]) * k, a.py[2] + (b.py[2] - a.py[2]) * k); }
      for (var ad in SUS) {
        var w = sabitTema ? (sabitTema === ad ? 1 : 0) : Math.max(0, Math.min(1, 1 - Math.abs(konum - DIZI.indexOf(ad)) * 1.7));
        w = yum(w); SUS[ad].w = w; SUS[ad].g.visible = w > 0.01; SUS[ad].g.scale.setScalar(Math.max(0.001, ad === 'cark' || ad === 'kum' ? 0.6 + 0.4 * w : w));
        if (ad === 'cark' || ad === 'kum') SUS[ad].g.position.y = -(1 - w) * 2.2;
      }
      korIsik.intensity = SUS.ates.w * 1.6;
      kirli = false;
    }

    /* ---- oyun canlandırması ---- */
    var sapli = 0, sonAtis = 0, otoBekle = 0, temizT = -1, HEDEF = o.hedef || 9, sarsV = 0, sarsX = 0;
    var api = { olay: null, kok: kok, kareMs: 0, fps: 60, dusuk: dusuk };
    (function () { var n = o.baslangic != null ? o.baslangic : 4; for (var i = 0; i < n; i++) { var m = MIZ[i]; m.durum = 'sapli'; m.aci = AF + 1.25 + i * 0.5 + (i > 1 ? 0.45 : 0); disk.add(m.g); m.g.rotation.y = m.aci; m.g.visible = true; sapli++; } })();
    function olay(t) { if (api.olay) api.olay(t); }
    function bosMu(aL, esik) { for (var i = 0; i < MIZ.length; i++) if (MIZ[i].durum === 'sapli' && Math.abs(aciFark(MIZ[i].aci, aL)) < esik) return false; return true; }
    function bosMizrak() { for (var i = 0; i < MIZ.length; i++) if (MIZ[i].durum === 'bos') return MIZ[i]; return null; }
    function at(aL, kes, sek) {
      var m = bosMizrak(); if (!m) return;
      m.durum = 'ucus'; m.t = 0; m.kes = kes; m.sek = !!sek; m.aci = aL; atisGrup.add(m.g); m.g.rotation.set(0, AF, 0); m.g.scale.setScalar(1); m.ic.rotation.set(0, 0, 0); m.ic.position.set(0, SR + 0.005, 0); m.g.visible = true; sonAtis = 0;
    }
    function karpuzKes() {
      karpuz.durum = 'kesik'; karpuz.t = 0; karpuzGrup.getWorldPosition(gv); kok.worldToLocal(gv); patlat(gv, '#ff2d44', 3.4, 0.24); sarsV += 1.4; olay('kes');
    }
    function temizle() { temizT = 0; gv.set(0, 0.5, 0); patlat(gv, '#ffd76a', 4.2, 0.2); olay('temiz'); }
    api.firlat = function () {
      if (temizT >= 0) return;
      var aL = AF - disk.rotation.y, km = karpuz.durum === 'var' ? Math.abs(aciFark(karpuz.aci, aL)) : 9; otoBekle = 5;
      if (km < 0.26) { at(aL, true); return; }
      if (!bosMu(aL, 0.11)) { at(aL, false, true); return; }
      at(aL, false);
    };
    api.diyarKonum = function (p) { if (Math.abs(p - konum) > 0.002) { konum = p; kirli = true; } };
    api.tema = function (ad) { sabitTema = ad === 'ahsap' ? null : ad; if (!sabitTema) konum = 0; kirli = true; };

    function guncelle(dt, zaman) {
      disk.rotation.y += hiz * dt;
      if (kirli) temaUygula();
      topMat.emissiveIntensity = yg * (0.82 + 0.18 * Math.sin(zaman * 2.1));
      sonAtis += dt; otoBekle -= dt;
      var aL = AF - disk.rotation.y, i, m, k;
      // otomatik atış
      if (!azHareket && o.otomatik !== false && otoBekle <= 0 && temizT < 0) {
        var km = karpuz.durum === 'var' ? Math.abs(aciFark(karpuz.aci, aL)) : (karpuz.durum === 'dogus' ? 0 : 9);
        if (karpuz.durum === 'var' && km < 0.06 && sonAtis > 0.4) at(aL, true);
        else if (sonAtis > 1.2 && km > 0.5 && sapli < HEDEF && bosMu(aL, 0.25)) at(aL, false);
      }
      // mızraklar
      for (i = 0; i < MIZ.length; i++) {
        m = MIZ[i]; if (m.durum === 'bos' || m.durum === 'sapli') continue; m.t += dt;
        if (m.durum === 'ucus') {
          k = Math.min(1, m.t / 0.17); var d = (1 - k * (2 - k)) * 1.9;
          m.g.position.set(-Math.cos(AF) * d, 0, Math.sin(AF) * d); m.g.scale.setScalar(0.55 + 0.45 * Math.min(1, k * 3));
          if (m.kes && k > 0.45 && karpuz.durum === 'var') karpuzKes();
          if (m.sek && k > 0.8) { m.durum = 'sek'; m.t = 0; sarsV += 0.6; olay('sek'); }
          else if (k >= 1) { m.durum = 'sapli'; disk.add(m.g); m.g.position.set(0, 0, 0); m.g.rotation.y = m.aci = AF - disk.rotation.y; sapli++; sarsV += 0.9; olay('sapla'); if (sapli >= HEDEF + (otoBekle > 0 ? 3 : 0)) temizT = -2; }
        } else if (m.durum === 'sek') {           // başka mızrağa çarptı: havaya savrulur
          k = m.t / 0.8; m.ic.position.y = SR + Math.sin(Math.min(1, k) * Math.PI) * 2.2; m.ic.rotation.z = k * 7; m.ic.rotation.x = k * 3; m.g.position.x += dt * 1.2; m.g.scale.setScalar(Math.max(0.001, 1 - k * k));
          if (k >= 1) { m.durum = 'bos'; m.g.visible = false; }
        } else if (m.durum === 'cik') {
          k = Math.min(1, m.t / 0.45); m.ic.position.y = SR + k * k * 1.6; m.g.scale.setScalar(Math.max(0.001, 1 - k * k));
          if (k >= 1) { m.durum = 'bos'; m.g.visible = false; atisGrup.add(m.g); }
        }
      }
      if (temizT === -2) { temizT = -3; setTimeout(function () { if (temizT === -3) temizle(); }, 900); }
      if (temizT >= 0) {
        temizT += dt; var say = 0;
        for (i = 0; i < MIZ.length; i++) if (MIZ[i].durum === 'sapli') { if (temizT > say * 0.05) { MIZ[i].durum = 'cik'; MIZ[i].t = 0; } say++; }
        if (temizT > 1.3) { temizT = -1; sapli = 0; sonAtis = 0; }
      }
      // karpuz
      karpuz.t += dt;
      if (karpuz.durum === 'yok' && karpuz.t > 0.9 && temizT < 0) {
        var bek = 2.3, ac; do { ac = AF - disk.rotation.y - hiz * bek; bek += 0.3; } while (!bosMu(ac, 0.22) && bek < 9);
        karpuz.aci = ac; karpuz.durum = 'dogus'; karpuz.t = 0; karpuzGrup.visible = true;
        karpuzGrup.position.set(Math.cos(ac) * KRAD, KY, -Math.sin(ac) * KRAD); karpuzGrup.rotation.y = ac + Math.PI;
        [yarimA, yarimB].forEach(function (h) { h.position.set(0, 0, 0); h.rotation.set(0, 0, 0); h.scale.setScalar(1); });
      }
      if (karpuz.durum === 'dogus') { k = Math.min(1, karpuz.t / 0.45); var s = 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2); karpuzGrup.scale.set(s, 0.9 * s, s); if (k >= 1) karpuz.durum = 'var'; }
      else if (karpuz.durum === 'var') { var ny = 1 + Math.sin(zaman * 3) * 0.015; karpuzGrup.scale.set(1, 0.9 * ny, 1); }
      else if (karpuz.durum === 'kesik') {
        k = Math.min(1, karpuz.t / 0.95); var e = 1 - Math.pow(1 - k, 2), kc = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1;
        yarimA.position.set(0, Math.sin(k * Math.PI) * 0.7, e * 1.05); yarimB.position.set(0, Math.sin(k * Math.PI) * 0.55, -e * 1.05);
        yarimA.rotation.x = e * 1.25; yarimB.rotation.x = -e * 1.25; yarimA.scale.setScalar(Math.max(0.001, kc)); yarimB.scale.setScalar(Math.max(0.001, kc));
        if (k >= 1) { karpuz.durum = 'yok'; karpuz.t = 0; karpuzGrup.visible = false; }
      }
      // sıçrama
      if (sOmur > 0) {
        sOmur -= dt * 1.25; for (i = 0; i < SN * 3; i += 3) { sHiz[i + 1] -= 7.5 * dt; sPos[i] += sHiz[i] * dt; sPos[i + 1] += sHiz[i + 1] * dt; sPos[i + 2] += sHiz[i + 2] * dt; }
        sGeo.attributes.position.needsUpdate = true; sMat.opacity = Math.max(0, Math.min(1, sOmur * 1.6)); if (sOmur <= 0) sicrama.visible = false;
      }
      // toz
      if (PN) {
        for (i = 0; i < PN; i++) {
          var j = i * 3, t = pTohum[i];
          pPos[j] += (pYon.x + Math.sin(zaman * 0.6 + t) * 0.12) * dt; pPos[j + 1] += (pYon.y * (0.6 + (t % 1) * 0.8)) * dt; pPos[j + 2] += (pYon.z + Math.cos(zaman * 0.5 + t) * 0.1) * dt;
          if (pPos[j + 1] > 6) pPos[j + 1] -= 9; else if (pPos[j + 1] < -3) pPos[j + 1] += 9;
          if (pPos[j] > 8) pPos[j] -= 16; else if (pPos[j] < -8) pPos[j] += 16;
        }
        parcalar.geometry.attributes.position.needsUpdate = true;
      }
      // süs hareketi
      if (SUS.ates.w > 0.01) SUS.ates.g.children.forEach(function (c) { var f = c.userData.f; c.scale.set(1, 0.7 + 0.5 * Math.abs(Math.sin(zaman * 5 + f)) + 0.2 * Math.sin(zaman * 13 + f * 3), 1); });
      if (SUS.cark.w > 0.01) SUS.cark.don.rotation.y = -disk.rotation.y * 0.5;
      // saplanma sarsıntısı (yay)
      sarsV += (-sarsX * 90 - sarsV * 9) * dt; sarsX += sarsV * dt; tilt.rotation.x = sarsX * 0.035; tilt.position.y = -Math.abs(sarsX) * 0.03;
    }

    /* ---- kamera + çevirme ---- */
    var yaw = 0, pitch = 0, yawH = 0, pitchH = 0, uzak = 14, basili = false, bx = 0, by = 0, toplam = 0, fareYaw = 0, farePitch = 0;
    function boyut() {
      var w = canvas.clientWidth | 0, h = canvas.clientHeight | 0; if (!w || !h) return;
      renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
      var vY = Math.tan(fov * Math.PI / 360), vX = vY * cam.aspect, R = 3.6;
      uzak = Math.max(R / vX + R * Math.cos(egim) * 0.25, (R * Math.sin(egim) + 0.7) / vY) * bosluk;
    }
    canvas.style.touchAction = 'pan-y';
    canvas.addEventListener('pointerdown', function (e) { basili = true; bx = e.clientX; by = e.clientY; toplam = 0; if (canvas.setPointerCapture && e.pointerType === 'mouse') canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', function (e) {
      if (basili) {
        var dx = e.clientX - bx, dy = e.clientY - by; bx = e.clientX; by = e.clientY; toplam += Math.abs(dx) + Math.abs(dy);
        yawH = Math.max(-0.95, Math.min(0.95, yawH - dx * 0.007)); if (e.pointerType === 'mouse') pitchH = Math.max(-0.3, Math.min(0.3, pitchH + dy * 0.004));
      } else if (e.pointerType === 'mouse') { var r = canvas.getBoundingClientRect(); fareYaw = -((e.clientX - r.left) / r.width - 0.5) * 0.22; farePitch = ((e.clientY - r.top) / r.height - 0.5) * 0.1; }
    });
    function birak(e) { if (!basili) return; basili = false; if (o.elle && toplam < 8 && e.type === 'pointerup') api.firlat(); }
    canvas.addEventListener('pointerup', birak); canvas.addEventListener('pointercancel', birak);
    canvas.addEventListener('pointerleave', function () { fareYaw = farePitch = 0; });

    /* ---- döngü: yalnız görünürken ---- */
    var gorunur = true, sekme = !document.hidden, calisiyor = false, son = 0, zaman = 0, rafId = 0;
    var elKip = false;
    function kare(simdi, zorla) {
      rafId = 0; if (!zorla && (elKip || !(gorunur && sekme))) { calisiyor = false; return; }
      var dt = Math.min(0.05, (simdi - son) / 1000 || 0.016); son = simdi; zaman += dt;
      var t0 = performance.now();
      if (!basili) { yawH += (0 - yawH) * Math.min(1, dt * 1.6); pitchH += (0 - pitchH) * Math.min(1, dt * 1.6); }
      yaw += (yawH + fareYaw - yaw) * Math.min(1, dt * 7); pitch += (pitchH + farePitch - pitch) * Math.min(1, dt * 7);
      guncelle(dt, zaman);
      var e = egim + pitch, ty = o.hedefY || 0;
      cam.position.set(Math.sin(yaw) * Math.cos(e) * uzak, Math.sin(e) * uzak + ty, Math.cos(yaw) * Math.cos(e) * uzak); cam.lookAt(0, ty, 0);
      renderer.render(scene, cam);
      api.kareMs += (performance.now() - t0 - api.kareMs) * 0.08; api.fps += (1 / dt - api.fps) * 0.05;
      if (!elKip) rafId = requestAnimationFrame(kare);
    }
    api.elleAdim = function (dt) { elKip = true; kare(son + dt * 1000, true); };
    function uyan() { if (!calisiyor && gorunur && sekme) { calisiyor = true; son = performance.now(); rafId = requestAnimationFrame(kare); } }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (g) { gorunur = g[0].isIntersecting; uyan(); }, { threshold: 0.01 }).observe(canvas);
    document.addEventListener('visibilitychange', function () { sekme = !document.hidden; uyan(); });
    if ('ResizeObserver' in window) new ResizeObserver(boyut).observe(canvas); else window.addEventListener('resize', boyut);
    scene.traverse(function (n) { var m = n.material; if (!m) return; (Array.isArray(m) ? m : [m]).forEach(function (q) { if (q.isMeshStandardMaterial && q.metalness < 0.5) q.envMapIntensity = 0.28; }); });
    boyut(); temaUygula(); uyan();
    api.bilgi = function () { return { cizim: renderer.info.render.calls, ucgen: renderer.info.render.triangles, pr: renderer.getPixelRatio() }; };
    api.boyut = boyut; api.calisiyorMu = function () { return calisiyor; };
    return api;
  }
  window.MandalaSahne = { kur: kur, DIZI: DIZI, TEMA: TEMA, rng: rng, gurultu: gurultu };
})();
