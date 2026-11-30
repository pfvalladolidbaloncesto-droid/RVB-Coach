/*
 * PDF_Equipo.gs
 * Exporta la hoja "Informe equipo" a un PDF real.
 *
 * B9  = Equipo
 * B10 = Fecha real de Google Sheets
 * B11 = Últimos X días (vacío, 7, 14, 21 o 28)
 */

function generarPdfEquipo_(p) {

  var equipo = String(p.nuevoValorB9 || "").trim();
  var fecha = String(p.nuevoValorB10 || "").trim();

  // NUEVO: recibir últimos X días.
  var ultimosDias = String(
    p.nuevoValorB11 == null ? "" : p.nuevoValorB11
  ).trim();

  if (!equipo || equipo.length > 120) {
    throw new Error("Equipo vacío o demasiado largo.");
  }

  validarFechaInforme_(fecha);

  // Validar las opciones permitidas.
  if (["", "7", "14", "21", "28"].indexOf(ultimosDias) === -1) {
    throw new Error("El número de días seleccionado no es válido.");
  }

  var bloqueo = LockService.getScriptLock();
  bloqueo.waitLock(20000);

  try {

    var libro = SpreadsheetApp.openById(ssId);
    var hoja = libro.getSheetByName("Informe equipo");

    if (!hoja) {
      throw new Error("No existe la hoja 'Informe equipo'.");
    }

    if (String(hoja.getSheetId()) !== "1855641404") {
      throw new Error(
        "El identificador gid de 'Informe equipo' ha cambiado."
      );
    }

    // ========================================
    // CONVERSIÓN A FECHA REAL
    // ========================================

    var zonaHoraria = libro.getSpreadsheetTimeZone();

    var fechaReal = Utilities.parseDate(
      fecha + " 00:00:00",
      zonaHoraria,
      "dd/MM/yyyy HH:mm:ss"
    );

    // Comprobar que la conversión es correcta.

    if (
      Utilities.formatDate(
        fechaReal,
        zonaHoraria,
        "dd/MM/yyyy HH:mm:ss"
      ) !== fecha + " 00:00:00"
    ) {
      throw new Error("Fecha no válida: " + fecha);
    }

    // ========================================
    // ACTUALIZAR LOS PARÁMETROS DEL INFORME
    // ========================================

    // B9: Equipo.

    hoja.getRange("B9").setValue(equipo);

    // B10: Fecha real.

    hoja.getRange("B10")
      .setValue(fechaReal)
      .setNumberFormat("dd/MM/yyyy");

    // B11: Últimos X días.

    var celdaDias = hoja.getRange("B11");

    if (ultimosDias === "") {

      // Si el selector está vacío, borrar B11.
      // Se conserva el formato y la validación de datos.

      celdaDias.clearContent();

    } else {

      // Guardar como número, no como texto.

      celdaDias.setValue(Number(ultimosDias));

    }

    SpreadsheetApp.flush();

    // ========================================
    // COMPROBAR EL EQUIPO GUARDADO
    // ========================================

    var equipoGuardado = String(
      hoja.getRange("B9").getValue()
    ).trim();

    if (equipoGuardado !== equipo) {
      throw new Error(
        "No se confirmó la actualización de Informe equipo!B9."
      );
    }

    // ========================================
    // COMPROBAR LA FECHA GUARDADA
    // ========================================

    var fechaGuardada = hoja.getRange("B10").getValue();

    if (
      !(fechaGuardada instanceof Date) ||
      isNaN(fechaGuardada.getTime())
    ) {
      throw new Error(
        "Informe equipo!B10 no contiene una fecha real."
      );
    }

    if (fechaGuardada.getTime() !== fechaReal.getTime()) {
      throw new Error(
        "La fecha guardada no coincide con la solicitada."
      );
    }

    // Convertir a texto únicamente para responder a la app.

    var fechaConfirmada = Utilities.formatDate(
      fechaGuardada,
      zonaHoraria,
      "dd/MM/yyyy"
    );

    if (fechaConfirmada !== fecha) {
      throw new Error(
        "La fecha guardada no coincide con la solicitada."
      );
    }

    // ========================================
    // COMPROBAR LOS DÍAS GUARDADOS EN B11
    // ========================================

    var diasGuardados = celdaDias.getValue();

    if (ultimosDias === "") {

      if (diasGuardados !== "") {
        throw new Error(
          "No se ha podido vaciar Informe equipo!B11."
        );
      }

    } else {

      if (diasGuardados !== Number(ultimosDias)) {
        throw new Error(
          "No se ha podido confirmar Informe equipo!B11."
        );
      }

    }

    // ========================================
    // ACTUALIZAR FÓRMULAS Y GRÁFICOS
    // ========================================

    Utilities.sleep(1200);
    SpreadsheetApp.flush();

    // ========================================
    // EXPORTACIÓN PDF
    // Informe equipo!A1:Q208
    // ========================================

    var parametros = [
      "format=pdf",
      "gid=" + hoja.getSheetId(),
      "single=true",
      "r1=0", "c1=0", "r2=208", "c2=17",
      "size=7", "portrait=true", "fitw=true",
      "gridlines=false",
      "sheetnames=false",
      "printtitle=false",
      "fzr=false",
      "pagenum=UNDEFINED",
      "top_margin=0.75",
      "bottom_margin=0.75",
      "left_margin=0.7",
      "right_margin=0.7"
    ];

    var exportURL =
      "https://docs.google.com/spreadsheets/d/" +
      encodeURIComponent(ssId) +
      "/export?" +
      parametros.join("&");

    var respuesta = UrlFetchApp.fetch(exportURL, {

      method: "get",

      headers: {
        Authorization: "Bearer " + ScriptApp.getOAuthToken()
      },

      muteHttpExceptions: true,
      followRedirects: true
    });

    var codigo = respuesta.getResponseCode();
    var bytes = respuesta.getContent();

    var mime = String(
      respuesta.getHeaders()["Content-Type"] ||
      respuesta.getHeaders()["content-type"] ||
      ""
    );

    // ========================================
    // COMPROBAR QUE ES UN PDF VÁLIDO
    // ========================================

    var cabeceraPDF =
      bytes.length >= 4 &&
      bytes[0] === 37 &&
      bytes[1] === 80 &&
      bytes[2] === 68 &&
      bytes[3] === 70;

    if (codigo !== 200 || !cabeceraPDF) {
      throw new Error(
        "Google no devolvió un PDF válido (HTTP " +
        codigo + ", tipo " + mime + ")."
      );
    }

    if (bytes.length > 5 * 1024 * 1024) {
      throw new Error("El informe supera 5 MB.");
    }

    // ========================================
    // NOMBRE DEL ARCHIVO
    // ========================================

    var sufijoDias = ultimosDias
      ? "_" + ultimosDias + "dias"
      : "";

    var nombreArchivo =
      "Informe_equipo_" +
      equipo.replace(/[^a-zA-Z0-9_-]/g, "_") +
      "_" +
      fechaConfirmada.replace(/\//g, "-") +
      sufijoDias +
      ".pdf";

    // ========================================
    // RESPUESTA A LA APLICACIÓN
    // ========================================

    return {
      ok: true,
      informe: "equipo",
      formato: "application/pdf",

      archivo: nombreArchivo,

      bytes: bytes.length,

      pdfBase64: Utilities.base64Encode(bytes),

      numB9: equipoGuardado,
      numB10: fechaConfirmada,
      numB11: diasGuardados
    };

  } finally {

    bloqueo.releaseLock();

  }
}

// ========================================
// AUTORIZACIÓN DE EXPORTACIÓN PDF
// ========================================

function autorizarExportacionPdf() {

  const respuesta = UrlFetchApp.fetch(
    "https://www.google.com",
    { muteHttpExceptions: true }
  );

  Logger.log(respuesta.getResponseCode());

}
