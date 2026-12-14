/*
 * sonidos.js — Percusión latina sintetizada con Web Audio (sin dependencias).
 *
 * Uso:
 *   const ctx = new AudioContext();
 *   FlamencoSonidos.init(ctx);                 // o init(ctx, nodoDestino)
 *   FlamencoSonidos.play('clave', ctx.currentTime + 0.1, { vel: 1 });
 *
 * Instrumentos: ver FlamencoSonidos.CATALOGO ({id, nombre, familia}). El nombre global se
 * mantiene igual que en el metrónomo flamenco para compartir el motor y la interfaz.
 *
 * Güiro y güira: un golpe fuerte (vel ≥ 0.95) es el raspado largo; el resto, raspados cortos.
 * Triángulo: fuerte = abierto, suave = tapado.
 *
 * Cualquier sonido puede sustituirse por una grabación real:
 *   await FlamencoSonidos.cargarMuestra('clave', 'audio/clave.wav');
 *   Grabaciones hechas en el navegador: ponerGrabaciones('jaleo', [{pcm, sr, texto}])
 *
 * Coros ('jaleo'): sin grabaciones no suenan (la voz del sistema solo para avisos: {voz: true}).
 * Opciones de play: { vel: 0..1, humano: 0..1 (variación natural, por defecto 0.5) }
 */
