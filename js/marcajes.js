/*
 * marcajes.js — Patrones rítmicos por estilo para el Metrónomo latino.
 * (El objeto global se llama FlamencoMarcajes por compatibilidad con el motor y la interfaz,
 *  que son los mismos que los del metrónomo flamenco; donde allí dice «palo», aquí es el estilo.)
 *
 * window.FlamencoMarcajes[estilo] = [ marcaje, ... ]
 *   marcaje = {
 *     id, nombre, nivel (1 básico .. 3 avanzado), uso ('estudio' | 'cante' = acompañar/tocar | 'baile'),
 *     descripcion, pulsosPorCompas, subdivision,
 *     pistas: { instrumento: [vel 0..1, ...] },   // longitud = pulsosPorCompas * subdivision
 *     acentos: [n.º de pulso, ...], etiquetas?: [...],
 *     jaleos: { pasos: [i, ...], probabilidad }    // coros ocasionales (nunca en los de estudio)
 *   }
 * FlamencoMarcajes.info[estilo] = { nombre, estado, grupo, cuenta, bpm: {min, max, defecto}, nota, jaleos }
 *   bpm = pulsos por minuto (negras salvo que la nota diga otra cosa).
 *
 * Notación: X = 1 (acento, y en güiro/güira el raspado largo)  x = 0.7  o = 0.4  . = silencio
 *           espacios y | se ignoran. Las claves de 2 compases se escriben en un compás de 8 pulsos.
 */
