/* Registro RPE autenticado. Depende de FinalizarLesion.gs y SesionesConsulta.gs. */
function contextoRegistroRPE_(p) {
  const ss=SpreadsheetApp.openById(SS_ID_ALTAS), hoja=ss.getSheetByName('RPE'), tz=ss.getSpreadsheetTimeZone();
  if(!hoja || hoja.getMaxColumns()<17) throw new Error('Estructura RPE no válida.');
  const datos=JSON.parse(String(p.datos||'[]'));
  if(!Array.isArray(datos)||!datos.length||datos.length>40) throw new Error('Lote inválido.');
  const equipos=['Primer Equipo','Filial','Desarrollo','Junior A','Junior B','Cadete A','Cadete B','Infantil A','Infantil B'];
  const vistos=new Set();
  const items=datos.map(x=>{
    const partido=x.partido===true, id=String(x.id||'').trim(), fecha=String(x.fecha||'');
    const equipo=equipos.find(e=>normalizar_(e)===normalizar_(x.equipo));
    const tipo=partido?'Pista':['Pista','Físico'].find(t=>normalizar_(t)===normalizar_(x.entrenamiento));
    const status=['Completo','Limitado','Ausente','Lesionado'].find(t=>normalizar_(t)===normalizar_(x.status));
    const valor=Number(partido?x.minutos:x.rpe), comentarios=String(x.comentarios||'');
    if(!id||id.length>100||/^[=+@]/.test(id)||!equipo||!tipo||!status||!Number.isInteger(valor)||valor<0||valor>(partido?1440:10)||String(partido?x.minutos:x.rpe).trim()===''||comentarios.length>2000) throw new Error('Datos inválidos: '+id);
    const fechaReal=fechaAlta_(fecha,tz);
    const clave=JSON.stringify([fecha,normalizar_(id),normalizar_(equipo),normalizar_(tipo),partido]);
    if(vistos.has(clave)) throw new Error('Jugador repetido en el envío: '+id); vistos.add(clave);
    return {partido,id,fecha,fechaReal,equipo,tipo,status,valor,comentarios,clave};
  });
  const n=hoja.getLastRow(), filas=n>1?hoja.getRange(2,1,n-1,17).getValues():[];
  const mapa=new Map(items.map(x=>[x.clave,[]]));
  filas.forEach((r,i)=>{
    const partido=normalizar_(r[16])==='S';
    const clave=JSON.stringify([sesionFechaISO_(r[4],tz),normalizar_(r[5]),normalizar_(r[6]),normalizar_(r[7]),partido]);
    if(!mapa.has(clave)) return;
    const firma=firmaRegistro_(r.map(v=>v instanceof Date?v.toISOString():String(v)),String(i+2));
    mapa.get(clave).push({fila:i+2,firma,valor:String(r[partido?13:8]),status:String(r[9]),comentarios:partido?'':String(r[10])});
  });
  return {hoja,items,filas,mapa};
}
function comprobarRegistroRPE_(p){const c=contextoRegistroRPE_(p);return c.items.map(x=>c.mapa.get(x.clave));}
function guardarRegistroRPE_(p){
  const lock=LockService.getScriptLock();lock.waitLock(15000);
  try{
    const c=contextoRegistroRPE_(p), decisiones=JSON.parse(String(p.decisiones||'[]'));
    if(!Array.isArray(decisiones)||decisiones.length!==c.items.length)throw new Error('Decisiones inválidas.');
    const planes=c.items.map((x,i)=>{
      const d=decisiones[i], actuales=c.mapa.get(x.clave);
      if(!d||JSON.stringify(actuales.map(r=>r.firma))!==JSON.stringify(d.firmas))throw new Error('Los registros cambiaron. Comprueba de nuevo.');
      if(d.modo==='anadir')return {x};
      if(d.modo==='sobrescribir') {const r=actuales.find(r=>r.firma===d.firma);if(r)return {x,fila:r.fila};}
      throw new Error('Decisión inválida.');
    });
    // Buscar una fórmula real por columna, nunca copiar valores manuales.
    // getFormulas() se usa solo para localizar fórmulas, no para trasladarlas.
    const plantillas={};
    const formulas=c.filas.length?c.hoja.getRange(2,1,c.filas.length,17).getFormulas():[];
    for(const partido of [false,true]){
      if(!planes.some(p=>!p.fila&&p.x.partido===partido))continue;
      const candidatos=c.filas.map((r,i)=>i).filter(i=>c.filas[i][5]&&((normalizar_(c.filas[i][16])==='S')===partido));
      if(!candidatos.length)throw new Error('No existe una fila de referencia del tipo de RPE solicitado.');
      const permitidas=partido?[1,2,3]:[1,2,3,12,13,14,15,16];
      const origenes={};
      for(const col of permitidas){
        const i=candidatos.find(i=>formulas[i][col-1]);
        if(i!==undefined)origenes[col]=i+2;
      }
      plantillas[partido]=origenes;
    }
    let ultima=c.hoja.getLastRow();
    const nuevas=planes.filter(p=>!p.fila).length;
    if(ultima+nuevas>c.hoja.getMaxRows())c.hoja.insertRowsAfter(c.hoja.getMaxRows(),ultima+nuevas-c.hoja.getMaxRows());
    for(const plan of planes){
      const x=plan.x, fila=plan.fila||++ultima;
      if(!plan.fila){
        const origenes=plantillas[x.partido];
        for(const [columna,origen] of Object.entries(origenes)){
          const col=Number(columna), destino=c.hoja.getRange(fila,col);
          c.hoja.getRange(origen,col).copyTo(destino,SpreadsheetApp.CopyPasteType.PASTE_FORMULA,false);
          // Si la plantilla ya estaba dañada, recuperar la referencia de tabla.
          if(col===12||col===13){
            const f=destino.getFormula(), reparada=repararReferenciaSesionRVB_(f);
            if(reparada!==f)destino.setFormula(reparada);
          }
        }
        c.hoja.getRange(fila,4,1,7).setValues([[new Date(),x.fechaReal,x.id,x.equipo,x.tipo,x.partido?10:x.valor,x.status]]);
        if(x.partido)c.hoja.getRange(fila,17).setValue('S');
      } else {
        c.hoja.getRange(fila,9,1,2).setValues([[x.partido?10:x.valor,x.status]]);
      }
      if(x.partido)c.hoja.getRange(fila,14).setValue(x.valor);
      else c.hoja.getRange(fila,11).setValue(textoCelda_(x.comentarios));
    }
    SpreadsheetApp.flush();
  }finally{lock.releaseLock();}
}
function estadoRegistroRPE_(p){validarSolicitud_(p.envioId);const raw=CacheService.getScriptCache().get('registroRPE_'+p.token+'_'+p.envioId);return raw?JSON.parse(raw):{estado:'pendiente'};}
function procesarRegistroRPEPost_(p){
  validarSolicitud_(p.envioId);exigirSesion_(p.token);
  const cache=CacheService.getScriptCache(),key='registroRPE_'+p.token+'_'+p.envioId;
  if(cache.get(key))return;
  let resultado;try{guardarRegistroRPE_(p);resultado={estado:'ok'};}catch(e){resultado={estado:'error',error:String(e.message||e)};}
  cache.put(key,JSON.stringify(resultado),ESTADO_SEGUNDOS);
}

