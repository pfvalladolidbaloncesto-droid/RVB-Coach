/* API común de RPE para Coach RVB. */
window.RegistroRPE = (() => {
  const API='https://script.google.com/macros/s/AKfycbyso6H_FvkRCOu5_y0BxX4pQMPvwpaxH12_lW2MJWyXgEGp4w49rnkvpy2xTBWbrLI33Q/exec';
  let secuencia=0;
  function consultar(accion,datos,token){
    return new Promise((resolve,reject)=>{
      const cb=`rvbAlta_${Date.now()}${++secuencia}`, script=document.createElement('script'), url=new URL(API);
      let terminado=false;
      function fin(error,r){if(terminado)return;terminado=true;clearTimeout(timer);script.remove();delete window[cb];error?reject(error):resolve(r);}
      const timer=setTimeout(()=>fin(new Error('El servidor no responde.')),25000);
      window[cb]=r=>r?.ok?fin(null,r):fin(new Error(r?.error||'Respuesta inválida.'));
      script.onerror=()=>fin(new Error('No se pudo consultar el servidor.'));
      script.onload=()=>fin(new Error('Respuesta JSONP inválida.'));
      Object.entries({...datos,accion,token,callback:cb,_:Date.now()}).forEach(([k,v])=>url.searchParams.set(k,String(v)));
      script.crossOrigin='anonymous';script.src=url.toString();document.head.appendChild(script);
    });
  }
  function decidir(registros,x){
    if(!registros.length)return Promise.resolve({modo:'anadir',firma:''});
    return new Promise(resolve=>{
      const d=document.createElement('dialog');d.style.cssText='width:min(90vw,440px);max-height:85vh;overflow:auto;box-sizing:border-box;border:0;border-radius:14px;padding:22px;color:#1f2937;margin:auto;box-shadow:0 12px 40px #0005';
      const h=document.createElement('h2');h.textContent='Registro ya existente';d.append(h);
      const p=document.createElement('p');p.style.cssText='margin:12px 0;line-height:1.5';
      const unidad=x.partido?' min':' de RPE';
      p.textContent=`Para el ${x.fecha.split('-').reverse().join('/')} ya existe un registro de ${x.partido?'partido':x.entrenamiento} para ${x.id} (${x.equipo}). Nuevo valor: ${x.partido?x.minutos:x.rpe}${unidad}. ¿Qué deseas hacer?`;d.append(p);
      const lista=document.createElement('div');lista.style.cssText='white-space:pre-wrap;margin:10px 0';
      lista.textContent=registros.map((r,i)=>`${i+1}. ${r.valor}${unidad} · ${r.status}${r.comentarios?' · '+r.comentarios:''}`).join('\n');d.append(lista);
      const sel=document.createElement('select');sel.style.cssText='width:100%;margin:8px 0;padding:8px';
      registros.forEach((r,i)=>sel.add(new Option(`Registro ${i+1}: ${r.valor}${unidad} · ${r.status}`,r.firma)));
      if(registros.length>1){const label=document.createElement('label');label.textContent='Selecciona cuál sobrescribir:';label.append(sel);d.append(label);}
      let cerrado=false;function cerrar(modo){if(cerrado)return;cerrado=true;const firma=sel.value;d.close();d.remove();resolve({modo,firma});}
      [['Sobrescribirlo','sobrescribir','#b45309'],['Añadirlo','anadir','#2563eb'],['Cancelar','cancelar','#6b7280']].forEach(([t,m,c])=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.style.cssText=`display:block;width:100%;margin-top:10px;padding:12px;border:0;border-radius:8px;background:${c};color:white;font-weight:600`;b.onclick=()=>cerrar(m);d.append(b);});
      d.addEventListener('cancel',e=>{e.preventDefault();cerrar('cancelar');});document.body.append(d);d.showModal();
    });
  }
  async function guardar(items,estado){
    const s=JSON.parse(sessionStorage.getItem('rvb_coach_sesion')||'null');
    if(!s?.token||s.exp<=Date.now())throw new Error('Sesión caducada. Vuelve a iniciar sesión.');
    const token=s.token,datos=JSON.stringify(items);
    // Consultar en lotes pequeños para no superar los límites de longitud de URL.
    // Las observaciones nuevas solo se envían en POST.
    estado('Comprobando registros...');const grupos=[];
    for(let i=0;i<items.length;i+=5){
      const consulta=JSON.stringify(items.slice(i,i+5).map(x=>({...x,comentarios:''})));
      const r=await consultar('comprobarRegistroRPE',{datos:consulta},token);
      if(!Array.isArray(r.registros)||r.registros.length!==Math.min(5,items.length-i)||r.registros.some(x=>!Array.isArray(x)))throw new Error('Respuesta de comprobación inválida.');
      grupos.push(...r.registros);
    }
    const decisiones=[];
    for(let i=0;i<items.length;i++){const d=await decidir(grupos[i],items[i]);if(d.modo==='cancelar')return false;decisiones.push({...d,firmas:grupos[i].map(r=>r.firma)});}
    estado('Guardando...');const envioId=crypto.randomUUID();
    await fetch(API,{method:'POST',mode:'no-cors',body:new URLSearchParams({accion:'guardarRegistroRPE',token,envioId,datos,decisiones:JSON.stringify(decisiones)})});
    for(let i=0;i<20;i++){const r=await consultar('estadoRegistroRPE',{envioId},token);if(r.estado==='ok')return true;if(r.estado==='error')throw new Error(r.error);await new Promise(r=>setTimeout(r,1000));}
    throw new Error('No se ha podido confirmar el guardado. Comprueba la hoja antes de repetir.');
  }
  return {guardar};
})();
