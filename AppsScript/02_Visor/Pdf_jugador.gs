/*
 * PDF_Jugador.gs — Informe individual de Coach RVB.
 * Se invoca desde code.gs mediante ?accion=pdfJugador.
 * NO añadir otra función doGet(e) en este archivo.
 *
 * G13: Equipo
 * G14: ID del jugador
 * G15: Fecha
 *
 * Exporta exclusivamente Informe jugadores!E1:S110
 * gid=1857963185
 */

function generarPdfJugador_(p) {
  var equipo = String(p.textbox1 || "").trim();
  var jugador = String(p.textbox2 || "").trim();
  var fecha = String(p.textbox3 || "").trim();

  if (!equipo || !jugador || !fecha) {
    throw new Error("Faltan equipo, jugador o fecha.");
  }

  if (
    equipo.length > 120 ||
    jugador.length > 120 ||
    fecha.length > 50
  ) {
    throw new Error("Algún campo contiene demasiados caracteres.");
  }

  var bloqueo = LockService.getScriptLock();
  bloqueo.waitLock(20000);

  try {
    var libro = SpreadsheetApp.openById(ssId);
    var hoja = libro.getSheetByName("Informe jugadores");

    if (!hoja) {
      throw new Error("No existe la hoja 'Informe jugadores'.");
    }

    if (String(hoja.getSheetId()) !== "1857963185") {
      throw new Error(
        "El gid de 'Informe jugadores' ha cambiado. Revisa la configuración."
      );
    }

    // CONVERSIÓN A FECHA REAL
    // Se utiliza la zona horaria del Spreadsheet.
    // La fecha se almacena a las 00:00, sin fracción horaria.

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
      throw new Error("No se confirmó la actualización de G13.");
    }

    if (jugadorGuardado !== jugador) {
      throw new Error("No se confirmó la actualización de G14.");
    }

    if (
      !(fechaGuardada instanceof Date) ||
      isNaN(fechaGuardada.getTime())
    ) {
      throw new Error("G15 no contiene una fecha real.");
    }

    if (fechaGuardada.getTime() !== fechaReal.getTime()) {
      throw new Error(
        "La fecha almacenada en G15 no coincide con la solicitada."
      );
    }

    var fechaConfirmada = Utilities.formatDate(
      fechaGuardada,
      zonaHoraria,
      "dd/MM/yyyy"
    );

    // Tiempo para que las fórmulas y los gráficos
    // reflejen el cambio de los parámetros.

    Utilities.sleep(1200);
    SpreadsheetApp.flush();

    // EXPORTACIÓN DEL PDF
    // E1:S110 => r1=0,c1=4,r2=110,c2=19

    var parametros = [
      "format=pdf",
      "gid=" + hoja.getSheetId(),
      "single=true",
      "r1=0", "c1=4", "r2=110", "c2=19",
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

    var url =
      "https://docs.google.com/spreadsheets/d/" +
      encodeURIComponent(ssId) +
      "/export?" +
      parametros.join("&");

    var respuesta = UrlFetchApp.fetch(url, {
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

    // COMPROBAR QUE GOOGLE DEVUELVE UN PDF REAL

    var esPdf =
      bytes.length >= 4 &&
      bytes[0] === 37 &&
      bytes[1] === 80 &&
      bytes[2] === 68 &&
      bytes[3] === 70;

    if (codigo !== 200 || !esPdf) {
      throw new Error(
        "No se ha recibido un PDF válido (HTTP " +
        codigo +
        ", tipo " +
        mime +
        "). Comprueba los permisos del Apps Script."
      );
    }

    if (bytes.length > 5 * 1024 * 1024) {
      throw new Error(
        "El PDF supera 5 MB. Hay que usar otra forma de transferencia."
      );
    }

    // RESPUESTA A LA APLICACIÓN

    return {
      ok: true,
      status: "success",
      informe: "jugador",
      formato: "application/pdf",

      archivo:
        "Informe_jugador_" +
        jugador.replace(/[^a-zA-Z0-9_-]/g, "_") +
        "_" +
        fechaConfirmada.replace(/\//g, "-") +
        ".pdf",

      bytes: bytes.length,
      pdfBase64: Utilities.base64Encode(bytes),

      numG13: equipoGuardado,
      numG14: jugadorGuardado,

      // Se conserva el formato original enviado por la app
      // para mantener la compatibilidad con su comprobación.
      numG15: fecha
    };

  } finally {
    bloqueo.releaseLock();
  }
}

/*
 * AUTORIZACIÓN DE PERMISOS
 *
 * Ejecutar manualmente desde Apps Script si es necesario.
 * No modifica ninguna celda del Spreadsheet.
 */

function autorizarPermisosPdfJugador() {
  var libro = SpreadsheetApp.openById(ssId);
  var hoja = libro.getSheetByName("Informe jugadores");

  if (!hoja) {
    throw new Error("No existe la hoja 'Informe jugadores'.");
  }

  var url =
    "https://docs.google.com/spreadsheets/d/" +
    encodeURIComponent(ssId) +
    "/export?format=pdf&gid=" +
    hoja.getSheetId() +
    "&single=true&r1=0&c1=4&r2=110&c2=19";

  var respuesta = UrlFetchApp.fetch(url, {
    method: "get",
    headers: {
      Authorization: "Bearer " + ScriptApp.getOAuthToken()
    },
    muteHttpExceptions: true,
    followRedirects: true
  });

  var codigo = respuesta.getResponseCode();
  var bytes = respuesta.getContent();

  var esPdf =
    bytes.length >= 4 &&
    bytes[0] === 37 &&
    bytes[1] === 80 &&
    bytes[2] === 68 &&
    bytes[3] === 70;

  if (codigo !== 200 || !esPdf) {
    throw new Error(
      "No se pudo exportar el PDF (HTTP " +
      codigo +
      "). Revisa la autorización y los permisos del proyecto."
    );
  }

  Logger.log(
    "Permisos correctos. PDF_Jugador autorizado (" +
    bytes.length +
    " bytes)."
  );
}

/*
 * CONVERSIÓN DE FECHAS
 *
 * Acepta:
 * DD/MM/AAAA
 * AAAA-MM-DD
 *
 * Devuelve una fecha real a las 00:00
 * utilizando la zona horaria del Spreadsheet.
 */

function convertirFechaInformeJugador_(valor, zonaHoraria) {
  var texto = String(valor || "").trim();
  var fechaNormalizada;
  var m;

  // Formato DD/MM/AAAA

  if ((m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto))) {
    fechaNormalizada =
      m[1] + "/" + m[2] + "/" + m[3];

  // Formato AAAA-MM-DD

  } else if ((m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto))) {
    fechaNormalizada =
      m[3] + "/" + m[2] + "/" + m[1];

  } else {
    throw new Error(
      "El servidor recibió una fecha con formato inesperado: " +
      texto
    );
  }

  // Si otra función llama al conversor sin indicar
  // la zona horaria, se obtiene del Spreadsheet.

  if (!zonaHoraria) {
    zonaHoraria = SpreadsheetApp
      .openById(ssId)
      .getSpreadsheetTimeZone();
  }

  var fechaReal = Utilities.parseDate(
    fechaNormalizada + " 00:00:00",
    zonaHoraria,
    "dd/MM/yyyy HH:mm:ss"
  );

  // Rechazar fechas inexistentes, como 31/02/2026.

  var comprobacion = Utilities.formatDate(
    fechaReal,
    zonaHoraria,
    "dd/MM/yyyy HH:mm:ss"
  );

  if (comprobacion !== fechaNormalizada + " 00:00:00") {
    throw new Error("La fecha no existe: " + texto);
  }

  return fechaReal;
}