(function (global) {
  'use strict';

  const VALORES = { X: 1, x: 0.7, o: 0.4, '.': 0 };

  function parse(patron, longitud, donde) {
    const limpio = patron.replace(/[\s|]/g, '');
    if (limpio.length !== longitud) {
      throw new Error(`marcajes.js: ${donde} mide ${limpio.length} y debería medir ${longitud}`);
    }
    return [...limpio].map(c => {
      if (!(c in VALORES)) throw new Error(`marcajes.js: carácter '${c}' en ${donde}`);
      return VALORES[c];
    });
  }

  const FlamencoMarcajes = {};
  const INFO = {};

  /*
   * estilo(id, info, lista)
   *   info: { nombre, grupo, pulsos, sub, bpm: [min, defecto, max], acentos, etiquetas?, nota?, coros: [textos], cada }
   *   lista: [{ id (sin prefijo), nombre, nivel, uso, descripcion, pistas, acentos?, coros? (pasos), completo? }]
   */
  function estilo(id, inf, lista) {
    const largo = inf.pulsos * inf.sub;
    FlamencoMarcajes[id] = lista.map(d => {
      const pistas = {};
      Object.keys(d.pistas).forEach(k => { pistas[k] = parse(d.pistas[k], largo, `${id}/${d.id}/${k}`); });
      const m = {
        id: id + '-' + d.id, nombre: d.nombre, nivel: d.nivel, uso: d.uso, descripcion: d.descripcion,
        pulsosPorCompas: inf.pulsos, subdivision: inf.sub, acentos: (d.acentos || inf.acentos).slice(), pistas,
      };
      if (inf.etiquetas) m.etiquetas = inf.etiquetas.slice();
      if (d.completo) m.completo = true;
      if (d.uso !== 'estudio') {
        const pasos = d.coros || [(inf.pulsos - 1) * inf.sub];
        m.jaleos = { pasos, probabilidad: d.uso === 'baile' ? 0.14 : 0.1 };
      }
      return m;
    });
    INFO[id] = {
      nombre: inf.nombre, estado: 'listo', grupo: inf.grupo || 'principal', cuenta: inf.pulsos,
      bpm: { min: inf.bpm[0], defecto: inf.bpm[1], max: inf.bpm[2] },
      jaleos: { minCompases: inf.cada || 4, textos: inf.coros || ['¡Wepa!'] },
      // figura que marca el bpm (convención de los metrónomos normales); cada pulso de la rejilla es un tiempo
      figura: inf.figura || (inf.sub === 6 || inf.sub === 3 ? 'negra con puntillo' : 'negra'), pulsosPorTiempo: 1,
    };
    if (inf.nota) INFO[id].nota = inf.nota;
  }

  // Claves (compás de 8 pulsos en corcheas: 2 caracteres por pulso)
  const CLAVE_SON_32   = 'X. .x .. x. | .. x. x. ..';
  const CLAVE_SON_23   = '.. x. x. .. | X. .x .. x.';
  const CLAVE_RUMBA_32 = 'X. .x .. .x | .. x. x. ..';
  const CASCARA_32     = 'x. xx .x .x | x. x. xx .x';
  const CASCARA_23     = 'x. x. xx .x | x. xx .x .x';
  const MAMBO_23       = 'x. x. xx .x | x. xx .x x.';
  const CAMPANA_MANO   = 'X. o. x. o. | X. o. x. o.';      // campana del bongosero, en negras
  const TUMBAO_SLAP    = '.. x. .. .. | .. x. .. ..';
  const TUMBAO_ABIERTO = '.. .. .. xx | .. .. .. xx';
  const MARTILLO_M     = 'x. o. x. o. | x. o. x. o.';
  const MARTILLO_M8    = 'xo xo xo .o | xo xo xo .o';
  const MARTILLO_H8    = '.. .. .. x. | .. .. .. x.';
  const GUIRO_SALSA    = 'X. xx X. xx | X. xx X. xx';
  const MARACAS_8      = 'xo xo xo xo | xo xo xo xo';
  const BAJO_TUMBAO    = '.. .x .. x. | .. .x .. x.';

  // ============================ CARIBE: CUBA ============================
  // Las claves ocupan dos compases de 4/4; con el tempo «de siempre» (el de las canciones y los
  // metrónomos normales) cada pulso es una blanca: 4 pulsos de 4 golpecitos = el ciclo de la clave.
  const C8 = { pulsos: 4, sub: 4, acentos: [1, 3], figura: 'blanca' };

  estilo('salsa', Object.assign({}, C8, {
    nombre: 'Salsa', bpm: [75, 95, 120], cada: 4,
    coros: ['¡Azúcar!', '¡Wepa!', '¡Sabor!', '¡Dale!', '¡Qué rico!', '¡Eso!'],
    nota: 'Clave 2-3, la más habitual en la salsa. Cada pulso es una blanca (el tempo de las canciones): los cuatro pulsos son los 8 pasos de la cuenta de baile.',
  }), [
    { id: 'pulso', nombre: 'Pulso con la campana', nivel: 1, uso: 'estudio',
      descripcion: 'La campana en cada negra, con el 1 y el 5 de la cuenta de 8 de los bailarines marcados.',
      pistas: { campana: 'X. o. o. o. | x. o. o. o.' } },
    { id: 'clave23', nombre: 'Clave 2-3', nivel: 1, uso: 'estudio',
      descripcion: 'La clave de son empezando por el lado de 2 golpes, con un pulso suave de campana para no perderse.',
      pistas: { clave: CLAVE_SON_23, campana: 'o. .. o. .. | o. .. o. ..' } },
    { id: 'clave32', nombre: 'Clave 3-2', nivel: 1, uso: 'estudio',
      descripcion: 'La misma clave empezando por el lado de 3 golpes. Muchos temas de salsa «antigua» y de son van así.',
      pistas: { clave: CLAVE_SON_32, campana: 'o. .. o. .. | o. .. o. ..' } },
    { id: 'tumbao', nombre: 'Tumbao de conga y clave', nivel: 2, uso: 'estudio',
      descripcion: 'Tapao en el 2 y dos abiertos en el 4 y su «y», con la clave 2-3 por encima.',
      pistas: { clave: CLAVE_SON_23, congaSlap: TUMBAO_SLAP, congaAbierta: TUMBAO_ABIERTO } },
    { id: 'verso', nombre: 'Verso (cáscara)', nivel: 2, uso: 'cante',
      descripcion: 'Para el cante del verso: timbalero en la cáscara, bongó en martillo, conga, güiro y bajo anticipado.',
      pistas: { clave: CLAVE_SON_23, cascara: CASCARA_23, bongoMacho: MARTILLO_M8, bongoHembra: MARTILLO_H8,
        congaSlap: TUMBAO_SLAP, congaAbierta: TUMBAO_ABIERTO, guiro: GUIRO_SALSA, bajo: BAJO_TUMBAO } },
    { id: 'montuno', nombre: 'Montuno (campanas)', nivel: 3, uso: 'baile', completo: true,
      descripcion: 'El montuno con todo: campana del bongosero en negras, campana de mambo del timbal, congas, clave, güiro y bajo.',
      pistas: { clave: CLAVE_SON_23, campana: CAMPANA_MANO, cascara: MAMBO_23, congaSlap: TUMBAO_SLAP,
        congaAbierta: TUMBAO_ABIERTO, tumbadora: '.. .. .. .. | .. .. .. .x', guiro: GUIRO_SALSA, bajo: BAJO_TUMBAO } },
    { id: 'antigua', nombre: 'Salsa clásica de los 70', nivel: 2, uso: 'baile',
      descripcion: 'El sonido de la salsa brava de Nueva York: clave 3-2, campana del bongosero, congas y bajo anticipado, sin timbal.',
      pistas: { clave: CLAVE_SON_32, campana: CAMPANA_MANO, congaSlap: TUMBAO_SLAP, congaAbierta: TUMBAO_ABIERTO, bajo: BAJO_TUMBAO } },
    { id: 'romantica', nombre: 'Salsa romántica', nivel: 2, uso: 'cante',
      descripcion: 'Más suave, la de los 80 y 90: cáscara, conga, güiro y bajo, para acompañar la voz.',
      pistas: { cascara: 'o. oo .o .o | o. o. oo .o', congaSlap: '.. o. .. .. | .. o. .. ..', congaAbierta: TUMBAO_ABIERTO,
        guiro: 'x. oo x. oo | x. oo x. oo', bajo: BAJO_TUMBAO } },
  ]);

  estilo('son', Object.assign({}, C8, {
    nombre: 'Son cubano', bpm: [60, 80, 100], cada: 4,
    coros: ['¡Sabor!', '¡Eso!', '¡Qué rico!', '¡Wepa!'],
    nota: 'Clave 3-2. El son es la raíz de la salsa: tres, bongó, maracas, claves y contrabajo.',
  }), [
    { id: 'clave', nombre: 'Clave de son 3-2', nivel: 1, uso: 'estudio',
      descripcion: 'La clave sola con unas maracas muy suaves en el pulso.',
      pistas: { clave: CLAVE_SON_32, maracas: 'o. o. o. o. | o. o. o. o.' } },
    { id: 'maracas', nombre: 'Maracas y clave', nivel: 1, uso: 'estudio',
      descripcion: 'Maracas en corcheas, con el pulso marcado, y la clave por encima.',
      pistas: { clave: CLAVE_SON_32, maracas: MARACAS_8 } },
    { id: 'tradicional', nombre: 'Son tradicional (septeto)', nivel: 2, uso: 'cante',
      descripcion: 'Claves, maracas, bongó en martillo y el bajo anticipado del son: como un septeto de los años 20-30.',
      pistas: { clave: CLAVE_SON_32, maracas: MARACAS_8, bongoMacho: MARTILLO_M8, bongoHembra: MARTILLO_H8, bajo: BAJO_TUMBAO } },
    { id: 'montuno', nombre: 'Son montuno', nivel: 3, uso: 'baile', completo: true,
      descripcion: 'El montuno: entra la campana del bongosero y la tumbadora con su tumbao.',
      pistas: { clave: CLAVE_SON_32, maracas: 'o. o. o. o. | o. o. o. o.', campana: CAMPANA_MANO,
        congaSlap: TUMBAO_SLAP, congaAbierta: TUMBAO_ABIERTO, bajo: BAJO_TUMBAO } },
  ]);

  estilo('chachacha', { nombre: 'Chachachá', pulsos: 4, sub: 2, acentos: [1], bpm: [95, 118, 135], cada: 4,
    coros: ['¡Chachachá!', '¡Sabor!', '¡Eso!'],
    nota: 'El «cha-cha-chá» cae en el 4, su «y» y el 1 siguiente.' }, [
    { id: 'pulso', nombre: 'Cencerro en negras', nivel: 1, uso: 'estudio',
      descripcion: 'El cencerro de chachachá en los cuatro tiempos, con el 1 marcado.',
      pistas: { campana: 'X. o. x. o.' } },
    { id: 'guiro', nombre: 'Güiro del chachachá', nivel: 1, uso: 'estudio',
      descripcion: 'Raspado largo en el 1 y el 3; cortos en el 2 y en el 4 con su «y»: el cha-cha.',
      pistas: { guiro: 'X. x. X. xx' } },
    { id: 'pasos', nombre: 'Para contar los pasos', nivel: 1, uso: 'baile',
      descripcion: 'Campana en el 2 y el 3 y palmas en el cha-cha-chá (4, «y», 1): así se cuentan los pasos.',
      acentos: [1, 4], pistas: { campana: '.. x. x. ..', palmaClara: 'X. .. .. xx' } },
    { id: 'charanga', nombre: 'Charanga completa', nivel: 3, uso: 'baile', completo: true,
      descripcion: 'Güiro, cencerro, conga con tumbao, timbal en el cha-cha y bajo.',
      pistas: { guiro: 'X. x. X. xx', campana: 'X. o. x. o.', congaSlap: '.. x. .. ..', congaAbierta: '.. .. .. xx',
        timbal: '.. .. .. .o', bajo: 'x. .. x. .x' } },
    { id: 'voz', nombre: 'Acompañar la voz', nivel: 2, uso: 'cante',
      descripcion: 'Güiro suave y conga: deja hueco al cantante.',
      pistas: { guiro: 'x. o. x. oo', congaSlap: '.. o. .. ..', congaAbierta: '.. .. .. oo', bajo: 'x. .. o. ..' } },
  ]);

  estilo('mambo', Object.assign({}, C8, {
    nombre: 'Mambo', grupo: 'caribe', bpm: [85, 100, 120], cada: 4,
    coros: ['¡Mambo!', '¡Uh!', '¡Wepa!', '¡Dale!'],
    nota: 'La campana de mambo del timbalero sobre la clave 2-3, a tempo vivo, como en las orquestas de los 50.',
  }), [
    { id: 'campana', nombre: 'Campana de mambo', nivel: 2, uso: 'estudio',
      descripcion: 'El patrón de la campana de mambo con la clave 2-3 suave debajo.',
      pistas: { cascara: MAMBO_23, clave: '.. o. o. .. | o. .o .. o.' } },
    { id: 'orquesta', nombre: 'Orquesta de mambo', nivel: 3, uso: 'baile', completo: true,
      descripcion: 'Campana de mambo, campana de mano, congas, clave y bajo: el empuje de las big bands latinas.',
      pistas: { cascara: MAMBO_23, campana: CAMPANA_MANO, clave: CLAVE_SON_23, congaSlap: TUMBAO_SLAP,
        congaAbierta: TUMBAO_ABIERTO, bajo: BAJO_TUMBAO } },
  ]);

  estilo('guaguanco', Object.assign({}, C8, {
    nombre: 'Rumba guaguancó', grupo: 'caribe', bpm: [70, 88, 110], cada: 5,
    coros: ['¡Rumba!', '¡Wepa!', '¡Eso!', '¡Dale!'],
    nota: 'Rumba cubana con clave de rumba 3-2 (el tercer golpe va retrasado).',
  }), [
    { id: 'clave', nombre: 'Clave de rumba 3-2', nivel: 1, uso: 'estudio',
      descripcion: 'La clave de rumba: como la de son, pero con el tercer golpe en el «y» del 4.',
      pistas: { clave: CLAVE_RUMBA_32, palmaClara: 'o. .. .. .. | o. .. .. ..' } },
    { id: 'palitos', nombre: 'Palitos y clave', nivel: 2, uso: 'estudio',
      descripcion: 'Los palitos (cáscara) del guaguancó sobre la clave de rumba.',
      pistas: { clave: CLAVE_RUMBA_32, cascara: CASCARA_32 } },
    { id: 'tambores', nombre: 'Guaguancó con tambores', nivel: 3, uso: 'baile', completo: true,
      descripcion: 'Clave, palitos, segundo (conga) y salidor (tumbadora) contestándose.',
      pistas: { clave: CLAVE_RUMBA_32, cascara: CASCARA_32, congaSlap: '.. x. .. .. | .. x. .. ..',
        congaAbierta: '.. .. .. xx | .. .. .. ..', tumbadora: '.. .. .. .. | .. .. .. X.' } },
    { id: 'canto', nombre: 'Para el canto (diana)', nivel: 2, uso: 'cante',
      descripcion: 'Clave y palitos suaves con el salidor marcando el final del ciclo.',
      pistas: { clave: CLAVE_RUMBA_32, cascara: 'o. oo .o .o | o. o. oo .o', tumbadora: '.. .. .. .. | .. .. .. x.' } },
  ]);

  estilo('danzon', Object.assign({}, C8, {
    nombre: 'Danzón', grupo: 'caribe', bpm: [50, 58, 70], cada: 6,
    coros: ['¡Eso!', '¡Bien!'],
    nota: 'El primer compás lleva el cinquillo cubano y el segundo es más llano.',
  }), [
    { id: 'cinquillo', nombre: 'Cinquillo', nivel: 1, uso: 'estudio',
      descripcion: 'El cinquillo (cinco golpes) en el timbal, y negras en el segundo compás.',
      pistas: { timbal: 'X. xx .x x. | x. x. x. ..' } },
    { id: 'orquesta', nombre: 'Orquesta típica', nivel: 2, uso: 'baile', completo: true,
      descripcion: 'Pailas con el cinquillo, güiro y bajo, como una orquesta de danzón.',
      pistas: { timbal: 'X. xx .x x. | x. x. x. ..', guiro: GUIRO_SALSA, bajo: 'x. .. x. .. | x. .. x. ..' } },
  ]);

  estilo('bolero', { nombre: 'Bolero', grupo: 'caribe', pulsos: 4, sub: 2, acentos: [1], bpm: [55, 72, 95], cada: 8,
    coros: ['¡Ay!', '¡Eso!'], nota: 'Lento y cantable. Los tríos lo acompañan con maracas, bongó y güiro.' }, [
    { id: 'pulso', nombre: 'Pulso de bolero', nivel: 1, uso: 'estudio',
      descripcion: 'Maracas en los cuatro tiempos con el 1 marcado.',
      pistas: { maracas: 'X. o. x. o.' } },
    { id: 'maracas', nombre: 'Maracas de bolero', nivel: 1, uso: 'estudio',
      descripcion: 'El ritmo de bolero en las maracas: 1, 2 y su «y», 3, 4 y su «y».',
      pistas: { maracas: 'X. xx x. xx' } },
    { id: 'trio', nombre: 'Trío de bolero', nivel: 2, uso: 'cante', completo: true,
      descripcion: 'Bongó en martillo con la hembra en el 4, maracas, güiro y bajo en el 1 y el 3.',
      pistas: { bongoMacho: 'xo xo xo .o', bongoHembra: '.. .. .. x.', maracas: 'x. xx x. xx', guiro: 'X. .. X. ..', bajo: 'x. .. x. ..' } },
  ]);

  estilo('boogaloo', { nombre: 'Boogaloo', grupo: 'caribe', pulsos: 4, sub: 2, acentos: [2, 4], bpm: [105, 120, 135], cada: 4,
    coros: ['¡Uh!', '¡Bugalú!', '¡Eso!'], nota: 'Latin boogaloo de Nueva York (años 60): palmas en el 2 y el 4, como el soul.' }, [
    { id: 'palmas', nombre: 'Palmas en el 2 y el 4', nivel: 1, uso: 'estudio',
      descripcion: 'Palmas en el 2 y el 4 con cencerro suave en los cuatro tiempos.',
      pistas: { palmaClara: '.. X. .. X.', campana: 'o. o. o. o.' } },
    { id: 'banda', nombre: 'Banda de boogaloo', nivel: 2, uso: 'baile', completo: true,
      descripcion: 'Palmas, cencerro, tumbao de conga y bajo con el aire funky.',
      pistas: { palmaClara: '.. X. .. X.', campana: 'x. o. x. o.', congaSlap: '.. x. .. ..', congaAbierta: '.. .. .. xx', bajo: 'x. .x .. x.' } },
  ]);

  estilo('timba', Object.assign({}, C8, {
    nombre: 'Timba (songo)', grupo: 'caribe', bpm: [85, 98, 115], cada: 4,
    coros: ['¡Timba!', '¡Dale!', '¡Wepa!', '¡Eso!'],
    nota: 'La salsa cubana moderna (desde los 80-90): songo y bombo en el «y» del 2 y en el 4.',
  }), [
    { id: 'songo', nombre: 'Songo (bombo y campana)', nivel: 2, uso: 'estudio',
      descripcion: 'Campana en negras, bombo en el «y» del 2 y en el 4 y clave de rumba 2-3 suave.',
      pistas: { campana: 'x. o. x. o. | x. o. x. o.', bombo: '.. .x .. x. | .. .x .. x.', clave: '.. o. o. .. | o. .o .. .o' } },
    { id: 'banda', nombre: 'Banda de timba', nivel: 3, uso: 'baile', completo: true,
      descripcion: 'Bombo, campana, caja en el 2 y el 4, congas y bajo: el «tumbao» de las bandas de La Habana.',
      pistas: { bombo: '.. .x .. x. | .. .x .. x.', campana: 'x. o. x. o. | x. o. x. o.', caja: '.. x. .. x. | .. x. .. x.',
        congaSlap: '.. x. .. .. | .. x. .. ..', congaAbierta: '.. .. .x xx | .. .. .x xx', bajo: '.. .x .. x. | .x .x .. x.' } },
  ]);

  estilo('afro68', { nombre: 'Afro 6/8 (bembé)', grupo: 'caribe', pulsos: 4, sub: 3, acentos: [1], bpm: [60, 80, 115], cada: 6,
    coros: ['¡Eso!', '¡Wepa!'], nota: 'Doce corcheas en cuatro pulsos de tres. La campana lleva el patrón africano de 7 golpes.' }, [
    { id: 'campana', nombre: 'Campana de 6/8', nivel: 2, uso: 'estudio',
      descripcion: 'El patrón de campana de 12 (siete golpes) con el pulso suave en la tumbadora.',
      pistas: { campana: 'X.x .xx .x. x.x', tumbadora: 'o.. o.. o.. o..' } },
    { id: 'bembe', nombre: 'Bembé', nivel: 3, uso: 'baile', completo: true,
      descripcion: 'Campana, maracas (chequeré) en el pulso y la conga con sus abiertos.',
      pistas: { campana: 'X.x .xx .x. x.x', maracas: 'x.o x.o x.o x.o', congaAbierta: '..x ..x ..x ..x', congaSlap: '... x.. ... x..', tumbadora: 'x.. ... x.. ...' } },
  ]);

  // ======================= CARIBE: RD Y PUERTO RICO =======================
  const GUIRA_4 = 'X.xx X.xx X.xx X.xx';

  estilo('merengue', { nombre: 'Merengue', pulsos: 4, sub: 4, acentos: [1, 3], bpm: [110, 140, 175], cada: 3,
    coros: ['¡Dale!', '¡Wepa!', '¡Sabroso!', '¡Eso!', '¡Ahí!'],
    nota: 'Merengue dominicano: tambora y güira. Cuatro pulsos = dos compases de 2/4.' }, [
    { id: 'pulso', nombre: 'Pulso de merengue', nivel: 1, uso: 'estudio',
      descripcion: 'La güira en los cuatro tiempos (raspado largo) para coger el paso.',
      pistas: { guira: 'X... x... X... x...' } },
    { id: 'guira', nombre: 'Güira', nivel: 1, uso: 'estudio',
      descripcion: 'El ritmo de la güira: raspado largo en el tiempo y dos cortos detrás.',
      pistas: { guira: GUIRA_4 } },
    { id: 'tambora', nombre: 'Tambora', nivel: 2, uso: 'estudio',
      descripcion: 'Golpes de palo en el aro y el remate con la mano en el parche al final de cada compás de 2/4.',
      pistas: { aro: 'x.o. x... x.o. x...', tambora: '.... ..xX .... ..xX' } },
    { id: 'tipico', nombre: 'Perico ripiao (típico)', nivel: 2, uso: 'cante',
      descripcion: 'Merengue típico del campo: güira y tambora, sin más.',
      pistas: { guira: GUIRA_4, aro: 'x.o. x... x.o. x...', tambora: '.... ..xX .... ..xX' } },
    { id: 'orquesta', nombre: 'Merengue de orquesta', nivel: 3, uso: 'baile', completo: true,
      descripcion: 'Güira, tambora, conga y bajo: el merengue de salón de los 80-90.',
      pistas: { guira: GUIRA_4, aro: 'x.o. x... x.o. x...', tambora: '.... ..xX .... ..xX',
        congaAbierta: '..x. ..x. ..x. ..x.', bajo: 'x... x... x... x...' } },
  ]);

  estilo('bachata', { nombre: 'Bachata', pulsos: 4, sub: 4, acentos: [1, 4], bpm: [110, 128, 155], cada: 4,
    coros: ['¡Ay!', '¡Eso!', '¡Dale!', '¡Bachata!'],
    nota: 'Paso: 1, 2, 3 y toque en el 4 (el 4 va marcado).' }, [
    { id: 'pulso', nombre: 'Pulso con el 4 marcado', nivel: 1, uso: 'estudio',
      descripcion: 'Güira en los cuatro tiempos con el toque del 4 más fuerte.',
      pistas: { guira: 'x... x... x... X...' } },
    { id: 'guira', nombre: 'Güira de bachata', nivel: 1, uso: 'estudio',
      descripcion: 'Raspado largo en el tiempo y dos cortos detrás, como en el merengue pero más lento.',
      pistas: { guira: GUIRA_4 } },
    { id: 'tradicional', nombre: 'Bachata tradicional (derecho)', nivel: 2, uso: 'cante', completo: true,
      descripcion: 'Bongó en martillo (hembra en el 4), güira y bajo: la bachata de guitarra de siempre.',
      pistas: { bongoMacho: 'x.o. x.o. x.o. ..o.', bongoHembra: '.... .... .... x...', guira: GUIRA_4, bajo: 'x... ..x. x... ....' } },
    { id: 'baile', nombre: 'Para bailar (toque en el 4)', nivel: 1, uso: 'baile',
      descripcion: 'Bajo en los pasos (1, 2, 3) y bongó hembra en el toque del 4.',
      pistas: { bajo: 'x... x... x... ....', bongoHembra: '.... .... .... X...', guira: 'x.oo x.oo x.oo x.oo' } },
    { id: 'moderna', nombre: 'Bachata moderna', nivel: 2, uso: 'baile',
      descripcion: 'Con batería: bombo en el 1 y el 3, caja en el 2 y el 4, y güira.',
      pistas: { bombo: 'x... .... x... ....', caja: '.... x... .... x...', guira: GUIRA_4, bongoHembra: '.... .... .... x...' } },
  ]);

  estilo('plena', { nombre: 'Plena', grupo: 'caribe', pulsos: 4, sub: 2, acentos: [1, 3], bpm: [100, 120, 145], cada: 4,
    coros: ['¡Wepa!', '¡Plena!', '¡Eso!'], nota: 'Puerto Rico: panderos (seguidor, punteador y requinto) y güiro.' }, [
    { id: 'seguidor', nombre: 'Seguidor y punteador', nivel: 1, uso: 'estudio',
      descripcion: 'El pandero grave (tumbadora) en el 1 y el 3 y el punteador a contratiempo.',
      pistas: { tumbadora: 'X. .. x. ..', bongoMacho: '.x .x .x .x' } },
    { id: 'panderos', nombre: 'Panderos y güiro', nivel: 2, uso: 'baile', completo: true,
      descripcion: 'Seguidor, punteador, requinto (bongó hembra) y güiro.',
      pistas: { tumbadora: 'X. .. x. .x', bongoMacho: '.x .x .x .x', bongoHembra: '.. x. .. .o', guiro: 'X. xx X. xx' } },
  ]);

  estilo('bomba', { nombre: 'Bomba (sicá)', grupo: 'caribe', pulsos: 4, sub: 2, acentos: [1, 3], bpm: [90, 110, 140], cada: 5,
    coros: ['¡Wepa!', '¡Eso!'], nota: 'Puerto Rico: el cuá (palos sobre madera) lleva el patrón y los barriles responden.' }, [
    { id: 'cua', nombre: 'Cuá de sicá', nivel: 1, uso: 'estudio',
      descripcion: 'El patrón de los palos del cuá con la maraca en el pulso.',
      pistas: { cascara: 'X. xx .x x.', maracas: 'o. o. o. o.' } },
    { id: 'barriles', nombre: 'Barriles', nivel: 2, uso: 'baile', completo: true,
      descripcion: 'Cuá, maraca y el buleador (tumbadora) con su tapao.',
      pistas: { cascara: 'X. xx .x x.', maracas: 'x. o. x. o.', tumbadora: 'x. .. .x ..', congaSlap: '.. x. .. x.' } },
  ]);

  // ======================= SUDAMÉRICA Y MÉXICO =======================
  estilo('cumbia', { nombre: 'Cumbia', pulsos: 4, sub: 4, acentos: [1, 3], bpm: [80, 95, 120], cada: 4,
    coros: ['¡Wepa!', '¡Ay!', '¡Eso!', '¡Pa\' bailar!', '¡Sabor!'],
    nota: 'De Colombia a toda Latinoamérica. La guacharaca va en el güiro y el llamador a contratiempo.' }, [
    { id: 'pulso', nombre: 'Pulso de cumbia', nivel: 1, uso: 'estudio',
      descripcion: 'Raspado en cada tiempo con el 1 y el 3 marcados.',
      pistas: { guiro: 'X... x... X... x...' } },
    { id: 'guacharaca', nombre: 'Guacharaca y llamador', nivel: 1, uso: 'estudio',
      descripcion: 'La guacharaca (largo y dos cortos) y el llamador en el contratiempo de cada tiempo.',
      pistas: { guiro: GUIRA_4, congaAbierta: '..x. ..x. ..x. ..x.' } },
    { id: 'colombiana', nombre: 'Cumbia colombiana', nivel: 2, uso: 'cante', completo: true,
      descripcion: 'Guacharaca, maracas, llamador, tambora (bombo) en el 1 y el 3 y bajo.',
      pistas: { guiro: GUIRA_4, maracas: 'x.o. x.o. x.o. x.o.', congaAbierta: '..x. ..x. ..x. ..x.',
        bomboLeguero: 'x... .... x... ....', bajo: 'x... ..o. x... ..o.' } },
    { id: 'baile', nombre: 'Para bailar', nivel: 1, uso: 'baile',
      descripcion: 'Güiro, llamador y bajo en los pasos: sencillo y con mucho aire.',
      pistas: { guiro: 'X.xx x.xx X.xx x.xx', congaAbierta: '..x. ..x. ..x. ..x.', bajo: 'x... .... x... ....' } },
    { id: 'sonidera', nombre: 'Cumbia sonidera (México)', nivel: 2, uso: 'baile',
      descripcion: 'Más lenta y pesada: güiro, timbal y bajo con la conga a contratiempo.',
      pistas: { guiro: 'X.xx X.xx X.xx X.xx', timbal: '.... ...o .... .ox.', congaAbierta: '..x. ..x. ..x. ..x.', bajo: 'x... ..x. x... ..x.' } },
    { id: 'villera', nombre: 'Cumbia villera (Argentina)', nivel: 2, uso: 'baile',
      descripcion: 'Güiro, timbal en el contratiempo del 2 y del 4 y bombo en el 1 y el 3.',
      pistas: { guiro: GUIRA_4, timbal: '.... ..x. .... ..X.', bombo: 'x... .... x... ....' } },
  ]);

  estilo('vallenato', { nombre: 'Vallenato', grupo: 'sur', pulsos: 4, sub: 2, acentos: [1, 3], bpm: [95, 120, 150], cada: 5,
    coros: ['¡Ay hombe!', '¡Eso!', '¡Wepa!'], nota: 'Colombia: acordeón, caja vallenata y guacharaca. Aire de paseo.' }, [
    { id: 'guacharaca', nombre: 'Guacharaca', nivel: 1, uso: 'estudio',
      descripcion: 'Raspado largo en el 1 y el 3 y cortos en el resto.',
      pistas: { guiro: 'X. xx X. xx' } },
    { id: 'paseo', nombre: 'Paseo', nivel: 2, uso: 'cante', completo: true,
      descripcion: 'Caja vallenata (bongó y tapao), guacharaca y bajo.',
      pistas: { guiro: 'X. xx X. xx', bongoHembra: 'x. .. x. ..', congaSlap: '.. .x .. .x', bongoMacho: '.o x. .o x.', bajo: 'x. .. x. .o' } },
  ]);

  estilo('bossa', { nombre: 'Bossa nova', pulsos: 4, sub: 4, acentos: [1, 3], bpm: [100, 130, 165], cada: 8,
    coros: ['¡Isso!', '¡Bonito!'],
    nota: 'Brasil. El aro (golpe de borde) hace la clave de bossa; un compás de 4 = dos de 2/4.' }, [
    { id: 'pulso', nombre: 'Pulso de bossa', nivel: 1, uso: 'estudio',
      descripcion: 'Maracas suaves en corcheas con el 1 y el 3 marcados por el bombo.',
      pistas: { maracas: 'o.o. o.o. o.o. o.o.', bombo: 'x... .... x... ....' } },
    { id: 'clave', nombre: 'Clave de bossa nova', nivel: 1, uso: 'estudio',
      descripcion: 'El golpe de borde de la bossa: 3 + 3 + 4 + 3 + 3 semicorcheas.',
      pistas: { aro: 'X..x ..x. ..x. .x..' } },
    { id: 'voz', nombre: 'Voz y guitarra', nivel: 2, uso: 'cante',
      descripcion: 'Muy suave: aro y maracas, para cantar encima.',
      pistas: { aro: 'x..o ..o. ..o. .o..', maracas: 'o.o. o.o. o.o. o.o.' } },
    { id: 'trio', nombre: 'Trío de bossa', nivel: 2, uso: 'cante', completo: true,
      descripcion: 'Aro con la clave, maracas en corcheas, bombo en el 1 y el 3 con su anticipación, y bajo.',
      pistas: { aro: 'X..x ..x. ..x. .x..', maracas: 'x.o. x.o. x.o. x.o.', bombo: 'x..o x... x..o x...', bajo: 'x... ..o. x... ..o.' } },
  ]);

  estilo('samba', { nombre: 'Samba', pulsos: 4, sub: 4, acentos: [2, 4], bpm: [80, 100, 135], cada: 4,
    coros: ['¡Isso!', '¡Vai!', '¡Olha!', '¡Samba!'],
    nota: 'Brasil. Cuatro pulsos = dos compases de 2/4; el surdo carga en el segundo tiempo de cada uno.' }, [
    { id: 'surdo', nombre: 'Surdo', nivel: 1, uso: 'estudio',
      descripcion: 'El surdo: suave en el 1 y el 3 y fuerte en el 2 y el 4, el corazón de la samba.',
      pistas: { surdo: 'o... X... o... X...' } },
    { id: 'ganza', nombre: 'Surdo y ganzá', nivel: 1, uso: 'estudio',
      descripcion: 'El ganzá (maracas) en semicorcheas con el acento en la última de cada tiempo.',
      pistas: { surdo: 'o... X... o... X...', maracas: 'xoox xoox xoox xoox' } },
    { id: 'partido', nombre: 'Partido alto', nivel: 2, uso: 'cante',
      descripcion: 'El tamborim con el partido alto, palmas y surdo: samba de roda para cantar.',
      pistas: { tamborim: 'x.x. .x.x .x.. x.x.', palmaClara: '.... x... .... x...', surdo: 'o... x... o... x...' } },
    { id: 'batucada', nombre: 'Batucada', nivel: 3, uso: 'baile', completo: true,
      descripcion: 'Escola de samba: surdo, caja en semicorcheas, tamborim, ganzá y campana (agogó).',
      pistas: { surdo: 'o... X... o... X...', caja: 'xoox xoox xoox xoox', tamborim: 'x.x. .x.x .x.. x.x.',
        maracas: 'xoox xoox xoox xoox', campana: 'x..x ..x. x..x .x..' } },
  ]);

  estilo('baiao', { nombre: 'Baião y forró', grupo: 'sur', pulsos: 4, sub: 4, acentos: [1, 3], bpm: [80, 105, 140], cada: 5,
    coros: ['¡Arrasta!', '¡Isso!', '¡Vai!'], nota: 'Nordeste de Brasil: zabumba (bombo y aro), triángulo y acordeón.' }, [
    { id: 'zabumba', nombre: 'Zabumba', nivel: 1, uso: 'estudio',
      descripcion: 'El bombo del baião (un tiempo con puntillo y su semicorchea) y el aro a contratiempo.',
      pistas: { bombo: 'X..x .... X..x ....', aro: '.... x... .... x...' } },
    { id: 'forro', nombre: 'Forró pé-de-serra', nivel: 2, uso: 'baile', completo: true,
      descripcion: 'Zabumba y triángulo: abierto en la última semicorchea de cada tiempo y tapado en el resto.',
      pistas: { bombo: 'X..x .... X..x ....', aro: '.... x... .... x...', triangulo: 'oo.x oo.x oo.x oo.x' } },
  ]);

  estilo('tango', { nombre: 'Tango', pulsos: 4, sub: 2, acentos: [1, 3], bpm: [90, 115, 140], cada: 8,
    coros: ['¡Eso!', '¡Bien!'],
    nota: 'Río de la Plata. Sin percusión: el contrabajo y el piano marcan el «marcato»; el güiro hace la chicharra.' }, [
    { id: 'marcato4', nombre: 'Marcato en 4', nivel: 1, uso: 'estudio',
      descripcion: 'Los cuatro tiempos marcados por el bajo, con el 1 y el 3 más fuertes.',
      pistas: { bajo: 'X. x. X. x.', aro: '.. o. .. o.' } },
    { id: 'marcato2', nombre: 'Marcato en 2', nivel: 1, uso: 'estudio',
      descripcion: 'Solo el 1 y el 3, para el tango más caminado.',
      pistas: { bajo: 'X. .. x. ..' } },
    { id: 'sincopa', nombre: 'Síncopa (3-3-2)', nivel: 2, uso: 'cante', completo: true,
      descripcion: 'La síncopa del tango: 1, el «y» del 2 y el 4, con la chicharra (güiro) al final.',
      pistas: { bajo: 'X. .x .. x.', aro: '.. .. x. ..', guiro: '.. .. .. .x' } },
    { id: 'baile', nombre: 'Para bailar', nivel: 1, uso: 'baile',
      descripcion: 'Marcato en 4 bien claro, el que siguen los bailarines para caminar.',
      pistas: { bajo: 'X. x. X. x.', cajonBajo: 'x. .. x. ..' } },
  ]);

  estilo('milonga', { nombre: 'Milonga', grupo: 'sur', pulsos: 4, sub: 2, acentos: [1, 3], bpm: [80, 105, 135], cada: 8,
    coros: ['¡Eso!'], nota: 'La milonga ciudadana: habanera (1, «y» del 2, 3 y 4) o 3-3-2.' }, [
    { id: 'habanera', nombre: 'Habanera', nivel: 1, uso: 'estudio',
      descripcion: 'El ritmo de habanera en el bajo: largo, corto y dos golpes.',
      pistas: { bajo: 'X. .x x. x.' } },
    { id: '332', nombre: 'Milonga 3-3-2', nivel: 2, uso: 'baile', completo: true,
      descripcion: 'El 3-3-2 que se baila rápido: bajo y aro.',
      pistas: { bajo: 'X. .x .. x.', aro: '.x .. .x .x' } },
  ]);

  estilo('candombe', { nombre: 'Candombe', grupo: 'sur', pulsos: 4, sub: 4, acentos: [1], bpm: [100, 120, 145], cada: 5,
    coros: ['¡Eso!', '¡Dale!'], nota: 'Uruguay: tambores chico, repique y piano, con la «madera» (palo en el casco).' }, [
    { id: 'madera', nombre: 'Madera', nivel: 1, uso: 'estudio',
      descripcion: 'El patrón de la madera, que hace de clave.',
      pistas: { cascara: 'x.x. .x.x ..x. x...' } },
    { id: 'cuerda', nombre: 'Cuerda de tambores', nivel: 3, uso: 'baile', completo: true,
      descripcion: 'Madera, chico (bongó macho) en la 2.ª y 3.ª semicorchea, piano (tumbadora) y repique (conga).',
      pistas: { cascara: 'x.x. .x.x ..x. x...', bongoMacho: '.xx. .xx. .xx. .xx.', tumbadora: 'X... ..x. .... x...', congaAbierta: '.... x... ..x. ...o' } },
  ]);

  estilo('chacarera', { nombre: 'Chacarera', grupo: 'sur', pulsos: 2, sub: 6, acentos: [1, 2], bpm: [50, 64, 80], cada: 6,
    coros: ['¡Aura!', '¡Eso!', '¡Vamos!'],
    nota: 'Argentina, en 6/8 con aire de 3/4. El pulso es la negra con puntillo (dos por compás); bombo legüero en parche y aro (patrón básico simplificado).' }, [
    { id: 'bombo', nombre: 'Bombo legüero', nivel: 1, uso: 'estudio',
      descripcion: 'Parche en el 1 y el 4 y aro en los demás tiempos.',
      pistas: { bomboLeguero: 'X. .. .. x. .. ..', aro: '.. x. x. .. x. x.' } },
    { id: 'trunca', nombre: 'Chacarera trunca', nivel: 2, uso: 'estudio',
      descripcion: 'El 1 se calla y el parche carga en el 3 y el 6: la que «tropieza».',
      acentos: [1, 2], pistas: { bomboLeguero: '.. .. X. .. .. x.', aro: 'o. x. .. x. x. ..' } },
    { id: 'baile', nombre: 'Para bailar', nivel: 2, uso: 'baile', completo: true,
      descripcion: 'Bombo y palmas en el 1 y el 4, para zapatear y hacer los giros.',
      pistas: { bomboLeguero: 'X. .. .. x. .. ..', aro: '.. x. x. .. x. x.', palmaClara: 'x. .. .. x. .. ..' } },
  ]);

  estilo('zamba', { nombre: 'Zamba', grupo: 'sur', pulsos: 2, sub: 6, acentos: [1, 2], bpm: [40, 48, 60], cada: 8,
    coros: ['¡Aura!', '¡Eso!'], nota: 'Argentina, 6/8 lento y elegante, con pañuelo. El pulso es la negra con puntillo (dos por compás).' }, [
    { id: 'bombo', nombre: 'Bombo de zamba', nivel: 1, uso: 'estudio',
      descripcion: 'Parche en el 1, aro en el 3 y el 6, y parche suave en el 4.',
      pistas: { bomboLeguero: 'X. .. .. o. .. ..', aro: '.. .. x. .. .. x.' } },
    { id: 'canto', nombre: 'Acompañar el canto', nivel: 2, uso: 'cante', completo: true,
      descripcion: 'Bombo y aro suaves con un golpe de bajo en el 1.',
      pistas: { bomboLeguero: 'x. .. .. o. .. ..', aro: '.. .. o. .. .o x.', bajo: 'x. .. .. .. .. ..' } },
  ]);

  estilo('joropo', { nombre: 'Joropo', grupo: 'sur', pulsos: 2, sub: 6, acentos: [1, 2], bpm: [65, 85, 110], cada: 5,
    coros: ['¡Epa!', '¡Ajá!', '¡Eso!'],
    nota: 'Venezuela y Colombia (los Llanos): arpa, cuatro, maracas (capachos) y bajo. El pulso es la negra con puntillo (dos por compás).' }, [
    { id: 'maracas', nombre: 'Maracas llaneras', nivel: 2, uso: 'estudio',
      descripcion: 'Las maracas en semicorcheas con los acentos que cruzan el 3/4 y el 6/8.',
      pistas: { maracas: 'Xo xo xo xo xo xo' } },
    { id: 'llanero', nombre: 'Conjunto llanero', nivel: 3, uso: 'baile', completo: true,
      descripcion: 'Maracas y bajo (bordoneo) en el 1, el 3 y el 5.',
      pistas: { maracas: 'Xo xo Xo xo Xo xo', bajo: 'x. .. x. .. x. ..' } },
  ]);

  estilo('festejo', { nombre: 'Festejo', grupo: 'sur', pulsos: 2, sub: 6, acentos: [1, 2], bpm: [60, 76, 96], cada: 4,
    coros: ['¡Eso!', '¡Azúcar!', '¡Wepa!'],
    nota: 'Perú afroperuano: cajón peruano y quijada. El pulso es la negra con puntillo (6/8).' }, [
    { id: 'cajon', nombre: 'Cajón de festejo', nivel: 2, uso: 'estudio',
      descripcion: 'Grave en el 1 y el «y» del 3, agudos en el resto.',
      pistas: { cajonBajo: 'X. .. .x .. .. ..', cajonAgudo: '.. x. .. x. x. x.' } },
    { id: 'banda', nombre: 'Festejo completo', nivel: 3, uso: 'baile', completo: true,
      descripcion: 'Cajón, quijada (güiro corto) y palmas.',
      pistas: { cajonBajo: 'X. .. .x .. .. ..', cajonAgudo: '.. x. .. x. x. x.', guiro: '.. .. .. .. .. x.', palmaClara: 'x. .. .. x. .. ..' } },
  ]);

  estilo('lando', { nombre: 'Landó', grupo: 'sur', pulsos: 2, sub: 6, acentos: [1, 2], bpm: [44, 55, 67], cada: 6,
    coros: ['¡Eso!'], nota: 'Perú: más lento y cadencioso que el festejo, también con cajón.' }, [
    { id: 'cajon', nombre: 'Cajón de landó', nivel: 2, uso: 'cante', completo: true,
      descripcion: 'Grave en el 1 y el 4, agudo en el 3 y el 6 con un toque en el «y» del 5.',
      pistas: { cajonBajo: 'X. .. .. x. .. ..', cajonAgudo: '.. .. x. .. .o x.' } },
  ]);

  estilo('ranchera', { nombre: 'Ranchera (vals)', grupo: 'sur', pulsos: 3, sub: 2, acentos: [1], bpm: [130, 165, 210], cada: 6,
    coros: ['¡Ajúa!', '¡Ay, ay, ay!', '¡Eso!'], nota: 'México: el vals ranchero de los mariachis, «um-pa-pa».' }, [
    { id: 'umpapa', nombre: 'Um-pa-pa', nivel: 1, uso: 'estudio',
      descripcion: 'Bajo (guitarrón) en el 1 y aro (guitarra) en el 2 y el 3.',
      pistas: { bajo: 'X. .. ..', aro: '.. x. x.' } },
    { id: 'mariachi', nombre: 'Mariachi', nivel: 2, uso: 'cante', completo: true,
      descripcion: 'Guitarrón, golpe de la vihuela y palmas suaves en el 1.',
      pistas: { bajo: 'X. .. ..', aro: '.. x. x.', palmaClara: 'o. .. ..' } },
  ]);

  estilo('corrido', { nombre: 'Corrido norteño', grupo: 'sur', pulsos: 2, sub: 4, acentos: [1], bpm: [80, 100, 120], cada: 6,
    coros: ['¡Ajúa!', '¡Eso!', '¡Arriba!'], nota: 'México del norte: polka con bajo sexto, acordeón y tarola.' }, [
    { id: 'polka', nombre: 'Polka (um-pa)', nivel: 1, uso: 'estudio',
      descripcion: 'Bajo en el 1 y el 3 y tarola en el 2 y el 4.',
      pistas: { bajo: 'X. .. x. ..', caja: '.. x. .. x.' } },
    { id: 'conjunto', nombre: 'Conjunto norteño', nivel: 2, uso: 'baile', completo: true,
      descripcion: 'Bajo, tarola con su redoble antes del 1 y bombo.',
      pistas: { bajo: 'X. .. x. ..', caja: '.. x. .. xo', bombo: 'x. .. x. ..' } },
  ]);

  // ======================= URBANOS Y ACTUALES =======================
  const DEMBOW_CAJA = '...x ..x. ...x ..x.';

  estilo('reggaeton', { nombre: 'Reguetón', pulsos: 4, sub: 4, acentos: [1], bpm: [80, 92, 110], cada: 4,
    coros: ['¡Dale!', '¡Duro!', '¡Ey!', '¡Wepa!', '¡Prende!'],
    nota: 'El dembow: bombo en los cuatro tiempos y caja en el 1-«a» y en el «y» del 2.' }, [
    { id: 'bombo', nombre: 'Bombo a negras', nivel: 1, uso: 'estudio',
      descripcion: 'El bombo en los cuatro tiempos, con el 1 marcado.',
      pistas: { bombo: 'X... x... x... x...' } },
    { id: 'dembow', nombre: 'Dembow', nivel: 1, uso: 'estudio',
      descripcion: 'El ritmo del reguetón: bombo en cada tiempo y caja en la última semicorchea del 1 y en el «y» del 2 (y lo mismo en el 3-4).',
      pistas: { bombo: 'X... x... x... x...', caja: DEMBOW_CAJA } },
    { id: 'perreo', nombre: 'Perreo', nivel: 2, uso: 'baile', completo: true,
      descripcion: 'Dembow con maracas (charles) en corcheas, palmas en el 2 y el 4 y bajo.',
      pistas: { bombo: 'X... x... x... x...', caja: DEMBOW_CAJA, maracas: 'x.o. x.o. x.o. x.o.', palmaClara: '.... x... .... x...', bajo: 'x..x ..x. x..x ..x.' } },
    { id: 'romantico', nombre: 'Reguetón romántico', nivel: 2, uso: 'cante',
      descripcion: 'Más suave: bombo, aro en lugar de caja y maracas.',
      pistas: { bombo: 'x... o... x... o...', aro: DEMBOW_CAJA, maracas: 'o.o. o.o. o.o. o.o.' } },
  ]);

  estilo('dembow', { nombre: 'Dembow dominicano', grupo: 'actual', pulsos: 4, sub: 4, acentos: [1], bpm: [110, 122, 135], cada: 3,
    coros: ['¡Dale!', '¡Ey!', '¡Prende!', '¡Duro!'], nota: 'El de República Dominicana: más rápido y con la caja más cargada.' }, [
    { id: 'base', nombre: 'Base de dembow', nivel: 1, uso: 'estudio',
      descripcion: 'Bombo en cada tiempo y caja del dembow con un golpe más al final.',
      pistas: { bombo: 'X... x... x... x...', caja: '...x ..x. ...x ..xx' } },
    { id: 'calle', nombre: 'Dembow de calle', nivel: 2, uso: 'baile', completo: true,
      descripcion: 'Bombo, caja, palmas a semicorcheas en el final y maracas.',
      pistas: { bombo: 'X... x... x..x x...', caja: '...x ..x. ...x ..xx', palmaClara: '.... x... .... x.xx', maracas: 'xoxo xoxo xoxo xoxo' } },
  ]);

  estilo('trap', { nombre: 'Trap latino', grupo: 'actual', pulsos: 4, sub: 4, acentos: [1, 3], bpm: [120, 140, 170], cada: 6,
    coros: ['¡Ey!', '¡Yeah!', '¡Dale!'], nota: 'A medio tiempo: la caja cae en el 3 de cada compás.' }, [
    { id: 'base', nombre: 'Base de trap', nivel: 1, uso: 'estudio',
      descripcion: 'Bombo en el 1 y en el «y» del 3, caja en el 3 y charles (maracas) en corcheas.',
      pistas: { bombo: 'X... .... ..x. ....', caja: '.... .... X... ....', maracas: 'x.o. x.o. x.o. x.o.' } },
    { id: 'redoble', nombre: 'Trap con redobles', nivel: 2, uso: 'cante', completo: true,
      descripcion: 'Charles en semicorcheas con redoble al final, palmas con la caja y bajo largo.',
      pistas: { bombo: 'X... ...x ..x. ....', caja: '.... .... X... ....', palmaClara: '.... .... x... ....', maracas: 'xoxo xoxo xoxo xxxx', bajo: 'X... .... ..x. ....' } },
  ]);

  estilo('salsaChoke', { nombre: 'Salsa choke', grupo: 'actual', pulsos: 4, sub: 4, acentos: [1, 3], bpm: [90, 100, 115], cada: 4,
    coros: ['¡Choke!', '¡Dale!', '¡Eso!'], nota: 'Del Pacífico colombiano (2010s): base urbana con tambores y palmas.' }, [
    { id: 'base', nombre: 'Base de salsa choke', nivel: 2, uso: 'baile', completo: true,
      descripcion: 'Bombo en el 1 y el 3, caja tipo dembow, palmas y conga a contratiempo.',
      pistas: { bombo: 'X... .... x... ....', caja: '...x ..x. ...x ..x.', palmaClara: '.... x... .... x...', congaAbierta: '..x. ..x. ..x. ..x.' } },
  ]);

  estilo('moombahton', { nombre: 'Moombahton', grupo: 'actual', pulsos: 4, sub: 4, acentos: [1], bpm: [100, 108, 115], cada: 6,
    coros: ['¡Ey!', '¡Dale!'], nota: 'Dembow con bombo de electrónica, nacido en Washington con raíz latina.' }, [
    { id: 'base', nombre: 'Base de moombahton', nivel: 1, uso: 'baile', completo: true,
      descripcion: 'Bombo en los cuatro tiempos, caja del dembow y maracas.',
      pistas: { bombo: 'X... x... x... x...', caja: DEMBOW_CAJA, maracas: '..x. ..x. ..x. ..x.' } },
  ]);

  Object.defineProperty(FlamencoMarcajes, 'info', { enumerable: false, value: INFO });

  // ---------- Instrumento a instrumento (estudio) ----------
  // De cada marcaje «completo» sale un marcaje por instrumento, para aprender cada parte por separado.
  (function () {
    const S = global.FlamencoSonidos;
    const nombreDe = id => (S && S.nombreDe ? S.nombreDe(id) : id);
    Object.keys(FlamencoMarcajes).forEach(est => {
      const lista = FlamencoMarcajes[est];
      const comp = lista.find(m => m.completo);
      if (!comp) return;
      const ins = Object.keys(comp.pistas).filter(k => comp.pistas[k].some(v => v > 0));
      if (ins.length < 2) return;
      ins.forEach(k => {
        if (lista.some(m => m.id === est + '-solo-' + k)) return;
        const d = { id: est + '-solo-' + k, nombre: 'Solo ' + nombreDe(k).toLowerCase(), nivel: 1, uso: 'estudio',
          descripcion: `La parte de ${nombreDe(k).toLowerCase()} de «${comp.nombre}», sola, para aprenderla.`,
          pulsosPorCompas: comp.pulsosPorCompas, subdivision: comp.subdivision, acentos: comp.acentos.slice(),
          pistas: { [k]: comp.pistas[k].slice() }, desglose: true };
        if (comp.etiquetas) d.etiquetas = comp.etiquetas.slice();
        lista.push(d);
      });
    });
  })();

  // ---------- Compás en silencio (para secuencias) ----------
  (function () {
    Object.keys(FlamencoMarcajes).forEach(est => {
      const lista = FlamencoMarcajes[est];
      const ref = lista.find(m => m.uso === 'estudio') || lista[0];
      if (!ref) return;
      const d = { id: est + '-silencio', nombre: 'Compás en silencio', nivel: 2, uso: 'estudio', soloSecuencia: true,
        descripcion: 'No suena nada: el ritmo lo llevas tú. Se usa en secuencias, entre compases que sí suenan.',
        pulsosPorCompas: ref.pulsosPorCompas, subdivision: ref.subdivision, acentos: ref.acentos.slice(),
        pistas: { clave: new Array(ref.pulsosPorCompas * ref.subdivision).fill(0) } };
      if (ref.etiquetas) d.etiquetas = ref.etiquetas.slice();
      lista.push(d);
    });
  })();

  /*
   * crearJaleador(): coros ocasionales («¡Azúcar!», «¡Wepa!»…) que el motor pide en cada paso.
   * Solo suenan si hay voces grabadas. Respeta los pasos y la probabilidad del marcaje y la
   * separación mínima del estilo. jalear.reiniciar() al cambiar de marcaje.
   */
  function crearJaleador() {
    let ultimo = -Infinity, ultimoTexto = null;
    function jalear(est, m, paso, compas) {
      if (!m || !m.jaleos || !m.jaleos.pasos.includes(paso)) return null;
      const cfg = (INFO[est] && INFO[est].jaleos) || { minCompases: 4, textos: ['¡Wepa!'] };
      if (compas < 2) return null;
      if (compas - ultimo < cfg.minCompases) return null;
      if (Math.random() >= m.jaleos.probabilidad) return null;
      ultimo = compas;
      // al azar entre los del palo, sin repetir el anterior
      const resto = cfg.textos.length > 1 ? cfg.textos.filter(t => t !== ultimoTexto) : cfg.textos;
      ultimoTexto = resto[Math.floor(Math.random() * resto.length)];
      return ultimoTexto;
    }
    jalear.reiniciar = () => { ultimo = -Infinity; };
    return jalear;
  }
  Object.defineProperty(FlamencoMarcajes, 'crearJaleador', { enumerable: false, value: crearJaleador });

  // ---------- Marcajes complejos (22-dic, pedido de Lito): 4 más en cada estilo que tenía 4 o menos ----------
  // Aquí solo van los golpes; nombres, descripciones y traducciones están en musica-comun/v1/metronomo/complejos.js.
  if (global.MusicaComplejos) global.MusicaComplejos.poner(FlamencoMarcajes, {
    son: [
      ['cruzado',   { clave: 'X..x ..x. ..x. x...', maracas: '.oo. oo.o oo.o .ooo' }],
      ['tresvoces', { clave: 'X..x ..x. ..x. x...', bajo: '...x ..x. ...x ..x.', campana: 'X.oo x.oo X.oo x.oo' }],
      ['relleno',   { clave: 'x..x ..x. ..x. x...', bongoMacho: 'Xoxo xo.o Xoxo xo.o', bongoHembra: '.... ..x. .... ..xo', bajo: '...x ..x. ...x ..x.' }],
      ['redoble',   { clave: 'X..x ..x. ..x. x...', bongoMacho: 'xo.o xo.o xo.o xxxx', bongoHembra: '.... ..x. .... ..Xx', bajo: '...x ..x. ...x ..x.' }],
    ],
    mambo: [
      ['cruzado',   { cascara: 'X.x. xx.x x.xx .xx.', congaSlap: '.o.o ..o. .o.. o..o' }],
      ['tresvoces', { clave: '..x. x... X..x ..x.', campana: 'X.o. x.oo X.o. x.oo', bajo: '...x ..x. ...x ..x.' }],
      ['contra',    { congaAbierta: '...x ..xx ...x ..xx', campana: '..x. ..x. ..x. ..x.', bajo: '...x ..x. ...x ..x.', bombo: 'x... .... .... ....' }],
      ['remate',    { timbal: 'x.xx x.xx X... ....', campana: 'X.o. x.o. X... ....', bajo: '...x ..x. X... ....' }],
    ],
    guaguanco: [
      ['cruzado',   { clave: 'X..x ...x ..x. x...', congaSlap: '.oo. ooo. oo.o .ooo' }],
      ['relleno',   { clave: 'x..x ...x ..x. x...', congaSlap: 'oxoo oxoo oxoo oxoo', congaAbierta: '..x. ..xx .... ..x.', tumbadora: '.... .... .... ..X.' }],
      ['cambiados', { clave: 'o..o ...o ..o. o...', congaSlap: 'X..x ..x. .x.. x.x.', tumbadora: '.... .... .... ..x.' }],
      ['redoble',   { clave: 'X..x ...x ..x. x...', cascara: 'o.oo .o.o o.o. oo.o', congaAbierta: '.... ..xx .... xxxx', tumbadora: '.... .... .... ..X.' }],
    ],
    danzon: [
      ['cruzado',  { timbal: 'X.xx .xx. x.x. x...', guiro: '.o.. o..o .o.o .ooo' }],
      ['relleno',  { timbal: 'Xoxx oxxo xoxo xooo', bajo: 'x... x... x... x...' }],
      ['redoble',  { timbal: 'X.xx .xx. x.x. xxxx', guiro: 'X.xx X.xx X.xx X...', bajo: 'x... x... x... x...' }],
      ['completo', { timbal: 'X.xx .xx. x.x. x...', guiro: 'X.xx X.xx X.xx X.xx', congaSlap: '..x. .... ..x. ....', congaAbierta: '.... ..xx .... ..xx', bajo: 'x... ..x. x... x...' }],
    ],
    bolero: [
      ['cruzado', { maracas: 'X... x.x. x... x.x.', guiro: '..oo .o.o ..oo .o.o' }],
      ['relleno', { bongoMacho: 'xoxo xoxo xoxo x.oo', bongoHembra: '.... .... .... .x..', bajo: 'x... .... x... x...' }],
      ['dobles',  { bajo: 'Xo.. .... xo.. ....', congaSlap: '.... xo.. .... ....', congaAbierta: '.... .... .... xo..', maracas: '..o. ..o. ..o. ..o.' }],
      ['redoble', { bongoMacho: 'xoxo xo.o xoxo xxxx', bongoHembra: '.... .... .... ..Xx', maracas: 'x... x.x. x... x...', bajo: 'x... .... x... x...' }],
    ],
    boogaloo: [
      ['cruzado',   { campana: 'X.x. x.xx x.x. x.xx', congaSlap: '.o.o .x.. .o.o .x..' }],
      ['cambiados', { campana: 'X..x ..x. .x.. x.x.', palmaClara: '.... x... .... x...', bajo: 'x... .... x... ....' }],
      ['completo',  { palmaClara: '.... X... .... X...', campana: 'x.o. x.o. x.o. x.o.', congaSlap: '..x. x..o ..x. x...', congaAbierta: '.... ..xx .... ..xx', bajo: 'X..x ..x. x..x ..x.' }],
      ['remate',    { palmaClara: '..x. X.x. X... ....', campana: 'x.o. x.xx X... ....', bajo: 'X..x ..x. X... ....' }],
    ],
    timba: [
      ['cruzado',  { campana: 'X.x. x..x X.x. x..x', caja: '.o.o .xo. .o.o .xo.' }],
      ['completo', { clave: '..x. x... X..x ...x', bombo: '...x ..x. ...x ..x.', campana: 'x.oo x.o. x.oo x.o.', caja: '..x. .o.. ..x. .oo.', congaAbierta: '.... .xxx .... .xxx', bajo: '...x .x.. x..x ..x.' }],
      ['contra',   { bajo: '...x .x.. ...x ..x.', caja: '..x. ..x. ..x. ..xx', campana: '.x.. .x.. .x.. .x..', bombo: 'x... .... .... ....' }],
      ['redoble',  { bombo: '...x ..x. ...x ..x.', campana: 'x.o. x.o. x.o. x...', timbal: '.... ..x. .... Xxxx', bajo: '...x ..x. .x.x ....' }],
    ],
    afro68: [
      ['cruzado',  { campana: 'X.x .xx .x. x.x', congaAbierta: '.o. o.. o.o .o.' }],
      ['tresdos',  { tumbadora: 'X.. x.. x.. x..', campana: 'X.x .x. x.x .x.' }],
      ['completo', { campana: 'X.x .xx .x. x.x', maracas: 'x.o x.o x.o x.o', congaSlap: '.x. x.. .x. x..', congaAbierta: '..x ..x ..x .xx', tumbadora: 'x.. .x. x.. ...' }],
      ['redoble',  { campana: 'X.x .xx .x. x.x', congaAbierta: '..x ..x ..x xxx', tumbadora: 'x.. ... x.. ..X' }],
    ],
    plena: [
      ['cruzado',   { tumbadora: 'X... ..x. x... ..x.', bongoMacho: '..o. x..o ..o. x..o', bongoHembra: '.o.. .o.. .o.. .o..' }],
      ['relleno',   { tumbadora: 'X... .... x... ..x.', bongoMacho: '..xo .oxo ..xo .oxo', bongoHembra: '.o.. x.o. .o.. x.oo' }],
      ['cambiados', { bongoMacho: 'X..x ..x. .x.. x.x.', tumbadora: 'x... .... x... ....', guiro: '..o. o... o.o. ...o' }],
      ['remate',    { bongoMacho: 'x.xx x.xx X... ....', tumbadora: 'X... ..x. X... ....', guiro: 'X.oo X.oo X... ....' }],
    ],
    bomba: [
      ['cruzado',   { cascara: 'X... x.x. ..x. x...', congaSlap: '.oxo .o.o oo.o .oxo' }],
      ['cambiados', { congaSlap: 'X..x ..x. .x.. x.x.', tumbadora: 'x... .... ..x. ....', maracas: 'o... o... o... o...' }],
      ['completo',  { cascara: 'X... x.x. ..x. x...', maracas: 'x... o... x... o...', tumbadora: 'x... ..x. ..x. ....', congaSlap: '.... x... .... x.o.', congaAbierta: '..o. ...x .... ..xx' }],
      ['redoble',   { cascara: 'X... x.x. ..x. x...', tumbadora: 'x... .... ..x. ....', congaAbierta: '.... ..xx .... Xxxx' }],
    ],
    vallenato: [
      ['relleno',   { guiro: 'X.xx x.xx X.xx x.xx', congaSlap: 'oo.x oo.o oo.x oo.o', bongoHembra: 'x... ..x. x... ..x.' }],
      ['cambiados', { bongoMacho: 'X..x ..x. .x.. x.x.', guiro: 'x.oo x.oo x.oo x.oo', bajo: 'x... .... x... x...' }],
      ['tresvoces', { guiro: 'X.xx X.xx X.xx X.xx', bongoMacho: '...o x..x ...o x..x', bajo: 'x... .... x... ..x.' }],
      ['redoble',   { guiro: 'X.xx X.xx X.xx X.xx', bongoMacho: '...o x... ..xx xxxx', bongoHembra: 'x... .... x... ..Xx', bajo: 'x... .... x... x...' }],
    ],
    bossa: [
      ['cruzado',   { aro: 'X..x ..x. ..x. .x..', maracas: '.oo. oo.o oo.o o.oo' }],
      ['tresvoces', { aro: 'X..x ..x. ..x. .x..', bombo: 'x..o x..o x..o x..o', maracas: 'x.oo x.oo x.oo x.oo' }],
      ['relleno',   { aro: 'x..x ..x. ..x. .x..', maracas: 'xooo xoxo xooo xoxo', bombo: 'x..o x..o x..o x..o' }],
      ['cambiados', { aro: 'X..x ..x. .x.. x.x.', bombo: 'x... .... x... ....', maracas: 'o.o. o.o. o.o. o.o.' }],
    ],
    samba: [
      ['cruzado',   { tamborim: 'X.x. .x.x .x.. x.x.', caja: '.o.o o.o. o.oo .o.o' }],
      ['tresvoces', { surdo: 'o... X... o... X.o.', tamborim: 'x.x. .x.x .x.. x.x.', campana: 'x..x ..x. x..x .x..' }],
      ['contra',    { tamborim: '.x.x .x.x .x.x .xx.', caja: '..o. ..o. ..o. ...o', surdo: '.... x... .... X...' }],
      ['redoble',   { surdo: 'o... X... o... X...', caja: 'xoox xoox xoox xxxx', tamborim: 'x.x. .x.x .... ....', maracas: 'xoox xoox xoox xoox' }],
    ],
    baiao: [
      ['cruzado',   { bombo: 'X..x ..x. X..x ....', triangulo: '.oo. oo.o .oo. oxoo' }],
      ['relleno',   { bombo: 'X..x .... X..x ....', aro: '.... x..o .... x.o.', triangulo: 'ooxo ooxo ooxo ooxo' }],
      ['dobles',    { bombo: 'Xo.. .... xo.. ....', aro: '.... xo.. .... xo..', triangulo: '..x. ..x. ..x. ..x.' }],
      ['redoble',   { bombo: 'X..x .... X..x ....', aro: '.... x... .... xxxx', triangulo: 'oo.x oo.x oo.x oo.x' }],
    ],
    tango: [
      ['cambiados', { bajo: 'X. .x .. X.', aro: '.. x. .. .x', guiro: '.o .. o. ..' }],
      ['contra',    { aro: '.x .o .x .X', bajo: 'X. .. .. ..', guiro: '.. .x .. .x' }],
      ['dobles',    { bajo: 'Xo.. .... xo.. ....', aro: '.... xo.. .... xo..', guiro: '..o. ..o. ..o. ..o.' }],
      ['remate',    { bajo: 'X... x... X... ....', aro: '.... ..xx X... ....', guiro: '..o. x.xo .... ....' }],
    ],
    milonga: [
      ['cruzado',   { bajo: 'X. .x x. x.', aro: '.o o. .o .o' }],
      ['tresvoces', { bajo: 'X. .x .. x.', aro: '.. x. .x .x', guiro: 'o. o. o. o.' }],
      ['redoble',   { bajo: 'X... ..x. x... x...', aro: '..o. .... ..o. xxxx', cajonBajo: 'x... .... x... ....' }],
      ['remate',    { bajo: 'X... ..x. X... ....', aro: '..x. x.xx X... ....' }],
    ],
    candombe: [
      ['cruzado',  { bongoMacho: '.xo. .xo. .xo. .xo.', tumbadora: 'X..x o..x X..x o..x' }],
      ['relleno',  { bongoMacho: '.xx. .xx. .xx. .xx.', congaAbierta: 'o..x ooox o..x oxoo', tumbadora: 'X... ..x. .... x...' }],
      ['completo', { cascara: 'x.x. .x.x ..x. x...', bongoMacho: '.xx. .xx. .xx. .xx.', congaAbierta: '...x x..x ..x. ..xo', congaSlap: 'o... .... o... x...', tumbadora: 'X..x ..x. .... x...' }],
      ['redoble',  { cascara: 'x.x. .x.x ..x. x...', bongoMacho: '.xx. .xx. .xx. .xx.', congaAbierta: '.... x... ..x. xxxx', tumbadora: 'X... ..x. .... x...' }],
    ],
    chacarera: [
      ['tresdos', { bomboLeguero: 'X...x. ..x...', palmaClara: 'X..... x.....' }],
      ['relleno', { bomboLeguero: 'X..... x...x.', aro: 'ooxoxo ooxoxo', palmaClara: 'x..... x.....' }],
      ['dobles',  { bomboLeguero: 'Xo.... xo....', aro: '..xoxo ..xoxo' }],
      ['redoble', { bomboLeguero: 'X...x. X.....', aro: '..x.x. xxxxxx', palmaClara: 'x..... x.....' }],
    ],
    zamba: [
      ['tresdos',   { bomboLeguero: 'X...x. ..x...', aro: 'x..... x.....' }],
      ['dobles',    { bomboLeguero: 'Xo.... xo....', aro: '....xo ..xoxo' }],
      ['relleno',   { bomboLeguero: 'X..... ..x.x.', aro: '.oxoxo xo.o.o', bajo: 'x..... ......' }],
      ['tresvoces', { bomboLeguero: 'X..... ....x.', aro: '..x.x. x.x...', bajo: 'x...x. ..x...' }],
    ],
    joropo: [
      ['tresdos',   { bajo: 'X...x. ..x...', maracas: 'X..... x.....' }],
      ['cruzado',   { maracas: '.xoxox .xoxox', bajo: 'X..... x.....' }],
      ['cambiados', { maracas: 'XooXoo XooXoo', bajo: '..x... x...x.', aro: 'x..x.. x..x..' }],
      ['redoble',   { maracas: 'XoxoXo Xxxxxx', bajo: 'x...x. ..x...' }],
    ],
    festejo: [
      ['cruzado',  { cajonBajo: 'X....x ..x...', cajonAgudo: '.ooxo. xo.oxo' }],
      ['relleno',  { cajonBajo: 'X....x ......', cajonAgudo: '.oxoo. xoxoxo', palmaClara: 'x..... x.....' }],
      ['completo', { cajonBajo: 'X....x ..x...', cajonAgudo: '..x... x.x.x.', guiro: 'o.o.o. o.o.x.', palmaClara: 'x..... x.....', campana: 'x.x..x .x..x.' }],
      ['remate',   { cajonBajo: 'X..x.X ......', cajonAgudo: '..x.x. ......', palmaClara: 'x..x.X ......' }],
    ],
    lando: [
      ['tresdos',   { cajonBajo: 'X...x. ..x...', palmaClara: 'x..... x.....' }],
      ['dobles',    { cajonBajo: 'Xo.... xo....', cajonAgudo: '....xo ..xoxo' }],
      ['relleno',   { cajonBajo: 'X..... x.....', cajonAgudo: '.o.oxo .oooxo', palmaClara: '..x... ..x...' }],
      ['tresvoces', { cajonBajo: 'X..... x..x..', cajonAgudo: '..o.x. ..o.xo', campana: 'x.x..x .x..x.' }],
    ],
    ranchera: [
      ['cruzado', { bajo: 'X. .x ..', aro: '.o x. xo' }],
      ['tresdos', { bajo: 'X. .x ..', aro: 'x. x. x.' }],
      ['contra',  { aro: '.x .o .x', bajo: 'X. .. ..' }],
      ['redoble', { bajo: 'X... .... ....', aro: '.... x... xxxx', palmaClara: 'o... .... ....' }],
    ],
    corrido: [
      ['cruzado', { bajo: 'X..x x...', caja: '.ox. .oxo' }],
      ['relleno', { bajo: 'X... x...', caja: 'ooxo ooxo', bombo: 'x... x..o' }],
      ['dobles',  { bombo: 'Xo.. xo..', caja: '..xo ..xo' }],
      ['redoble', { bajo: 'X... x...', caja: '..x. xxxx', bombo: 'x... x...' }],
    ],
    reggaeton: [
      ['cruzado',  { caja: '...X ..X. ...X ..X.', maracas: 'xoo. xo.o xoo. xo.o' }],
      ['relleno',  { bombo: 'X... x... x... x...', caja: '...x ..x. ...x ..x.', maracas: 'xoxo xoxo xoxo xoxo' }],
      ['remate',   { bombo: 'X... x... X... ....', caja: '...x ..xx X... ....', palmaClara: '.... x... x... ....' }],
      ['redoble',  { bombo: 'X... x... x... x...', caja: '...x ..x. ...x xxxx', bajo: 'x..x ..x. x..x ....' }],
    ],
    dembow: [
      ['cambiados', { caja: 'X..x ..x. .x.. x.x.', bombo: 'X... x... x... x...' }],
      ['relleno',   { bombo: 'X... x... x..x x...', caja: 'o.ox o.x. o.ox o.xx', maracas: 'xoxo xoxo xoxo xoxo' }],
      ['remate',    { bombo: 'X... x... X... ....', caja: '...x x.xx X... ....', palmaClara: '.... x... X... ....' }],
      ['redoble',   { bombo: 'X... x... x... ....', caja: '...x ..x. ..xx xxxx', palmaClara: '.... x... .... ....' }],
    ],
    trap: [
      ['relleno',   { bombo: 'X... ...x ..x. ....', caja: '...o .o.. X..o .oo.', maracas: 'x.o. x.o. x.o. x.oo' }],
      ['cambiados', { maracas: 'X..x ..x. .x.. x.x.', bombo: 'X... .... ..x. ....', caja: '.... .... X... ....' }],
      ['contra',    { bombo: 'X... ...x ..x. .x..', maracas: '..x. ..x. ..x. ..xx', caja: '.o.. ..o. .o.. ..o.' }],
      ['redoble',   { bombo: 'X... ...x ..x. ....', maracas: 'x.x. x.x. x.x. xxxx', caja: '.... .... X... ..xx' }],
    ],
    salsaChoke: [
      ['cruzado',  { caja: 'X..x ..x. ...x ..x.', congaAbierta: '.oo. oo.o ooo. oo.o' }],
      ['completo', { bombo: 'X... .... x... ....', caja: '...x ..x. ...x ..x.', palmaClara: '.... x... .... x...', campana: 'x.o. x.o. x.o. x.o.', congaAbierta: '.... ..xx .... ..xx', bajo: '...x ..x. ...x ..x.' }],
      ['remate',   { bombo: 'X... x... X... ....', caja: '...x ..xx X... ....', palmaClara: '.... x.x. X... ....' }],
      ['redoble',  { bombo: 'X... .... x... ....', caja: '...x ..x. ...x xxxx', palmaClara: '.... x... .... x...', campana: 'x.o. x.o. x.o. x...' }],
    ],
    moombahton: [
      ['relleno',   { bombo: 'X... x... x... x...', caja: 'o.ox o.x. o.ox o.x.', maracas: 'xoxo xoxo xoxo xoxo' }],
      ['tresvoces', { bombo: 'X... x... x... x...', caja: '...x ..x. ...x ..x.', campana: 'x..x ..x. .x.. x...' }],
      ['remate',    { bombo: 'X... x... X... ....', caja: '...x ..xx X... ....', maracas: '..x. ..x. .... ....' }],
      ['redoble',   { bombo: 'X... x... x... x...', caja: '...x ..x. ...x xxxx', maracas: '..x. ..x. ..x. ..x.' }],
    ],
  });

  global.FlamencoMarcajes = FlamencoMarcajes;
})(typeof window !== 'undefined' ? window : globalThis);
