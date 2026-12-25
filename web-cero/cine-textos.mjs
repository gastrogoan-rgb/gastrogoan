/* Textos de los apartados rodados en 3D. Cada texto vive en un rectángulo del decorado (q, lo define la escena en rodaje/escenas/*.py).
   k = [parada, segundos desde que llega la cámara, segundos respecto a que se vaya] · w ancho en px · r = alto/ancho sin la perspectiva · l líneas ([texto, clase]); *gordo*; el punto final sale verde · m solo en pc o mo · en/sa = lo que tarda en salir/irse
   Las frases son las aprobadas por el dueño para Trayectoria (24/12); la del principio, propuesta el 25/12 y aceptada. */
const T=(x)=>({t:[
 {q:'intro',k:[0,-.8,.1],en:2.8,fx:'luz',c:'esm',w:{pc:1000,mo:800},r:{pc:.371,mo:.74},l:{pc:x.intro,mo:x.introM}},
 {q:'escuela',k:[1,-.5,.1],c:'esm',w:{pc:900,mo:800},r:{pc:.36,mo:.44},l:x.escuela},
 {q:'nota',k:[1,.9,0],c:'mano',w:300,r:.62,l:x.nota},
 {q:'grandes',k:[2,-.5,.1],c:'esm',w:{pc:1000,mo:800},r:{pc:.088,mo:.43},l:{pc:x.grandes,mo:x.grandesM}},
 {q:'master',k:[3,-.4,.1],c:'oro',w:900,r:.30,l:x.master},
 {q:'truck',k:[4,-.2,.15],c:'mano',w:1000,r:.157,l:x.truck},
 {q:'covid',k:[5,1.5,-.3],en:.9,c:'lama',w:1000,r:.37,l:x.covid},
 {q:'local',k:[6,-.2,.15],c:'mano',w:1000,r:.157,l:{pc:x.local,mo:x.localM}},
 {q:'cerre',k:[7,-.3,-1.0],c:'esm',w:{pc:1000,mo:800},r:{pc:.44,mo:.73},l:{pc:x.cerre,mo:x.cerreM}},
 {q:'fuera',k:[8,.2,.1],c:'esm',w:{pc:1000,mo:800},r:{pc:.25,mo:.40},l:x.fuera},
 {q:'hoy',k:[9,-.4,0],c:'esm',w:{pc:1000,mo:800},r:{pc:.175,mo:.45},l:{pc:x.hoy,mo:x.hoyM}}],
 claro:9,cierre:[[.5,3.2,`<p>${x.antes}</p>`],[3.6,1e9,`<p>${x.ahora}</p>`],[5.2,1e9,`<button type="button" class="ci-bo" onclick="$('volver').click()">${x.volver}</button>`]]});
