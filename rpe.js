function actualizarValorRPE(val) {
  const rpeValElement = document.getElementById('rpe-val');
  if (rpeValElement) {
    rpeValElement.textContent = val;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  // Inicializar fecha actual
  const inputFecha = document.getElementById('fecha');
  if (inputFecha) {
    inputFecha.value = new Date().toLocaleDateString("sv-SE");
  }

  // Sincronizar el slider visualmente en tiempo real
  const sliderRpe = document.getElementById('rpe');
  if (sliderRpe) {
    sliderRpe.addEventListener("input", (e) => {
      actualizarValorRPE(e.target.value);
    });
  }

  // Lectura normalizada desde localStorage (coherente con selector.js)
  const jugadorSeleccionado = localStorage.getItem("User") || localStorage.getItem("jugadorSeleccionado");
  const equipoSeleccionado = localStorage.getItem("Equipo") || localStorage.getItem("equipoUsuario");

  if (jugadorSeleccionado) {
    const inputNombre = document.getElementById('nombre');
    if (inputNombre) inputNombre.value = jugadorSeleccionado;
  }

  if (equipoSeleccionado) {
    const selectEquipo = document.getElementById('equiposel');
    if (selectEquipo) {
      const norm = v => String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toUpperCase();
      const opcion = [...selectEquipo.options].find(o => norm(o.value) === norm(equipoSeleccionado));
      selectEquipo.value = opcion ? opcion.value : '';
    }
  }

  // AUTOASIGNAR ENTRENAMIENTO ROBUSTO (PF / Físico -> Físico | Entrenador / Pista -> Pista)
  const rolCrudo = (localStorage.getItem("Rol") || localStorage.getItem("rolUsuario") || localStorage.getItem("RolPorDefecto") || "").trim();
  const rolNormalizado = rolCrudo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
  
  const selectEntrenamiento = document.getElementById('entrenamiento');
  if (selectEntrenamiento) {
    if (rolNormalizado === "PF" || rolNormalizado.includes("FISICO")) {
      selectEntrenamiento.value = "Físico";
    } else if (rolNormalizado.includes("ENTRENADOR") || rolNormalizado.includes("PISTA")) {
      selectEntrenamiento.value = "Pista";
    }
  }

  // Botón Volver
  const btnVolver = document.getElementById('btn-volver');
  if (btnVolver) {
    btnVolver.onclick = () => {
      window.location.href = "selector.html";
    };
  }

  // Botón Menú principal
  const btnMenu = document.getElementById('btn-menu');
  if (btnMenu) {
    btnMenu.onclick = () => {
      window.location.href = "menu_principal.html";
    };
  }

  // Manejo del formulario de envío
  const formRpe = document.getElementById('form-rpe');
  if (formRpe) {
    formRpe.addEventListener('submit', async (event) => {
      event.preventDefault();

      const btn=formRpe.querySelector('button[type="submit"]');
      if(btn.disabled)return;
      const datos={partido:false,fecha:inputFecha.value,id:document.getElementById('nombre').value,equipo:document.getElementById('equiposel').value,entrenamiento:document.getElementById('entrenamiento').value,rpe:sliderRpe.value,status:document.getElementById('estatus').value,comentarios:document.getElementById('comentarios').value};
      const controles=[...formRpe.querySelectorAll('input,select,textarea,button')];
      const prev=controles.map(c=>c.disabled);controles.forEach(c=>c.disabled=true);
      try {
        if(await RegistroRPE.guardar([datos],t=>btn.textContent=t)){
          alert('RPE registrado correctamente.');window.location.href='selector.html';
        }
      } catch(error){alert('No se pudo completar el registro: '+error.message+' Comprueba la hoja antes de repetir.');}
      finally{controles.forEach((c,i)=>c.disabled=prev[i]);btn.textContent='Enviar';}
    });
  }
});