// Solo reemplaza rangos absolutos de Sesion que empiezan en la fila 2.
// Conserva las condiciones, referencias de fila y el resto de la fórmula.
function repararReferenciaSesionRVB_(formula){
  const campos={B:'Fecha',C:'Equipo',D:'Entrenamiento',E:'Volumen'};
  return String(formula||'').split('"').map((parte,i)=>i%2?parte:
    parte.replace(/(?:'Sesion'|Sesion)!\$([BCDE])\$2:\$\1\$\d+\b/gi,
      (m,col)=>'Sesion['+campos[col.toUpperCase()]+']')).join('"');
}

// Ejecutar primero esta función: solo muestra cuántas fórmulas cambiarían.
function revisarFormulasSesionRVB(){ return repararFormulasSesionInternoRVB_(false); }
// Ejecutar manualmente tras comprobar la revisión y hacer una copia de la hoja.
function repararFormulasSesionRVB(){ return repararFormulasSesionInternoRVB_(true); }
function repararFormulasSesionInternoRVB_(aplicar){
  const lock=LockService.getScriptLock();lock.waitLock(15000);
  try{
    const hoja=SpreadsheetApp.openById(SS_ID_ALTAS).getSheetByName('RPE');
    if(!hoja)throw new Error('No existe RPE.');
    const n=hoja.getLastRow()-1;if(n<1)return 0;
    const formulas=hoja.getRange(2,12,n,2).getFormulas();
    let total=0;
    formulas.forEach((r,i)=>r.forEach((f,j)=>{
      if(!f)return; // nunca modificar valores manuales ni celdas vacías
      const nueva=repararReferenciaSesionRVB_(f);
      if(nueva===f)return;
      total++;
      const celda=hoja.getRange(i+2,j+12);
      if(aplicar){
        if(celda.getFormula()!==f)throw new Error('La fórmula cambió durante la reparación.');
        celda.setFormula(nueva);
      }
      Logger.log(celda.getA1Notation()+': '+f+' -> '+nueva);
    }));
    if(aplicar)SpreadsheetApp.flush();
    Logger.log((aplicar?'Reparadas: ':'Pendientes: ')+total);
    return total;
  }finally{lock.releaseLock();}
}
