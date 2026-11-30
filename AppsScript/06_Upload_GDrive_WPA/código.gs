function doPost(e) {
  try {
    var params = e.parameter;
    var data = params.data;
    var filename = params.filename;
    var mimetype = params.mimetype;
    var folderId = params.folderId;

    if (!data) {
      return ContentService.createTextOutput("Error: No hay datos de imagen");
    }

    var decodedBytes = Utilities.base64Decode(data);
    var blob = Utilities.newBlob(decodedBytes, mimetype, filename);
    var folder = DriveApp.getFolderById(folderId);
    var file = folder.createFile(blob);

    return ContentService.createTextOutput("Éxito ID: " + file.getId());
  } catch (error) {
    return ContentService.createTextOutput("Error: " + error.toString());
  }
}
