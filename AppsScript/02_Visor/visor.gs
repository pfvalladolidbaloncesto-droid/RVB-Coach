/*
 * VISOR.gs — Actualización del informe de equipo.
 * NO contiene doGet: el enrutador está en code.gs.
 *
 * Informe equipo:
 * B9  = Equipo
 * B10 = Fecha real de Google Sheets
 */

function actualizarInformeEquipo_(p) {
  var equipo = String(p.nuevoValorB9 || "").trim();
  var fecha = String(p.nuevoValorB10 || "").trim();

  if (!equipo) {
    throw new Error("Falta el equipo.");
  }

  if (equipo.length > 120) {
    throw new Error("Nombre de equipo demasiado largo.");
  }

  validarFechaInforme_(fecha);

  var bloqueo = LockService.getScriptLock();
  bloqueo.waitLock(15000);

  try {
    var libro = SpreadsheetApp.openById(ssId);
    var hoja = libro.getSheetByName("Informe equipo");

    if (!hoja) {
      throw new Error("No existe la pestaña 'Informe equipo'.");
    }

    // Utilizar la zona horaria del Spreadsheet.
    var zonaHoraria = libro.getSpreadsheetTimeZone();

    // Convertir el texto en una fecha real a las 00:00.
    var fechaReal = Utilities.parseDate(
      fecha + " 00:00:00",
      zonaHoraria,
      "dd/MM/yyyy HH:mm:ss"
    );

    // Comprobar la conversión.
    if (
      Utilities.formatDate(
        fechaReal,
        zonaHoraria,
        "dd/MM/yyyy HH:mm:ss"
      ) !== fecha + " 00:00:00"
    ) {
      throw new Error("La fecha indicada no existe.");
    }

    // Actualizar las celdas del informe.
    hoja.getRange("B9").setValue(equipo);

    hoja.getRange("B10")
      .setValue(fechaReal)
      .setNumberFormat("dd/MM/yyyy");

    SpreadsheetApp.flush();

    // Confirmar los valores almacenados.
    var equipoGuardado = String(
      hoja.getRange("B9").getDisplayValue()
    ).trim();

    var fechaGuardada = hoja.getRange("B10").getValue();

    if (equipoGuardado !== equipo) {
      throw new Error(
        "No se ha podido confirmar la escritura de B9."
      );
    }

    if (
      !(fechaGuardada instanceof Date) ||
      isNaN(fechaGuardada.getTime()) ||
      fechaGuardada.getTime() !== fechaReal.getTime()
    ) {
      throw new Error(
        "No se ha podido confirmar la fecha de B10."
      );
    }

    var fechaConfirmada = Utilities.formatDate(
      fechaGuardada,
      zonaHoraria,
      "dd/MM/yyyy"
    );

    return {
      ok: true,
      status: "success",
      informe: "equipo",
      escrito: true,
      numB9: equipoGuardado,
      numB10: fechaConfirmada
    };

  } finally {
    bloqueo.releaseLock();
  }
}

/*
 * Valida fechas en formato DD/MM/AAAA.
 * También se utiliza desde PDF_Equipo.gs.
 */

function validarFechaInforme_(fecha) {
  var texto = String(fecha || "").trim();

  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(texto)) {
    throw new Error(
      "Fecha no válida: utiliza DD/MM/AAAA."
    );
  }

  var d = Utilities.parseDate(
    texto,
    "UTC",
    "dd/MM/yyyy"
  );

  if (
    Utilities.formatDate(
      d,
      "UTC",
      "dd/MM/yyyy"
    ) !== texto
  ) {
    throw new Error("La fecha indicada no existe.");
  }
}
