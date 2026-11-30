/* RVB Jugadores: autenticación por sesión del servidor.
 * Adjuntar al mismo proyecto de Apps Script de Coach RVB.
 * Este archivo NO contiene doGet ni doPost.
 * Las sesiones RVBJ_ son incompatibles con los endpoints de entrenador RVB_.
 */
const TTL_SESION_JUGADOR = 7200;
const TTL_RESPUESTA_JUGADOR = 300;

function exigirSesionJugador_(token) {
  const t = String(token || "");
  if (!/^RVBJ_[0-9a-f]{64}$/.test(t)) {
    throw new Error("Sesión de jugador no válida.");
  }
  const json = CacheService.getScriptCache().get("sesionJugador_" + t);
  if (!json) throw new Error("Sesión caducada. Vuelve a iniciar sesión.");
  const s = JSON.parse(json);
  if (!s || !s.usuario || Number(s.exp) <= Date.now()) {
    throw new Error("Sesión caducada. Vuelve a iniciar sesión.");
  }
  return s;
}

function autenticarJugadorRVB_(usuario, password) {
  const id = String(usuario || "").trim().toUpperCase();
  const clave = String(password == null ? "" : password);
  if (!id || !clave || clave.length > 200) throw new Error("Credenciales inválidas.");

  const hoja = SpreadsheetApp.openById(SS_ID_ALTAS).getSheetByName("Hoja 1");
  if (!hoja) throw new Error("No existe Hoja 1.");
  const filas = hoja.getLastRow() - 1;
  if (filas < 1) throw new Error("No hay usuarios.");
  const cuentas = hoja.getRange(2, 1, filas, 4).getDisplayValues();
  const fila = cuentas.find(r => String(r[0] || "").trim().toUpperCase() === id);
  if (!fila || String(fila[1] || "").trim() !== clave) {
    throw new Error("Usuario o contraseña incorrectos.");
  }
  return {
    usuario: id,
    equipo: String(fila[3] || fila[2] || "").trim()
  };
}

function iniciarSesionJugadorRVB_(p) {
  const solicitudId = String(p.solicitudId || "");
  validarSolicitud_(solicitudId);
  let resultado;
  try {
    const perfil = autenticarJugadorRVB_(p.usuario, p.password);
    const token = "RVBJ_" + Utilities.getUuid().replace(/-/g, "").toLowerCase() +
      Utilities.getUuid().replace(/-/g, "").toLowerCase();
    const exp = Date.now() + TTL_SESION_JUGADOR * 1000;
    CacheService.getScriptCache().put("sesionJugador_" + token,
      JSON.stringify({ usuario: perfil.usuario, equipo: perfil.equipo, exp }),
      TTL_SESION_JUGADOR);
    resultado = { estado: "ok", token, usuario: perfil.usuario, equipo: perfil.equipo, exp };
  } catch (error) {
    resultado = { estado: "error", error: "Credenciales incorrectas o acceso no disponible." };
  }
  CacheService.getScriptCache().put("loginJugador_" + solicitudId,
    JSON.stringify(resultado), TTL_RESPUESTA_JUGADOR);
}

function cambiarContrasenaJugadorRVB_(p) {
  const sesion = exigirSesionJugador_(p.token);
  const actual = String(p.passwordActual == null ? "" : p.passwordActual);
  const nueva = String(p.passwordNueva == null ? "" : p.passwordNueva);
  if (!actual || actual.length > 200) throw new Error("Introduce tu contraseña actual.");
  if (nueva.length < 8 || nueva.length > 128 || nueva.trim() !== nueva ||
      /[\r\n]/.test(nueva) || nueva.startsWith("=")) {
    throw new Error("La contraseña nueva debe tener entre 8 y 128 caracteres y no empezar ni terminar en espacios.");
  }
  if (nueva === actual) throw new Error("La contraseña nueva debe ser diferente de la actual.");

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const hoja = SpreadsheetApp.openById(SS_ID_ALTAS).getSheetByName("Hoja 1");
    if (!hoja) throw new Error("No existe Hoja 1.");
    const cab = hoja.getRange(1, 1, 1, 2).getDisplayValues()[0];
    if (String(cab[0]).trim().toUpperCase() !== "USUARIO" ||
        String(cab[1]).trim().toUpperCase() !== "CONTRASEÑA") {
      throw new Error("Cabeceras de Usuario / Contraseña incorrectas.");
    }
    const n = hoja.getLastRow() - 1;
    if (n < 1) throw new Error("No hay usuarios.");
    const datos = hoja.getRange(2, 1, n, 2).getDisplayValues();
    const i = datos.findIndex(r => String(r[0] || "").trim().toUpperCase() === sesion.usuario);
    if (i < 0 || String(datos[i][1] || "").trim() !== actual) {
      throw new Error("Contraseña actual incorrecta.");
    }
    const celda = hoja.getRange(i + 2, 2);
    celda.setNumberFormat("@"); // Mantener compatibilidad con el login existente.
    celda.setValue(nueva);
    SpreadsheetApp.flush();
    if (String(celda.getDisplayValue()) !== nueva) {
      throw new Error("No se ha podido confirmar la actualización.");
    }
    // La sesión actual sigue activa, pero los futuros logins necesitan la clave nueva.
  } finally { lock.releaseLock(); }
}

function tramitarCambioJugadorRVB_(p) {
  const solicitudId = String(p.solicitudId || "");
  validarSolicitud_(solicitudId);
  let resultado;
  try {
    cambiarContrasenaJugadorRVB_(p);
    resultado = { estado: "ok" };
  } catch (error) {
    resultado = { estado: "error", error: String(error.message || error) };
  }
  CacheService.getScriptCache().put("cambioJugador_" + solicitudId,
    JSON.stringify(resultado), TTL_RESPUESTA_JUGADOR);
}
