function doPost(e) {
  try {

    Logger.log("=================================");
    Logger.log("DOPOST RECIBIDO");
    Logger.log("=================================");

    if (!e || !e.parameter) {
      throw new Error("No se recibieron parámetros.");
    }

    var dataBase64 = e.parameter.data;
    var mimetype = e.parameter.mimetype;
    var filename = e.parameter.filename;
    var folderId = e.parameter.folderId;

    if (!dataBase64) {
      throw new Error("No se recibió el archivo.");
    }

    if (!folderId) {
      throw new Error("No se recibió folderId.");
    }

    if (!filename) {
      throw new Error("No se recibió filename.");
    }

    Logger.log("Nombre: " + filename);
    Logger.log("Tipo MIME: " + mimetype);
    Logger.log("Carpeta: " + folderId);
    Logger.log("Longitud Base64: " + dataBase64.length);

    // Convertir Base64 a bytes.
    var data = Utilities.base64Decode(dataBase64);

    if (data.length === 0) {
      throw new Error("El archivo está vacío.");
    }

    // Límite de 10 MB, igual que en sesion.js.
    if (data.length > 10 * 1024 * 1024) {
      throw new Error("El archivo supera los 10 MB.");
    }

    Logger.log("Bytes: " + data.length);

    // Crear archivo conservando su formato original.
    var blob = Utilities.newBlob(
      data,
      mimetype || "application/octet-stream",
      filename
    );

    // Localizar la carpeta del equipo.
    var folder = DriveApp.getFolderById(folderId);

    Logger.log("Carpeta encontrada: " + folder.getName());

    // Guardar el archivo.
    var file = folder.createFile(blob);

    Logger.log("ARCHIVO CREADO CORRECTAMENTE");
    Logger.log("Nombre: " + file.getName());
    Logger.log("ID: " + file.getId());

    return ContentService
      .createTextOutput(
        JSON.stringify({
          success: true,
          fileId: file.getId(),
          filename: file.getName(),
          mimetype: file.getMimeType(),
          url: file.getUrl(),
          size: file.getSize()
        })
      )
      .setMimeType(ContentService.MimeType.JSON);

  } catch (error) {

    Logger.log("ERROR: " + error.message);
    Logger.log(error.stack);

    return ContentService
      .createTextOutput(
        JSON.stringify({
          success: false,
          error: error.message
        })
      )
      .setMimeType(ContentService.MimeType.JSON);
  }
}
