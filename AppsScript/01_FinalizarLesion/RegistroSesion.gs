/* Añadir al proyecto de login. Integrar las ramas de INTEGRACION_SESION.txt. */
function registroSesionContexto_(p) {
  const equipos = ['Primer Equipo','Filial','Desarrollo','Junior A','Junior B','Cadete A','Cadete B','Infantil A','Infantil B'];
  const equipo = equipos.find(x => normalizar_(x) === normalizar_(p.equipo));
  const tipo = ['Pista','Físico'].find(x => normalizar_(x) === normalizar_(p.entrenamiento));
  if (!equipo || !tipo) throw new Error('Equipo o entrenamiento no válido.');
  const ss = SpreadsheetApp.openById(SS_ID_ALTAS);
  const tz = ss.getSpreadsheetTimeZone();
  const fecha = fechaAlta_(p.fecha, tz);
  const hoja = ss.getSheetByName('Sesion');
  if (!hoja) throw new Error('No existe la hoja Sesion.');
  return {hoja, tz, fecha, iso: String(p.fecha), equipo, tipo};
}
function registroSesionCoincidencias_(c) {
  const n = c.hoja.getLastRow()-1;
  if (n <= 0) return [];
  return c.hoja.getRange(2,1,n,5).getValues().flatMap((r,i) => {
    if (sesionFechaISO_(r[1],c.tz) !== c.iso || normalizar_(r[2]) !== normalizar_(c.equipo) || normalizar_(r[3]) !== normalizar_(c.tipo)) return [];
    return [{fila:i+2, minutos:String(r[4]), firma:firmaRegistro_(r.map(v=>v instanceof Date ? v.toISOString() : String(v)), String(i+2))}];
  });
}
function comprobarRegistroSesion_(p) {
  return registroSesionCoincidencias_(registroSesionContexto_(p));
}
function guardarRegistroSesion_(p) {
  const minutos = Number(p.minutos);
  if (!Number.isSafeInteger(minutos) || minutos <= 0 || minutos > 1440) throw new Error('Minutos no válidos.');
  const lock = LockService.getScriptLock();
  lock.waitLock(12000);
  try {
    const c = registroSesionContexto_(p);
    const actuales = registroSesionCoincidencias_(c);
    const firmas = JSON.parse(String(p.firmas || '[]'));
    if (JSON.stringify(actuales.map(r=>r.firma)) !== JSON.stringify(firmas)) throw new Error('Las sesiones han cambiado. Comprueba de nuevo antes de guardar.');
    if (p.modo === 'sobrescribir') {
      const r = actuales.find(x=>x.firma === p.firma);
      if (!r) throw new Error('La sesión seleccionada ya no existe.');
      c.hoja.getRange(r.fila,5).setValue(minutos);
    } else if (p.modo === 'anadir') {
      c.hoja.appendRow([new Date(),c.fecha,c.equipo,c.tipo,minutos]);
    } else throw new Error('Modo de guardado no válido.');
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
}
function estadoRegistroSesion_(p) {
  validarSolicitud_(p.envioId);
  const raw = CacheService.getScriptCache().get('registroSesion_'+p.token+'_'+p.envioId);
  return raw ? JSON.parse(raw) : {estado:'pendiente'};
}
function procesarRegistroSesionPost_(p) {
  validarSolicitud_(p.envioId);
  exigirSesion_(p.token);
  const cache = CacheService.getScriptCache();
  const key = 'registroSesion_'+p.token+'_'+p.envioId;
  if (cache.get(key)) return;
  let resultado;
  try { guardarRegistroSesion_(p); resultado = {estado:'ok'}; }
  catch(e) { resultado = {estado:'error',error:String(e.message||e)}; }
  cache.put(key,JSON.stringify(resultado),ESTADO_SEGUNDOS);
}