(function (global) {
  'use strict';

  // Catálogo: id (nombre del sonido), nombre en pantalla, familia (para la interfaz) y largo
  // de reserva en segundos (lo usa el grabador para igualar los golpes grabados).
  const CATALOGO = [
    { id: 'clave',        nombre: 'Clave',              familia: 'madera', largo: 0.12 },
    { id: 'cascara',      nombre: 'Cáscara (palitos)',  familia: 'madera', largo: 0.08 },
    { id: 'aro',          nombre: 'Aro (golpe de borde)', familia: 'madera', largo: 0.08 },
    { id: 'campana',      nombre: 'Campana (cencerro)', familia: 'metal',  largo: 0.25 },
    { id: 'triangulo',    nombre: 'Triángulo',          familia: 'metal',  largo: 0.6 },
    { id: 'guiro',        nombre: 'Güiro',              familia: 'raspa',  largo: 0.22 },
    { id: 'guira',        nombre: 'Güira',              familia: 'raspa',  largo: 0.2 },
    { id: 'maracas',      nombre: 'Maracas',            familia: 'raspa',  largo: 0.08 },
    { id: 'congaAbierta', nombre: 'Conga abierta',      familia: 'cuero',  largo: 0.25 },
    { id: 'congaSlap',    nombre: 'Conga, tapao (slap)', familia: 'cuero', largo: 0.1 },
    { id: 'tumbadora',    nombre: 'Tumbadora (grave)',  familia: 'cuero',  largo: 0.3 },
    { id: 'bongoMacho',   nombre: 'Bongó macho',        familia: 'cuero',  largo: 0.12 },
    { id: 'bongoHembra',  nombre: 'Bongó hembra',       familia: 'cuero',  largo: 0.15 },
    { id: 'timbal',       nombre: 'Timbal',             familia: 'cuero',  largo: 0.2 },
    { id: 'tambora',      nombre: 'Tambora',            familia: 'cuero',  largo: 0.2 },
    { id: 'tamborim',     nombre: 'Tamborim',           familia: 'cuero',  largo: 0.08 },
    { id: 'surdo',        nombre: 'Surdo',              familia: 'cuero',  largo: 0.5 },
    { id: 'bomboLeguero', nombre: 'Bombo legüero',      familia: 'cuero',  largo: 0.45 },
    { id: 'cajonBajo',    nombre: 'Cajón grave',        familia: 'cuero',  largo: 0.3 },
    { id: 'cajonAgudo',   nombre: 'Cajón agudo',        familia: 'cuero',  largo: 0.2 },
    { id: 'bombo',        nombre: 'Bombo (batería)',    familia: 'bateria', largo: 0.35 },
    { id: 'caja',         nombre: 'Caja (redoblante)',  familia: 'bateria', largo: 0.18 },
    { id: 'bajo',         nombre: 'Bajo apagado',       familia: 'bajo',   largo: 0.4 },
    { id: 'palmaClara',   nombre: 'Palmas',             familia: 'palmas', largo: 0.18 },
    { id: 'jaleo',        nombre: 'Coros',              familia: 'voz',    largo: 0 },
  ];

  let ctx = null;
  let salida = null;
  let ruido = null;            // buffer de ruido blanco reutilizable
  const buses = {};            // un GainNode por instrumento
  const muestras = {};         // nombre -> [AudioBuffer]
  const volumenes = {};
  CATALOGO.forEach(i => { volumenes[i.id] = 0.85; });
  Object.assign(volumenes, { bajo: 0.9, bombo: 0.95, surdo: 0.95, triangulo: 0.6, maracas: 0.7, guira: 0.7, jaleo: 0.9 });

  const NOMBRES = Object.keys(volumenes);

  // ---------- utilidades ----------
  function azar(amp) { return (Math.random() * 2 - 1) * amp; }

  function crearRuido() {
    const len = Math.floor(ctx.sampleRate * 1.0);
    const b = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  function fuenteRuido(t, dur) {
    const s = ctx.createBufferSource();
    s.buffer = ruido;
    // empezar en un punto aleatorio para que cada golpe sea distinto
    s.start(t, Math.random() * 0.8, dur + 0.05);
    return s;
  }

  function envolvente(t, pico, ataque, caida) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(pico, t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + caida);
    return g;
  }

  function filtro(tipo, freq, q) {
    const f = ctx.createBiquadFilter();
    f.type = tipo;
    f.frequency.value = freq;
    if (q !== undefined) f.Q.value = q;
    return f;
  }

  // ---------- síntesis de cada instrumento ----------

  // Golpe de tono: seno con caída de afinación (cueros) y envolvente exponencial.
  function tono(t, dest, f0, f1, caida, pico, tipo, bajada) {
    const o = ctx.createOscillator();
    o.type = tipo || 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + (bajada || 0.03));
    const g = envolvente(t, pico, 0.001, caida);
    o.connect(g).connect(dest);
    o.start(t); o.stop(t + caida + 0.05);
  }
  // Ráfaga de ruido filtrado (contacto de la mano, del palo, de las semillas…)
  function soplo(t, dest, tipo, freq, q, pico, caida, ataque) {
    const n = fuenteRuido(t, caida + 0.02);
    const f = filtro(tipo, freq, q);
    const g = envolvente(t, pico, ataque || 0.0008, caida);
    n.connect(f).connect(g).connect(dest);
  }

  // Claves: dos palos de madera dura, «toc» agudo y seco. Solo percusión, sin nota
  // (13-dic, Lito): la resonancia de la madera es ruido filtrado, no un seno afinado.
  function clave(t, vel, h, dest) {
    const b = 1 + azar(0.02 * h);
    soplo(t, dest, 'bandpass', 2500 * b, 5, vel * 5.5, 0.04);
    soplo(t, dest, 'bandpass', 4200 * b, 2, vel * 0.6, 0.008);
    tono(t, dest, 3000 * b, 1700 * b, 0.018, vel * 0.25, 'sine', 0.018);
  }
  // Cáscara: palitos en el casco metálico del timbal.
  function cascara(t, vel, h, dest) {
    const b = 1 + azar(0.04 * h);
    tono(t, dest, 1900 * b, 1700 * b, 0.035, vel * 0.35, 'triangle', 0.01);
    soplo(t, dest, 'bandpass', 3600 * b, 1.5, vel * 0.7, 0.03);
    soplo(t, dest, 'highpass', 7000, 0.7, vel * 0.2, 0.02);
  }
  // Aro: golpe de borde (cross-stick de bossa, aro del bombo legüero, aro de la tambora).
  function aro(t, vel, h, dest) {
    const b = 1 + azar(0.04 * h);
    tono(t, dest, 1750 * b, 1500 * b, 0.04, vel * 0.5, 'triangle', 0.01);
    tono(t, dest, 820 * b, 700 * b, 0.05, vel * 0.3, 'sine', 0.02);
    soplo(t, dest, 'bandpass', 2600, 1.2, vel * 0.5, 0.015);
  }
  // Campana / cencerro: golpe de metal sin nota (13-dic, Lito: solo percusión). El brillo del
  // cencerro sale de ruido por pasabandas desparejos (inarmónicos) con cola corta.
  function campana(t, vel, h, dest) {
    const b = 1 + azar(0.03 * h);
    const n = fuenteRuido(t, 0.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel * 2.4, t + 0.001);
    g.gain.exponentialRampToValueAtTime(vel * 0.5, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    n.connect(g);
    [[830, 4, 1], [1370, 5, 0.8], [2950, 3, 0.4]].forEach(([f, q, a]) => {
      const bp = filtro('bandpass', f * b, q);
      const ga = ctx.createGain(); ga.gain.value = a;
      g.connect(bp).connect(ga).connect(dest);
    });
    soplo(t, dest, 'bandpass', 3500, 1, vel * 0.5, 0.01);
  }
  // Triángulo: fuerte = abierto (largo), suave = tapado (corto). Sin nota (13-dic, Lito): el
  // metal es un siseo brillante de ruido agudo, no parciales afinados.
  function triangulo(t, vel, h, dest, o) {
    const largo = vel >= 0.75 ? 0.5 : 0.07;
    const b = 1 + azar(0.04 * h);
    soplo(t, dest, 'highpass', 6500 * b, 0.7, vel * 0.55, largo);
    soplo(t, dest, 'bandpass', 9000 * b, 2, vel * 0.5, largo * 0.8);
    soplo(t, dest, 'bandpass', 4300 * b, 3, vel * 0.5, 0.012);
  }
  // Raspados: serie de microgolpes (dientes del güiro o de la güira) a lo largo del gesto.
  function raspado(t, vel, h, dest, largo, rate, tipo, freq, q) {
    const n = Math.max(3, Math.round(largo * rate));
    const f = filtro(tipo, freq * (1 + azar(0.05 * h)), q);
    f.connect(dest);
    for (let i = 0; i < n; i++) {
      const ti = t + i * largo / n + azar(0.0015 * h);
      const forma = Math.sin(Math.PI * (i + 0.5) / n);          // crece y se apaga
      const s = fuenteRuido(Math.max(t, ti), 0.012);
      const g = envolvente(Math.max(t, ti), vel * (0.35 + 0.65 * forma), 0.0005, 0.008);
      s.connect(g).connect(f);
    }
  }
  function guiro(t, vel, h, dest) {
    const largo = vel >= 0.95 ? 0.2 : 0.06;
    raspado(t, vel * 0.9, h, dest, largo, 75, 'bandpass', 2600, 1.6);
  }
  function guira(t, vel, h, dest) {
    const largo = vel >= 0.95 ? 0.16 : 0.05;
    raspado(t, vel * 0.7, h, dest, largo, 110, 'highpass', 5500, 0.8);
  }
  // Maracas: semillas, ruido agudo con ataque algo blando.
  function maracas(t, vel, h, dest) {
    soplo(t, dest, 'highpass', 5200 * (1 + azar(0.08 * h)), 0.9, vel * 0.7, 0.05, 0.006);
    soplo(t + 0.008, dest, 'bandpass', 8000, 1, vel * 0.25, 0.04, 0.004);
  }
  // Cueros con la mano. Sin nota (13-dic, Lito): el parche cae de afinación durante todo el
  // golpe (nunca se queda en un tono fijo), es más corto y lleva cuerpo de ruido filtrado.
  function cuero(t, vel, h, dest, f, caida, golpe) {
    const b = 1 + azar(0.03 * h);
    const c = caida * 0.55;
    tono(t, dest, f * 1.5 * b, f * 0.7 * b, c, vel * 0.75, 'sine', c);
    soplo(t, dest, 'bandpass', f * 1.2 * b, 2, vel * 1.4, c * 0.8);
    soplo(t, dest, 'bandpass', golpe, 1, vel * 0.45, 0.012);
  }
  function congaAbierta(t, vel, h, dest) { cuero(t, vel, h, dest, 225, 0.26, 1800); }
  function tumbadora(t, vel, h, dest) { cuero(t, vel, h, dest, 165, 0.32, 1400); }
  function bongoMacho(t, vel, h, dest) { cuero(t, vel, h, dest, 520, 0.11, 3200); }
  function bongoHembra(t, vel, h, dest) { cuero(t, vel, h, dest, 360, 0.15, 2600); }
  // Tapao / slap: chasquido seco de la conga
  function congaSlap(t, vel, h, dest) {
    const b = 1 + azar(0.05 * h);
    soplo(t, dest, 'bandpass', 1300 * b, 1.1, vel * 1.3, 0.04);
    soplo(t, dest, 'highpass', 3000, 0.7, vel * 0.4, 0.025);
    tono(t, dest, 420 * b, 260 * b, 0.04, vel * 0.3, 'triangle', 0.04);
  }
  // Timbal (pailas): parche tenso con metal que resuena
  function timbal(t, vel, h, dest) {
    const b = 1 + azar(0.03 * h);
    tono(t, dest, 470 * b, 230 * b, 0.11, vel * 0.6, 'sine', 0.11);
    soplo(t, dest, 'bandpass', 380 * b, 2, vel * 1.2, 0.08);
    soplo(t, dest, 'highpass', 3500, 0.7, vel * 0.45, 0.1);
  }
  // Tambora dominicana: parche con mano, redondo y corto
  function tambora(t, vel, h, dest) {
    const b = 1 + azar(0.04 * h);
    tono(t, dest, 230 * b, 95 * b, 0.15, vel * 0.95, 'sine', 0.15);
    soplo(t, dest, 'lowpass', 1200, 0.8, vel * 0.35, 0.03);
  }
  // Tamborim: tamborcito agudo de la samba, golpe con baqueta
  function tamborim(t, vel, h, dest) {
    const b = 1 + azar(0.04 * h);
    tono(t, dest, 1250 * b, 650 * b, 0.045, vel * 0.45, 'sine', 0.045);
    soplo(t, dest, 'bandpass', 950 * b, 3, vel * 1.2, 0.04);
    soplo(t, dest, 'bandpass', 4200, 1.3, vel * 0.5, 0.02);
  }
  // Surdo: bombo grave de la samba, largo
  function surdo(t, vel, h, dest) {
    const b = 1 + azar(0.02 * h);
    tono(t, dest, 110 * b, 42 * b, 0.45, vel * 1.0, 'sine', 0.45);
    soplo(t, dest, 'lowpass', 700, 0.8, vel * 0.4, 0.04);
  }
  // Bombo legüero: grave con el sonido del cuero con pelo
  function bomboLeguero(t, vel, h, dest) {
    const b = 1 + azar(0.03 * h);
    tono(t, dest, 125 * b, 48 * b, 0.38, vel * 1.0, 'sine', 0.38);
    tono(t, dest, 190 * b, 110 * b, 0.08, vel * 0.2, 'triangle', 0.08);
    soplo(t, dest, 'lowpass', 450, 0.7, vel * 0.6, 0.06);
  }
  // Bombo de batería (reguetón, trap, bachata moderna)
  function bombo(t, vel, h, dest) {
    tono(t, dest, 150, 40, 0.34, vel * 1.1, 'sine', 0.3);
    soplo(t, dest, 'bandpass', 3000, 1, vel * 0.25, 0.006);
  }
  // Caja / redoblante: bordones (ruido) más el tono del parche
  function caja(t, vel, h, dest) {
    const b = 1 + azar(0.03 * h);
    tono(t, dest, 260 * b, 150 * b, 0.07, vel * 0.5, 'triangle', 0.07);
    soplo(t, dest, 'bandpass', 3800 * b, 0.7, vel * 1.1, 0.16);
    soplo(t, dest, 'highpass', 6000, 0.7, vel * 0.3, 0.1);
  }
  // Bajo apagado: el pulso del tumbao como golpe grave con la cuerda apagada, sin nota
  // (13-dic, Lito: solo percusión). Antes sonaba un re fijo.
  function bajo(t, vel, h, dest) {
    const b = 1 + azar(0.04 * h);
    tono(t, dest, 120 * b, 45 * b, 0.16, vel * 0.9, 'sine', 0.16);
    soplo(t, dest, 'lowpass', 380 * b, 1, vel * 1.6, 0.07, 0.003);
    soplo(t, dest, 'bandpass', 1200, 1, vel * 0.25, 0.008);
  }
  // Cajón (peruano): golpe grave del centro y agudo del borde
  function cajonBajo(t, vel, h, dest) {
    const base = 1 + azar(0.04 * h);
    tono(t, dest, 130 * base, 45 * base, 0.3, vel, 'sine', 0.3);
    soplo(t, dest, 'lowpass', 900, 0.7, vel * 0.35, 0.035);
  }
  function cajonAgudo(t, vel, h, dest) {
    const base = 1 + azar(0.05 * h);
    tono(t, dest, 360 * base, 200 * base, 0.05, vel * 0.45, 'triangle', 0.05);
    soplo(t, dest, 'bandpass', 1900 * base, 0.9, vel * 0.9, 0.06);
  }
  // Palmas (una palmada abierta)
  function palmaClara(t, vel, h, dest) {
    const centro = 1500 * (1 + azar(0.12 * h));
    const bp = filtro('bandpass', centro, 1.4);
    const refuerzo = ctx.createGain();
    refuerzo.gain.value = 3.5;
    bp.connect(refuerzo).connect(dest);
    [0, 0.007, 0.015].forEach((dt, i) => {
      const n = fuenteRuido(t + dt, 0.02);
      const g = envolvente(t + dt, vel * [0.6, 0.75, 1.0][i], 0.0008, 0.008);
      n.connect(g).connect(bp);
    });
    const n = fuenteRuido(t + 0.017, 0.15);
    const g = envolvente(t + 0.017, vel * 0.8, 0.001, 0.09);
    n.connect(g).connect(bp);
  }

  // Jaleos: voz del navegador (speechSynthesis) en español. Suena algo robótica:
  // para voces reales, cargar grabaciones con cargarMuestra('jaleo', [...]).
  const JALEOS = ['¡Azúcar!', '¡Wepa!', '¡Sabor!', '¡Dale!', '¡Qué rico!', '¡Eso!', '¡Vamos!'];
  let vozES = null;
  function buscarVoz() {
    if (!('speechSynthesis' in global)) return;
    const voces = global.speechSynthesis.getVoices();
    vozES = voces.find(v => /^es[-_]ES/i.test(v.lang)) ||
            voces.find(v => /^es/i.test(v.lang)) || null;
  }
  // Solo se usa si se pide expresamente ({voz: true}) o si API.vozSintetica es true:
  // por defecto los jaleos suenan únicamente con grabaciones reales.
  function jaleo(t, vel, h, dest, opciones) {
    if (!('speechSynthesis' in global)) return;
    if (!(opciones && opciones.voz) && !API.vozSintetica) return;
    const texto = (opciones && opciones.texto) ||
                  JALEOS[Math.floor(Math.random() * JALEOS.length)];
    const espera = Math.max(0, (t - ctx.currentTime) * 1000);
    setTimeout(() => {
      if (!vozES) buscarVoz();
      const u = new SpeechSynthesisUtterance(texto);
      u.lang = 'es-ES';
      if (vozES) u.voice = vozES;
      u.rate = 1.15 + azar(0.1 * h);
      u.pitch = 0.9 + Math.random() * 0.5;
      u.volume = Math.min(1, vel * volumenes.jaleo);
      global.speechSynthesis.speak(u);
    }, espera);
  }

  const SINTES = { clave, cascara, aro, campana, triangulo, guiro, guira, maracas, congaAbierta, congaSlap, tumbadora,
    bongoMacho, bongoHembra, timbal, tambora, tamborim, surdo, bomboLeguero, bombo, caja, bajo, cajonBajo, cajonAgudo, palmaClara, jaleo };

  // Sonidos de serie grabados (js/sonidos-reales.js: μ-law en base64, grabaciones CC0).
  // Suenan cuando no hay grabaciones propias; si no está el archivo, suena la síntesis.
  const deSerie = {};
  function cargarDeSerie() {
    const R = global.FlamencoSonidosReales;
    if (!R || !ctx) return;
    Object.keys(R.sonidos || {}).forEach(nombre => {
      deSerie[nombre] = R.sonidos[nombre].map(b64 => {
        const bin = atob(b64), n = bin.length;
        const b = ctx.createBuffer(1, n, R.sr);
        const d = b.getChannelData(0);
        for (let i = 0; i < n; i++) {
          const c = bin.charCodeAt(i), mag = (Math.pow(256, (c & 0x7f) / 127) - 1) / 255;
          d[i] = c & 0x80 ? -mag : mag;
        }
        return b;
      });
    });
  }

  // Grabaciones en crudo ({pcm: Float32Array, sr, texto}) que llegan antes o después de init.
  const crudas = {};
  // Grabaciones propias a volumen parejo: se sube la toma hasta que su pico llegue a 0.9
  // (como mucho x8, para no levantar el ruido de fondo). Las que ya vienen fuertes no se tocan.
  function normalizar(b) {
    let pico = 0;
    for (let c = 0; c < b.numberOfChannels; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > pico) pico = a; }
    }
    const k = pico > 0 ? Math.min(8, 0.9 / pico) : 1;
    if (k > 1.05) for (let c = 0; c < b.numberOfChannels; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < d.length; i++) d[i] *= k;
    }
    return b;
  }
  function convertirCrudas(nombre) {
    if (!ctx || !crudas[nombre]) return;
    muestras[nombre] = crudas[nombre].map(c => {
      const b = ctx.createBuffer(1, c.pcm.length, c.sr);
      b.copyToChannel(c.pcm, 0);
      normalizar(b);
      b.texto = c.texto;
      return b;
    });
    delete crudas[nombre];
  }
  const ultimaToma = {};
  function tocarMuestra(nombre, t, vel, dest, opciones, listaDada) {
    let lista = listaDada || muestras[nombre];
    // si hay una grabación de la frase pedida, se usa esa
    const texto = opciones && opciones.texto;
    const iguales = texto ? lista.filter(b => b.texto === texto) : [];
    if (iguales.length) lista = iguales;
    const s = ctx.createBufferSource();
    // Por defecto suena SIEMPRE la misma toma, sin variar el tono: el compás no cambia de timbre.
    // Solo se turnan las tomas si se pide (API.alternar[nombre]) o en los jaleos (frases distintas).
    const turnar = nombre === 'jaleo' || API.alternar[nombre];
    if (turnar && lista.length > 1) {
      const ultima = ultimaToma[nombre];
      const resto = lista.filter(b => b !== ultima);           // no repetir la misma dos veces seguidas
      s.buffer = resto[Math.floor(Math.random() * resto.length)];
    } else {
      s.buffer = lista[0];
    }
    ultimaToma[nombre] = s.buffer;
    const g = ctx.createGain();
    g.gain.value = vel;
    s.connect(g).connect(dest);
    s.start(t);
  }

  // ---------- API pública ----------
  const API = {
    // ajustes de la cadena de salida (se leen en init)
    potencia: { refuerzoDb: 10, codo: 0.5 },
    NOMBRES: NOMBRES.slice(),
    CATALOGO: CATALOGO.map(i => Object.assign({}, i)),
    nombreDe(id) { const i = CATALOGO.find(x => x.id === id); return i ? i.nombre : id; },
    JALEOS: JALEOS.slice(),

    init(audioCtx, destino) {
      ctx = audioCtx;
      // Cadena de salida pensada para altavoces de móvil: los golpes son muy cortos (mucho pico,
      // poca energía) y sonaban bajos. Se refuerza la señal y un recorte suave (tanh) redondea
      // solo la punta de cada golpe, que dura milisegundos: sube el volumen percibido ~10 dB,
      // nunca pasa de 1 (no satura) y apenas toca los acentos. Un compresor/limitador clásico
      // aplastaba la diferencia entre golpe fuerte y flojo, por eso no se usa.
      salida = ctx.createGain();
      salida.gain.value = 1;
      const P = API.potencia;
      const refuerzo = ctx.createGain();
      refuerzo.gain.value = Math.pow(10, P.refuerzoDb / 20) / 2;   // /2: la curva cubre de -2 a 2
      const suave = ctx.createWaveShaper();
      const curva = new Float32Array(4097);
      for (let i = 0; i < curva.length; i++) {
        const x = (i / 2048 - 1) * 2, ax = Math.abs(x), c = P.codo;
        curva[i] = ax < c ? x : Math.sign(x) * (c + (1 - c) * Math.tanh((ax - c) / (1 - c)));
      }
      suave.curve = curva;
      salida.connect(refuerzo).connect(suave).connect(destino || ctx.destination);
      ruido = crearRuido();
      NOMBRES.forEach(n => {
        buses[n] = ctx.createGain();
        buses[n].gain.value = volumenes[n];
        buses[n].connect(salida);
      });
      NOMBRES.forEach(convertirCrudas);
      cargarDeSerie();
      buscarVoz();
      if ('speechSynthesis' in global) {
        global.speechSynthesis.onvoiceschanged = buscarVoz;
      }
      return API;
    },

    play(nombre, tiempo, opciones) {
      if (!ctx) throw new Error('FlamencoSonidos: llama antes a init(audioCtx)');
      const o = opciones || {};
      const vel = Math.max(0, Math.min(1, o.vel === undefined ? 1 : o.vel));
      if (vel <= 0) return;
      const h = o.humano === undefined ? 0.5 : o.humano;
      const t = Math.max(tiempo || 0, ctx.currentTime);
      // Curva de dinámica: lo no acentuado baja mucho más que lineal (0.7 -> ~0.4, 0.4 -> ~0.1)
      // para que el acento destaque. Los jaleos no la usan.
      const curva = nombre === 'jaleo' ? 1 : API.contraste;
      const velH = Math.pow(vel, curva) * (1 + azar(0.06 * h));
      o.acento = vel >= 0.95;
      if (crudas[nombre]) convertirCrudas(nombre);
      if (muestras[nombre] && muestras[nombre].length && !o.voz) {
        tocarMuestra(nombre, t, velH, buses[nombre], o);
        return;
      }
      if (deSerie[nombre] && deSerie[nombre].length && !API.soloSintesis) {
        tocarMuestra(nombre, t, velH, buses[nombre], {}, deSerie[nombre]);
        return;
      }
      const f = SINTES[nombre];
      if (!f) throw new Error('FlamencoSonidos: sonido desconocido ' + nombre);
      f(t, velH, h, buses[nombre], o);
    },

    async cargarMuestra(nombre, urls) {
      if (!ctx) throw new Error('FlamencoSonidos: llama antes a init(audioCtx)');
      const lista = Array.isArray(urls) ? urls : [urls];
      muestras[nombre] = await Promise.all(lista.map(async u => {
        const r = await fetch(u);
        return normalizar(await ctx.decodeAudioData(await r.arrayBuffer()));
      }));
    },

    quitarMuestra(nombre) { delete muestras[nombre]; delete crudas[nombre]; },

    // Grabaciones propias: lista de {pcm: Float32Array (mono), sr, texto}. Funciona antes de init.
    ponerGrabaciones(nombre, lista) {
      delete muestras[nombre];
      if (lista && lista.length) { crudas[nombre] = lista.slice(); convertirCrudas(nombre); }
      else delete crudas[nombre];
    },
    tieneMuestras(nombre) { return !!((muestras[nombre] && muestras[nombre].length) || crudas[nombre]); },

    // Voz del sistema para jaleos cuando no hay grabaciones (suena robótica; apagada por defecto)
    vozSintetica: false,

    // true = ignorar los sonidos de serie grabados y usar la síntesis
    soloSintesis: false,
    // instrumento -> true para turnar entre sus tomas grabadas (si no, siempre la primera)
    alternar: {},
    // Escuchar el sonido de serie de un instrumento sin las grabaciones propias (lo usa «Tus sonidos»):
    // la toma k de serie grabada o, si no hay, la síntesis. Devuelve false si no se puede.
    probarDeSerie(nombre, k) {
      if (!ctx || nombre === 'jaleo') return false;
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime + 0.03, serie = deSerie[nombre];
      if (serie && serie.length && !API.soloSintesis) {
        tocarMuestra(nombre, t, 1, buses[nombre], {}, [serie[Math.min(k || 0, serie.length - 1)]]);
        return true;
      }
      const f = SINTES[nombre];
      if (!f) return false;
      f(t, 1, 0, buses[nombre], { acento: true });
      return true;
    },
    tieneDeSerie(nombre) {
      const R = global.FlamencoSonidosReales;
      return !!((deSerie[nombre] && deSerie[nombre].length) || (R && R.sonidos && R.sonidos[nombre] && R.sonidos[nombre].length));
    },

    // Exponente de la curva de dinámica (1 = lineal; más alto = acentos más marcados)
    contraste: 2.4,

    setVolumen(nombre, v) {
      volumenes[nombre] = v;
      if (buses[nombre]) buses[nombre].gain.setTargetAtTime(v, ctx.currentTime, 0.02);
    },
    getVolumen(nombre) { return volumenes[nombre]; },
    // GainNode de cada instrumento, para volumen y silencio desde la interfaz
    bus(nombre) { return buses[nombre]; },
    // Nodo de salida general (la voz que cuenta se conecta aquí: pasa por el volumen general y el recorte)
    destino() { return salida; },
    setVolumenGeneral(v) { if (salida) salida.gain.setTargetAtTime(v, ctx.currentTime, 0.02); },
  };

  global.FlamencoSonidos = API;
})(typeof window !== 'undefined' ? window : globalThis);