export const CINE={
es:{0:T({intro:['Sé lo que es','*levantar una persiana.*','Y sé lo que es *bajarla.*'],introM:['Sé lo que es','*levantar*','*una persiana.*','Y sé lo que es','*bajarla.*'],
 escuela:[['Aquí *empieza todo.*'],['Escuela de Hostelería de Castelldefels.','p'],['Dos grados a la vez.','p']],nota:['dormir,','ya dormiría'],
 grandes:['Un año *aprendiendo de los grandes.*'],grandesM:['Un año','*aprendiendo*','*de los grandes.*'],master:['Administración de','*negocios gastronómicos.*'],truck:['Mi primera empresa',['hacía burgers de pxxa madre','p']],
 covid:['Y todo *se paró.*',['Covid. Tocó cerrar la food truck.','p']],local:['Y volví a abrir',['Morro Fino, esta vez en un local. Y fue de lujo','p']],localM:['Y volví a abrir',['esta vez en un local. Y fue de lujo','p']],
 cerre:['Pero… *saber cocinar*','*no bastaba.*',['Cerré Morro Fino. Necesitaba seguir aprendiendo','p'],['y ver *la vida real,* no la que te enseñan en la escuela.','p']],cerreM:['Pero…','*saber cocinar*','*no bastaba.*',['Cerré Morro Fino. Necesitaba','p'],['seguir aprendiendo y ver *la vida real,*','p'],['no la que te enseñan en la escuela.','p']],
 fuera:['Y me fui *fuera.*',['Del 2022 al 2026','p']],hoy:['Hoy puedo decir que soy *experto*','*en negocios gastronómicos.*',['Y decido centrarme en tres vías: asesoría, app y catering.','p']],hoyM:['Hoy puedo decir','que soy *experto*','*en negocios*','*gastronómicos.*',['Y decido centrarme en tres vías:','p'],['asesoría, app y catering.','p']],
 antes:'Antes cocinaba <strong>platos<i>.</i></strong>',ahora:'Ahora cocino <strong>estrategias</strong><br>con sabor a <strong>éxito<i>.</i></strong>',volver:'Volver al inicio'})},
ca:{0:T({intro:['Sé què és','*aixecar una persiana.*','I sé què és *abaixar-la.*'],introM:['Sé què és','*aixecar*','*una persiana.*','I sé què és','*abaixar-la.*'],
 escuela:[['Aquí *comença tot.*'],['Escola d’Hostaleria de Castelldefels.','p'],['Dos graus alhora.','p']],nota:['dormir,','ja dormiria'],
 grandes:['Un any *aprenent dels grans.*'],grandesM:['Un any','*aprenent*','*dels grans.*'],master:['Administració de','*negocis gastronòmics.*'],truck:['La meva primera empresa',['feia burgers de pxxa mare','p']],
 covid:['I tot *es va aturar.*',['Covid. Va tocar tancar la food truck.','p']],local:['I vaig tornar a obrir',['Morro Fino, ara en un local. I va anar de luxe','p']],localM:['I vaig tornar a obrir',['ara en un local. I va anar de luxe','p']],
 cerre:['Però… *saber cuinar*','*no bastava.*',['Vaig tancar Morro Fino. Necessitava continuar aprenent','p'],['i veure *la vida real,* no la que t’ensenyen a l’escola.','p']],cerreM:['Però…','*saber cuinar*','*no bastava.*',['Vaig tancar Morro Fino. Necessitava','p'],['continuar aprenent i veure *la vida real,*','p'],['no la que t’ensenyen a l’escola.','p']],
 fuera:['I me’n vaig anar *a fora.*',['Del 2022 al 2026','p']],hoy:['Avui puc dir que soc *expert*','*en negocis gastronòmics.*',['I decideixo centrar-me en tres vies: assessoria, app i càtering.','p']],hoyM:['Avui puc dir','que soc *expert*','*en negocis*','*gastronòmics.*',['I decideixo centrar-me en tres vies:','p'],['assessoria, app i càtering.','p']],
 antes:'Abans cuinava <strong>plats<i>.</i></strong>',ahora:'Ara cuino <strong>estratègies</strong><br>amb gust d’<strong>èxit<i>.</i></strong>',volver:'Torna a l’inici'})},
en:{0:T({intro:['I know what it takes','*to raise the shutter.*','And *to bring it down.*'],introM:['I know','what it takes','*to raise*','*the shutter.*','And *to bring it down.*'],
 escuela:[['It all *starts here.*'],['Castelldefels Hospitality School.','p'],['Two diplomas at once.','p']],nota:['sleep','can wait'],
 grandes:['A year *learning from the greats.*'],grandesM:['A year','*learning*','*from the greats.*'],master:['Master’s in','*food business management.*'],truck:['My first business',['bloody good burgers','p']],
 covid:['And everything *stopped.*',['Covid. I had to close the food truck.','p']],local:['And I opened again',['Morro Fino, now in its own place. It flew','p']],localM:['And I opened again',['now in its own place. It flew','p']],
 cerre:['But… *cooking well*','*wasn’t enough.*',['I closed Morro Fino. I needed to keep learning','p'],['and see *real life,* not the one they teach you at school.','p']],cerreM:['But…','*cooking well*','*wasn’t enough.*',['I closed Morro Fino. I needed','p'],['to keep learning and see *real life,*','p'],['not the one they teach you at school.','p']],
 fuera:['And I went *abroad.*',['From 2022 to 2026','p']],hoy:['Today I can say I’m *an expert*','*in the food business.*',['And I choose three paths: consulting, app and catering.','p']],hoyM:['Today I can say','I’m *an expert*','*in the food*','*business.*',['And I choose three paths:','p'],['consulting, app and catering.','p']],
 antes:'I used to cook <strong>dishes<i>.</i></strong>',ahora:'Now I cook up <strong>strategies</strong><br>with a taste of <strong>success<i>.</i></strong>',volver:'Back to start'})}};
