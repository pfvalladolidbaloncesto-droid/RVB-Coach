/*
 * visorjuagdor.gs — Actualización del informe individual.
 * NO contiene doGet: el enrutador está en code.gs.
 *
 * Informe jugadores:
 * G13 = Equipo
 * G14 = ID jugador
 * G15 = Fecha real de Google Sheets
 */

function actualizarInformeJugador_(p) {
  var equipo = String(p.textbox1 || "").trim();
  var jugador = String(p.textbox2 || "").trim();
  var fecha = String(p.textbox3 || "").trim();

  // VALIDACIÓN DE LOS PARÁMETROS

  if (!equipo || !jugador) {
    throw new Error("Falta equipo o jugador.");
  }

  if (equipo.length > 120 || jugador.length > 120) {
    throw new Error("Equipo o usuario demasiado largo.");
  }

  if (!fecha) {
    throw new Error("Falta la fecha del informe.");
  }

  var bloqueo = LockService.getScriptLock();
  bloqueo.waitLock(15000);

  try {
    var libro = SpreadsheetApp.openById(ssId);
    var hoja = libro.getSheetByName("Informe jugadores");

    if (!hoja) {
      throw new Error(
        "No existe la pestaña 'Informe jugadores'."
      );
    }

    // CONVERTIR LA FECHA A UN VALOR DATE REAL
    // Se reutiliza la función de PDF_Jugador.gs.
    // Utiliza la zona horaria del Spreadsheet
    // y establece la hora a las 00:00:00.

    var zonaHoraria = libro.getSpreadsheetTimeZone();

    var fechaReal = convertirFechaInformeJugador_(
      fecha,
      zonaHoraria
    );

    // ACTUALIZAR LOS PARÁMETROS DEL INFORME

    hoja.getRange("G13").setValue(equipo);
    hoja.getRange("G14").setValue(jugador);

    hoja.getRange("G15")
      .setValue(fechaReal)
      .setNumberFormat("dd/MM/yyyy");

    SpreadsheetApp.flush();

    // COMPROBAR LOS VALORES GUARDADOS

    var equipoGuardado = String(
      hoja.getRange("G13").getDisplayValue()
    ).trim();

    var jugadorGuardado = String(
      hoja.getRange("G14").getDisplayValue()
    ).trim();

    var fechaGuardada = hoja.getRange("G15").getValue();

    if (equipoGuardado !== equipo) {
      throw new Error(
        "No se ha podido confirmar la escritura en G13."
      );
    }

    if (jugadorGuardado !== jugador) {
      throw new Error(
        "No se ha podido confirmar la escritura en G14."
      );
    }

    if (
      !(fechaGuardada instanceof Date) ||
      isNaN(fechaGuardada.getTime())
    ) {
      throw new Error(
        "G15 no contiene una fecha real."
      );
    }

    if (fechaGuardada.getTime() !== fechaReal.getTime()) {
      throw new Error(
        "La fecha almacenada no coincide con la solicitada."
      );
    }

    // Permitir que se actualicen las fórmulas y gráficos
    // antes de que la aplicación solicite el PDF.

    Utilities.sleep(1200);
    SpreadsheetApp.flush();

    // RESPUESTA COMPATIBLE CON LA APLICACIÓN

    return {
      ok: true,
      status: "success",
      informe: "jugador",
      escrito: true,
      numG13: equipoGuardado,
      numG14: jugadorGuardado,
      numG15: fecha
    };

  } finally {
    bloqueo.releaseLock();
  }
}
