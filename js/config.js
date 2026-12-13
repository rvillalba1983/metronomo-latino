/*
 * config.js — Lo propio de esta web para el código común (musica-comun, nivel 2 «metrónomo»).
 * Se carga el primero, en <head>. El código común vive en https://rvillalba1983.github.io/musica-comun/v1/
 *   web        columna web en Supabase e idioma (data-web de antes)
 *   prefijo    claves del navegador (localStorage, IndexedDB): NO cambiarlo o se pierde lo guardado
 *   inicio     palo o estilo (y marcaje) por defecto
 *   cuenta     sonido de la cuenta de entrada y de «Ajustar con toques»
 *   palabras, usos, voces, bpmLargo, bpmCorto, compasEn, notaGrabar: textos de esta web
 *   editorFilas  'todas' | 'usadas' | [ids]: filas del editor de marcajes
 */
window.MusicaApp = {
  "web": "latino",
  "nombre": "Metrónomo latino",
  "prefijo": "metronomo-latino",
  "inicio": {
    "palo": "salsa",
    "marcaje": "salsa-pulso"
  },
  "cuenta": "clave",
  "palabras": {
    "Palo": "Estilo",
    "palo": "estilo",
    "cante": "acompañar",
    "voces": "coros"
  },
  "usos": {
    "estudio": "Para estudiar",
    "cante": "Acompañar un tema",
    "baile": "Para bailar"
  },
  "voces": {
    "uno": "coro",
    "varios": "coros"
  },
  "bpmLargo": "golpes por minuto",
  "bpmCorto": "golpes/min",
  "compasEn": "Bar",
  "editorFilas": "usadas"
};
window.MusicaApp.version = ((document.currentScript && document.currentScript.src) || '').split('v=')[1] || '1';
