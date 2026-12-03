const API_URL = "https://clinica-vet-huellas-nube.onrender.com/pacientes";
const API_ALIADO_URL = "https://proyecto-parejas.onrender.com/medicamentos";

let todosLosRegistros = [];
let filtroActual = "todos";

const seccionFormulario = document.getElementById("seccion-formulario");
const seccionCatalogo = document.getElementById("seccion-catalogo");
const formMascota = document.getElementById("form-mascota");
const gridPacientes = document.getElementById("grid-pacientes");
const tituloVista = document.getElementById("titulo-vista");
const botonesFiltro = document.querySelectorAll(".btn-filtro");

function alternarFormulario(mostrar) {
  const controles = formMascota.querySelectorAll("input, select, button");
  if (mostrar) {
    seccionFormulario.classList.remove("oculto");
    seccionCatalogo.classList.add("oculto");
    controles.forEach(el => el.disabled = false);
  } else {
    formMascota.reset();
    seccionFormulario.classList.add("oculto");
    seccionCatalogo.classList.remove("oculto");
    controles.forEach(el => el.disabled = true);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  alternarFormulario(false);
  cargarPacientes();
  cargarServiciosAliados();

  const btnRecargarAliados = document.getElementById("btn-recargar-aliados");
  if (btnRecargarAliados) {
    btnRecargarAliados.addEventListener("click", cargarServiciosAliados);
  }
});

document.getElementById("btn-abrir-form").addEventListener("click", () => alternarFormulario(true));
document.getElementById("btn-cancelar").addEventListener("click", () => alternarFormulario(false));

async function cargarPacientes() {
  try {
    const res = await fetch(API_URL);
    todosLosRegistros = await res.json();
    aplicarFiltroYRenderizar();
  } catch (error) {
    console.error("Error al cargar pacientes:", error);
  }
}

botonesFiltro.forEach(boton => {
  boton.addEventListener("click", () => {
    alternarFormulario(false);
    botonesFiltro.forEach(b => b.classList.remove("active"));
    boton.classList.add("active");
    filtroActual = boton.dataset.filtro;
    aplicarFiltroYRenderizar();
  });
});

function aplicarFiltroYRenderizar() {
  let filtrados = todosLosRegistros;
  if (filtroActual === "por_atender") {
    filtrados = todosLosRegistros.filter(p => p.atendido === false);
    tituloVista.textContent = "Pacientes Por Atender";
  } else if (filtroActual === "atendidos") {
    filtrados = todosLosRegistros.filter(p => p.atendido === true);
    tituloVista.textContent = "Pacientes Atendidos";
  } else {
    tituloVista.textContent = "Sala de Espera (Todos los Pacientes)";
  }
  renderizarTarjetas(filtrados);
}

function renderizarTarjetas(lista) {
  gridPacientes.innerHTML = "";
  lista.forEach(item => {
    const tarjeta = document.createElement("article");
    tarjeta.className = "tarjeta";
    tarjeta.innerHTML = `
      <img src="${item.imagen_url}" alt="${item.nombre_mascota}" onerror="this.src='https://via.placeholder.com/300x180?text=Sin+Imagen'">
      <div class="tarjeta-cuerpo">
        <span class="badge ${item.atendido ? 'badge-atendido' : 'badge-pendiente'}">
          ${item.atendido ? 'Atendido' : 'Por Atender'}
        </span>
        <h3>${item.nombre_mascota} (${item.especie})</h3>
        <p><strong>Motivo:</strong> ${item.motivo_consulta}</p>
        <div class="tarjeta-acciones">
          <button class="btn-estado" onclick="cambiarEstado('${item.id}', ${!item.atendido})">
            ${item.atendido ? 'Mover a Espera' : 'Marcar Atendido'}
          </button>
          <button class="btn-eliminar" onclick="eliminarPaciente('${item.id}')">Eliminar</button>
        </div>
      </div>
    `;
    gridPacientes.appendChild(tarjeta);
  });
}

formMascota.addEventListener("submit", async (e) => {
  e.preventDefault();
  const nuevoPaciente = {
    nombre_mascota: document.getElementById("nombre-mascota").value.trim(),
    especie: document.getElementById("especie").value,
    motivo_consulta: document.getElementById("motivo-consulta").value.trim(),
    imagen_url: document.getElementById("imagen-url").value.trim(),
    atendido: document.getElementById("atendido").checked
  };

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nuevoPaciente)
    });
    if (res.ok) {
      alternarFormulario(false);
      await cargarPacientes();
    }
  } catch (error) {
    console.error("Error al guardar:", error);
  }
});

async function cambiarEstado(id, nuevoEstado) {
  await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ atendido: nuevoEstado })
  });
  await cargarPacientes();
}

async function eliminarPaciente(id) {
  await fetch(`${API_URL}/${id}`, { method: "DELETE" });
  await cargarPacientes();
}

// =========================================================================
// CONSUMO DE API EXTERNA (INTEROPERABILIDAD - DROGUERÍA SALUD VITAL)
// =========================================================================
async function cargarServiciosAliados() {
  const contenedorAliados = document.getElementById("contenedor-aliados");
  const estadoAliados = document.getElementById("estado-aliados");

  if (!contenedorAliados || !estadoAliados) return;

  estadoAliados.style.display = "block";
  estadoAliados.textContent = "Consultando catálogo en vivo del servidor aliado...";
  contenedorAliados.innerHTML = "";

  try {
    const respuesta = await fetch(API_ALIADO_URL);

    if (!respuesta.ok) {
      throw new Error(`El servidor aliado respondió con estado HTTP ${respuesta.status}`);
    }

    const datosExternos = await respuesta.json();

    if (!Array.isArray(datosExternos) || datosExternos.length === 0) {
      estadoAliados.textContent = "El servicio aliado está en línea, pero aún no tiene registros publicados.";
      return;
    }

    estadoAliados.style.display = "none";

    // Mostrar máximo 4 registros del aliado en vitrina
    const muestraAliados = datosExternos.slice(0, 4);

    muestraAliados.forEach((item) => {
      const titulo = item.nombre || item.producto || "Medicamento Aliado";
      const detalle = item.laboratorio || "Disponible en Droguería Salud Vital";
      const valor = item.precio || "";
      const imagen = item.imagen_url || "https://via.placeholder.com/300x180?text=Salud+Vital";

      const tarjeta = document.createElement("article");
      tarjeta.className = "tarjeta tarjeta-aliada";
      tarjeta.innerHTML = `
        <span class="etiqueta-origen">Aliado Externo</span>
        <img src="${imagen}" alt="${titulo}" onerror="this.src='https://via.placeholder.com/300x180?text=Sin+Imagen'">
        <div class="tarjeta-cuerpo">
          <h3>${titulo}</h3>
          <p><strong>Laboratorio:</strong> ${detalle}</p>
          ${valor ? `<p><strong>Valor:</strong> $${valor}</p>` : ""}
        </div>
      `;
      contenedorAliados.appendChild(tarjeta);
    });
  } catch (error) {
    console.error("Error de interoperabilidad con API aliada:", error);
    estadoAliados.style.display = "block";
    estadoAliados.innerHTML = `
      No fue posible cargar los servicios aliados en este momento (el servidor externo puede estar iniciando).
      <br><small>Detalle técnico: ${error.message}</small>
    `;
  }
}