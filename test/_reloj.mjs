// Precarga para correr la batería con OTRA fecha/hora, sin tocar ninguna prueba:
//   GG_FECHA=2026-11-15T23:30 NODE_OPTIONS="--import /ruta/al/repo/test/_reloj.mjs" bash test/todo.sh
// Las pruebas de navegador lanzan Chromium con puppeteer.launch(); aquí se envuelve ese lanzamiento para que CADA página nueva
// arranque con `Date` desplazado (new Date(), Date.now()). Sirve para cazar pruebas que solo pasan a ciertas horas o días de la semana
// (pasó con «Mi puesto» y el Panel un lunes, y con el calendario de reservas por la noche).
import puppeteer from 'puppeteer-core';
const objetivo = process.env.GG_FECHA ? new Date(process.env.GG_FECHA).getTime() : null;
if(objetivo && !Number.isNaN(objetivo)){
  const desfase = objetivo - Date.now();
  const script = `(() => { const off = ${desfase}; const R = Date; function F(...a){ if(!(new.target)) return new R(R.now() + off).toString(); if(a.length === 0) return new R(R.now() + off); return new R(...a); } F.prototype = R.prototype; F.now = () => R.now() + off; F.UTC = R.UTC; F.parse = R.parse; window.Date = F; })();`;
  const lanzar = puppeteer.launch.bind(puppeteer);
  puppeteer.launch = async (...args) => {
    const b = await lanzar(...args);
    const nueva = b.newPage.bind(b);
    b.newPage = async (...a) => { const p = await nueva(...a); await p.evaluateOnNewDocument(script); return p; };
    return b;
  };
}

// 18/12: con GG_FECHA_NODE=1 TAMBIÉN el reloj de Node (el de la propia prueba) va desplazado, así prueba y página ven la misma fecha. Sirve para FIJAR el
// mundo de las pruebas que traen fechas de 2026 escritas a mano (IS, serie de facturas…): con el reloj fijado dan el mismo resultado en cualquier año.
if(objetivo && !Number.isNaN(objetivo) && process.env.GG_FECHA_NODE){
  const off = objetivo - Date.now(), R = Date;
  class F extends R {
    constructor(...a){ if(a.length === 0) super(R.now() + off); else super(...a); }
    static now(){ return R.now() + off; }
  }
  globalThis.Date = F;
}
