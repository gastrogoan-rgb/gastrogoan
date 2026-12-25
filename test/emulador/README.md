# Banco de pruebas con Firebase de verdad (emulador oficial)

## Por qué existe

Las demás pruebas corren **sin Firebase**. Cubren "¿funciona la app?" pero
no "¿qué pasa cuando la nube contesta?". Por ese hueco se colaron a
producción, en una sola semana:

- El selector de idioma no hacía nada (la nube devolvía el idioma viejo).
- Distribución del Trabajo se quedaba congelada al borrar un empleado
  desde otro dispositivo.
- El móvil del dueño no sincronizaba (no sabía a qué nube conectarse).
- Los avisos push de un dispositivo borraban los de los demás.

Los cuatro **solo aparecen con la nube conectada de verdad y con más de un
dispositivo**. Ninguna prueba local podía verlos.

Esto levanta el emulador oficial de Firebase (Realtime Database + Auth) y
abre **dos navegadores reales** contra él, así que el escenario es el de
verdad, no una simulación.

## Cómo se usa

```bash
bash test/emulador/run.sh
```

Levanta lo que haga falta, corre la prueba y apaga los emuladores.
La primera vez descarga ~35 MB (el emulador de Firebase); después va en
caché.

## Qué comprueba hoy

- Los dos dispositivos llegan a "Nube conectada" de verdad (no simulada).
- Lo creado en uno —empleado y su ficha de trabajo— aparece solo en el otro.
- Un borrado desde un dispositivo no rompe la pantalla del otro.

## Varios aparatos con cortes de red: `run-subida-comprobada.sh` (25/12)

```bash
bash test/emulador/run-subida-comprobada.sh
```

Cada aparato es un navegador con su propio cable (un proxy TCP) que se corta de
verdad. Comprueba que nadie pisa lo de nadie: tablets que vuelven de un corte,
dos ventas del mismo ingrediente a la vez, cortes a mitad de subida, 4 tablets a
la vez con cortes al azar, dos pestañas del mismo aparato y cuánto tarda en
reconectar. **Correrla siempre que se toque la sincronización** (js/core.js,
`flushCloudSync` y alrededores). Con `SC_SOLO=1,3` solo esos casos, con
`SC_SEG=60` más caña y con `SC_CORTE=150` un corte de internet más largo.

## Qué falta por cubrir (siguiente paso)

La carrera exacta del bug de Distribución del Trabajo —que el borrado
remoto deje una clave sin valor— **todavía no se reproduce aquí**: hace
falta afinar los tiempos para que el segundo dispositivo dé por
sincronizada la ficha justo antes de que la borren. Ese caso sí está
cubierto por la prueba de `test/audit-active.mjs` (bloque H), que llama a
`mergeStockField` directamente.

Pendientes de añadir, por valor:
1. Cambiar el idioma en un dispositivo y comprobar que la nube no lo pisa.
2. Un dispositivo nuevo del dueño que solo tiene la licencia: debe
   encontrar la nube solo (vía `tenantLookup`).
3. Suscripciones push de dos dispositivos: ninguna debe borrar la otra.
4. Dos dispositivos cobrando la misma mesa a la vez.

## Hallazgo que solo se vio aquí

**Firebase no guarda objetos vacíos.** Una ficha de distribución sin
contenido ni siquiera viaja entre dispositivos. Es la raíz del bug de
Distribución del Trabajo, y no había forma de comprobarlo sin un Firebase
de verdad.

## Nota sobre el SDK

`gstatic.com` puede estar bloqueado en el entorno de pruebas, así que el
SDK se sirve desde `__sdk/`, sacado del paquete npm `firebase` (mismo
código que el de la CDN). Al fichero de Auth se le añade un trozo que
manda la autenticación al emulador: **eso solo existe en pruebas, nunca en
lo que se entrega al cliente**.


## Dos trampas del propio banco (1/09/2026)

**El banco estuvo roto y no se notaba.** Seis de los ocho escenarios fallaban
con el síntoma "el primer dispositivo no conecta", que apunta a la red. No era
la red: `arrancar()` escribía `DB.business.ownFirebase` justo después del
`goto`, y `loadDB()` es asíncrona — se rellenaba el DB por defecto, se
guardaba, y un instante después `loadDB()` resolvía y REEMPLAZABA `DB` entero
con lo de IndexedDB, que no tenía nada. La nube desaparecía y el aparato se
quedaba en local. Ahora se espera a `dbReadyPromise` antes de tocar nada.

⚠️ **Un escenario que lanza una excepción tumbaba el proceso entero**, así que
los de después ni se ejecutaban: un problema de entorno escondía todo lo demás.
Los accesos a datos que puedan no haber llegado van con guarda.

Y una lección de método: cuando un escenario falla, que diga POR QUÉ. `ok('El
primer dispositivo conecta', false)` no lleva a ninguna parte; con el estado
del indicador de nube, las apps de Firebase creadas y si `ownFirebase` está en
`DB.business`, la causa aparece en la primera pasada. Se perdieron dos
intentos persiguiendo la hipótesis equivocada por no tener eso.
