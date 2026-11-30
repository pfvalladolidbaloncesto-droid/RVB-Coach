/* RPE individual del jugador autenticado. Requiere RegistroRPE.gs. */
function parametrosRegistroRPEJugador_(p) {
  const sesion = exigirSesionJugador_(p.token);
  const datos = JSON.parse(String(p.datos || '[]'));
  if (!Array.isArray(datos) || datos.length !== 1 || !datos[0] || datos[0].partido !== false)
    throw new Error('Solo se permite un RPE individual.');
  const x = datos[0];
  if (normalizar_(x.id) !== normalizar_(sesion.usuario))
    throw new Error('No puedes registrar RPE de otro jugador.');
  // La identidad procede siempre de la sesión del servidor; no del navegador.
  return {...p, datos: JSON.stringify([{id:sesion.usuario, partido:false,
    fecha:x.fecha, equipo:x.equipo, entrenamiento:x.entrenamiento,
    rpe:x.rpe, status:x.status, comentarios:x.comentarios}])};
}
function comprobarRegistroRPEJugador_(p) {
  return comprobarRegistroRPE_(parametrosRegistroRPEJugador_(p));
}
function procesarRegistroRPEJugadorPost_(p) {
  validarSolicitud_(p.envioId);
  exigirSesionJugador_(p.token);
  const cache=CacheService.getScriptCache(), key='registroRPE_'+p.token+'_'+p.envioId;
  if(cache.get(key)) return;
  let resultado;
  try { guardarRegistroRPE_(parametrosRegistroRPEJugador_(p)); resultado={estado:'ok'}; }
  catch(e) { resultado={estado:'error',error:String(e.message||e)}; }
  cache.put(key,JSON.stringify(resultado),ESTADO_SEGUNDOS);
}
