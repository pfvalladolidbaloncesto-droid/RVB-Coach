/* Backend del proyecto login/lesiones. Requiere SesionesConsulta.gs. */
function contextoVolumen_(p) {
  const usuario = String(p.usuario || '').trim();
  const fecha = String(p.fecha || '').trim();
  if (!usuario || usuario.length > 100 || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) throw new Error('Jugador o fecha inválidos.');
  const ss = SpreadsheetApp.openById(SS_ID_ALTAS), tz = ss.getSpreadsheetTimeZone();
  if (Utilities.formatDate(Utilities.parseDate(fecha,tz,'yyyy-MM-dd'),tz,'yyyy-MM-dd') !== fecha) throw new Error('Fecha inválida.');
  const hoja = ss.getSheetByName('RPE'), sesiones = ss.getSheetByName('Sesion');
  if (!hoja || !sesiones) throw new Error('Falta RPE o Sesion.');
  const last = hoja.getLastRow();
  const rows = last > 1 ? hoja.getRange(2,1,last-1,13).getValues() : [];
  // Última entrada real de Table4 (D:H), incluso si hay fórmulas más abajo.
  let ultima = 1;
  rows.forEach((r,i)=>{if(r.slice(3,8).some(v=>v!=='')) ultima=i+2;});
  const registros=[];
  rows.forEach((r,i)=>{
    const f=sesionFechaISO_(r[4],tz), t=sesionClaveNormal_(r[7]), estado=sesionClaveNormal_(r[9]);
    if (!f || f>fecha || sesionClaveNormal_(r[5])!==sesionClaveNormal_(usuario) || !['LIMITADO','LESIONADO'].includes(estado) || !['PISTA','FISICO'].includes(t)) return;
    const fila=i+2, col=t==='PISTA'?12:13;
    registros.push({fila,col,fecha:f,equipo:String(r[6]),entrenamiento:String(r[7]),estatus:String(r[9]),usuario:String(r[5]),timestamp:r[3] instanceof Date?r[3].getTime():String(r[3]),valor:r[col-1]});
  });
  registros.sort((a,b)=>b.fecha.localeCompare(a.fecha)||Number(b.timestamp)-Number(a.timestamp)||b.fila-a.fila);
  return {ss,hoja,sesiones,tz,ultima,registros:registros.slice(0,4)};
}
function firmaVolumen_(r, formula) {
  return JSON.stringify([r.fila,r.col,r.fecha,r.equipo,r.entrenamiento,r.estatus,r.usuario,r.timestamp,r.valor,formula]);
}
function consultarVolumenLesionados_(p) {
  const c=contextoVolumen_(p), n=c.sesiones.getLastRow();
  const sesiones=n>1?c.sesiones.getRange(2,1,n-1,5).getValues():[];
  return c.registros.map(r=>{
    const celda=c.hoja.getRange(r.fila,r.col), formula=celda.getFormula();
    const coincidencias=sesiones.filter(s=>sesionClave_(s[2],s[3],sesionFechaISO_(s[1],c.tz))===sesionClave_(r.equipo,r.entrenamiento,r.fecha));
    const valores=[...new Set(coincidencias.map(s=>s[4]).filter(v=>typeof v==='number' && Number.isFinite(v) && v>=0))];
    return {...r, generico:valores.length===1?valores[0]:null, manual:!formula && typeof r.valor==='number', restaurable:!formula && !!PropertiesService.getScriptProperties().getProperty('volumenFormula_'+c.hoja.getSheetId()+'_'+r.timestamp+'_'+r.usuario+'_'+r.col+'_'+r.fecha+'_'+r.equipo), editable:r.fila<c.ultima && r.fila<c.hoja.getLastRow(), firma:firmaVolumen_(r,formula)};
  });
}
function guardarVolumenLesionados_(p) {
  const cambios=JSON.parse(String(p.cambios || '[]'));
  if(!Array.isArray(cambios)||!cambios.length||cambios.length>4) throw new Error('Cambios inválidos.');
  const lock=LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const c=contextoVolumen_(p), vistos=new Set(), planes=[];
    // Validar el lote entero antes de escribir.
    for(const cambio of cambios){
      const r=c.registros.find(x=>x.fila===cambio.fila);
      if(!r || vistos.has(r.fila) || r.fila>=c.ultima || r.fila>=c.hoja.getLastRow()) throw new Error('Registro no disponible o última fila protegida. Busca de nuevo.');
      vistos.add(r.fila);
      const celda=c.hoja.getRange(r.fila,r.col), formula=celda.getFormula();
      if(firmaVolumen_(r,formula)!==cambio.firma) throw new Error('El registro cambió. Busca de nuevo.');
      const key='volumenFormula_'+c.hoja.getSheetId()+'_'+r.timestamp+'_'+r.usuario+'_'+r.col+'_'+r.fecha+'_'+r.equipo;
      const props=PropertiesService.getScriptProperties();
      let original=props.getProperty(key);
      if(cambio.restaurar===true){
        if(formula) continue;
        if(!original) throw new Error('No se encuentra una fórmula original segura para restaurar.');
        // Las propiedades antiguas contienen R1C1; las nuevas guardan A1 y fila.
        let copia=null;
        if(original.startsWith('{')) copia=JSON.parse(original);
        if(copia){
          if(typeof copia.a1!=='string'||!copia.a1.startsWith('='))throw new Error('Copia de fórmula inválida.');
          if(copia.fila!==r.fila){
            if(typeof copia.r1c1!=='string'||!copia.r1c1.startsWith('='))throw new Error('La fila se desplazó y no hay copia relativa.');
            planes.push({celda,formulaRelativa:copia.r1c1,key,props});
          }else planes.push({celda,formula:repararReferenciaSesionRVB_(copia.a1),key,props});
        }else{
          if(!original.startsWith('='))throw new Error('Copia de fórmula antigua inválida.');
          planes.push({celda,formulaRelativa:original,key,props});
        }
      } else {
        if(typeof cambio.minutos!=='number'||!Number.isFinite(cambio.minutos)||cambio.minutos<0||cambio.minutos>1440) throw new Error('Duración inválida.');
        planes.push({celda,minutos:cambio.minutos,key,props,original:formula?JSON.stringify({a1:formula,fila:r.fila,r1c1:celda.getFormulaR1C1()}):null});
      }
    }
    for(const plan of planes){
      if(plan.formula) plan.celda.setFormula(plan.formula);
      else if(plan.formulaRelativa){
        // Compatibilidad con copias antiguas y filas desplazadas.
        plan.celda.setFormulaR1C1(plan.formulaRelativa);
        const f=plan.celda.getFormula(), nueva=repararReferenciaSesionRVB_(f);
        if(nueva!==f)plan.celda.setFormula(nueva);
      }
      else {if(plan.original && !plan.props.getProperty(plan.key)) plan.props.setProperty(plan.key,plan.original); plan.celda.setValue(plan.minutos);}
    }
    SpreadsheetApp.flush();
  } finally {lock.releaseLock();}
}
function autorizarVolumenLesionados() {
  const ss = SpreadsheetApp.openById(SS_ID_ALTAS);

  const hoja = ss.getSheetByName("RPE");
  const sesiones = ss.getSheetByName("Sesion");

  if (!hoja || !sesiones) {
    throw new Error("No se encuentran las hojas necesarias.");
  }

  Logger.log("Spreadsheet: " + ss.getName());
  Logger.log("RPE: " + hoja.getLastRow());
  Logger.log("Sesion: " + sesiones.getLastRow());
  Logger.log("Permisos correctos.");
}
