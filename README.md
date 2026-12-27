# Metrónomo latino

Metrónomo web por estilos de música latina e iberoamericana, de la salsa de siempre a los ritmos actuales, para estudiar cada instrumento, acompañar un tema o bailar. Funciona en el navegador, sin instalar nada.

**Web:** https://rvillalba1983.github.io/metronomo-latino/

Es hermano del [Metrónomo flamenco](https://rvillalba1983.github.io/metronomo-flamenco/): comparte motor, interfaz, secuencias, marcajes propios y la misma cuenta de Supabase (con sus propios datos).

## Qué hace

- **34 estilos.** Principales: salsa, son cubano, chachachá, merengue, bachata, cumbia, bossa nova, samba, tango y reguetón. Caribe: mambo, rumba guaguancó, danzón, bolero, boogaloo, timba, afro 6/8, plena y bomba. Sudamérica y México: vallenato, baião y forró, milonga, candombe, chacarera, zamba, joropo, festejo, landó, ranchera y corrido norteño. Urbanos: dembow, trap latino, salsa choke y moombahton.
- **Marcajes:** de estudio (pulso, claves 2-3 y 3-2, cada instrumento por separado), para acompañar un tema y para bailar. De cada marcaje completo salen solos los «Solo clave», «Solo conga»… para aprender cada parte.
- **Tempo «de siempre»:** el bpm es el que marcaría un metrónomo normal para la notación habitual de cada estilo (negra; blanca en los estilos con clave de dos compases; negra con puntillo en 6/8). La figura sale junto al número.
- **Instrumentos:** clave, cáscara, aro, campana (cencerro), triángulo, güiro, güira, maracas, conga abierta y tapao, tumbadora, bongó macho y hembra, timbal, tambora, tamborim, surdo, bombo legüero, cajón (peruano) grave y agudo, bombo y caja de batería, bajo, palmas y coros grabados.
- **Contar en voz alta** (opcional, apagado por defecto): una voz dice los números de cada pulso al ritmo, según cómo se cuenta el marcaje más fuerte en los acentos. Habla en el idioma de la web.
- **Secuencias por minutos** y por compases, con plantillas: calentamiento, subida, escalera, tema completo (verso, montuno y mambo en los estilos cubanos), clase de baile…
- **Tus marcajes y tus sonidos:** editor sobre la rejilla y grabación/subida de golpes y coros. Con Google se guardan en la web para todos; sin sesión, en el navegador.
- **App instalable (PWA)** que funciona sin conexión y suena con la pantalla bloqueada.
- **Común a los cuatro metrónomos:** vista en círculo, en fila o en escenario (con los palitos), silencios al azar, «Revisa tu compás» con el micrófono, grabar en audio o en vídeo, descargar el ritmo en un archivo, reloj MIDI, compartir por enlace o QR, «Mi práctica», rutinas, cuaderno de alumnos y copia de seguridad. 62 idiomas.

## Estructura

| Archivo | Qué contiene |
|---|---|
| `js/sonidos.js` | Instrumentos sintetizados con Web Audio y `CATALOGO` (id, nombre, familia) que usa toda la interfaz |
| `js/sonidos-reales.js` | Grabaciones CC0 de palmas y cajón |
| `js/marcajes.js` | Estilos y patrones (`estilo(id, info, marcajes)`), desglose por instrumento, compás en silencio y coros |
| `js/config.js` | Lo propio de esta web para el código común: nombre, prefijo de claves, palo/estilo por defecto, textos |
| `/musica-comun/v1/…` | Código común (motor, voz que cuenta, círculo, secuencias, editor, grabador, nube, idiomas, PWA, móvil): repo [musica-comun](https://github.com/rvillalba1983/musica-comun) |
| `docs/CONFIGURACION.md` | Pages, Supabase y login de esta web (lo común, en musica-comun) |

Para añadir un estilo: una llamada a `estilo(...)` en `js/marcajes.js`. Para un instrumento nuevo: su función en `js/sonidos.js`, en `SINTES` y en `CATALOGO`.

## Supabase

Mismo proyecto que el metrónomo flamenco; esta web usa `web = 'latino'` y usuarios y administrador son comunes. Todo el SQL está en [musica-comun/supabase/](https://github.com/rvillalba1983/musica-comun/blob/main/supabase/README.md) (ya ejecutado) y la configuración (Redirect URL incluida) en [docs/CONFIGURACION.md](docs/CONFIGURACION.md).

Notación de los patrones: `X` acento, `x` normal, `o` suave, `.` silencio. En güiro y güira, `X` es el raspado largo.

## Código común

El motor y las herramientas comunes viven en el repo [musica-comun](https://github.com/rvillalba1983/musica-comun) y se cargan desde `https://rvillalba1983.github.io/musica-comun/v1/`. Aquí queda solo lo propio de esta web: `js/config.js`, sonidos, marcajes, plantillas, `js/app.js`, diseño (`css/estilo.css`, `img/`) y traducciones (`i18n/`). Para probar en local hay que servir la carpeta que contiene este repo y `musica-comun` a la vez (`python3 -m http.server` desde la carpeta de arriba).

## Licencia

El código propio de este proyecto se publica bajo la **BSD Zero Clause License
(0BSD)**: puedes usarlo, copiarlo, modificarlo, venderlo e incluirlo en productos
cerrados sin pedir permiso, sin pagar y sin tener que citar al autor. Ver [LICENSE](LICENSE).

Las dependencias y recursos de terceros (tipografías, sonidos, librerías, voces…)
**mantienen su propia licencia**: ver [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
