const BASE_API = "https://clinica-vet-huellas-nube.onrender.com";
const API_URL = `${BASE_API}/pacientes`;
const API_CITAS_URL = `${BASE_API}/historial_citas`;
const API_STATS_URL = `${BASE_API}/estadisticas`;
const API_ALIADO_URL = "https://proyecto-parejas.onrender.com/medicamentos";
const IMAGEN_POR_DEFECTO = "https://via.placeholder.com/300x180?text=Sin+Imagen";

const CLAVE_ADMIN = "admin2026";
let modoAdminActivo = false;
let todosLosRegistros = [];
let filtroActual = "todos";

const panelGestion = document.getElementById("panel-gestion");
const btnModoAdmin = document.getElementById("btn-modo-admin");
const btnCerrarAdmin = document.getElementById("btn-cerrar-admin");
const formMascota = document.getElementById("form-mascota");
const formCita = document.getElementById("form-cita");
const gridPacientes = document.getElementById("grid-pacientes");
const tituloVista = document.getElementById("titulo-vista");
const botonesFiltro = document.querySelectorAll(".btn-filtro");

function establecerModoAdmin(activo) {
  modoAdminActivo = activo;
  const controles = panelGestion.querySelectorAll("input, select, button");

  if (activo) {
    panelGestion.classList.remove("oculto");
    btnModoAdmin.classList.add("oculto");
    btnCerrarAdmin.classList.remove("oculto");
    controles.forEach(el => el.disabled = false);
    cargarEstadisticas();
    cargarCitas();
  } else {
    cancelarEdicionMascota();
    formCita.reset();
    panelGestion.classList.add("oculto");
    btnModoAdmin.classList.remove("oculto");
    btnCerrarAdmin.classList.add("oculto");
    controles.forEach(el => el.disabled = true);
  }
  aplicarFiltroYRenderizar();
}

btnModoAdmin.addEventListener("click", () => {
  const claveIngresada = prompt("Ingrese la clave de administrador para activar el Modo Gestión:");
  if (claveIngresada === CLAVE_ADMIN) {
    establecerModoAdmin(true);
  } else if (claveIngresada !== null) {
    alert("Clave incorrecta. Acceso denegado.");
  }
});

btnCerrarAdmin.addEventListener("click", () => establecerModoAdmin(false));

document.addEventListener("DOMContentLoaded", () => {
  establecerModoAdmin(false);
  cargarPacientes();
  cargarServiciosAliados();

  const btnRecargarAliados = document.getElementById("btn-recargar-aliados");
  if (btnRecargarAliados) {
    btnRecargarAliados.addEventListener("click", cargarServiciosAliados);
  }
});

async function cargarPacientes() {
  try {
    const res = await fetch(API_URL);
    todosLosRegistros = await res.json();
    actualizarSelectMascotas();
    aplicarFiltroYRenderizar();
  } catch (error) {
    console.error("Error al cargar pacientes:", error);
  }
}

function actualizarSelectMascotas() {
  const select = document.getElementById("select-mascota-cita");
  select.innerHTML = '<option value="">Seleccione un paciente...</option>';
  todosLosRegistros.forEach(m => {
    const opt = document.createElement("option");
    opt.value = m.id;
    opt.textContent = `${m.nombre_mascota} (${m.especie})`;
    select.appendChild(opt);
  });
}

botonesFiltro.forEach(boton => {
  boton.addEventListener("click", () => {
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

function obtenerUrlImagenPublica(valor) {
  const texto = typeof valor === "string" ? valor.trim() : "";
  if (!texto) return "";

  try {
    const url = new URL(texto);
    if (url.protocol === "http:" || url.protocol === "https:") {
      return url.href;
    }
  } catch (error) {
    return "";
  }

  return "";
}

function renderizarTarjetas(lista) {
  gridPacientes.innerHTML = "";
  lista.forEach(item => {
    const tarjeta = document.createElement("article");
    tarjeta.className = "tarjeta";
    const imagenUrl = obtenerUrlImagenPublica(item.imagen_url) || IMAGEN_POR_DEFECTO;

    const botonesAdminHTML = modoAdminActivo ? `
      <div class="tarjeta-acciones">
        <button class="btn-estado" onclick="cambiarEstado('${item.id}', ${!item.atendido})">
          ${item.atendido ? 'A Espera' : 'Atendido'}
        </button>
        <button class="btn-editar" onclick="prepararEdicion('${item.id}')">Editar</button>
        <button class="btn-eliminar" onclick="eliminarPaciente('${item.id}')">Eliminar</button>
      </div>
    ` : "";

    tarjeta.innerHTML = `
      <img src="${imagenUrl}" alt="${item.nombre_mascota}" onerror="this.onerror=null;this.src='${IMAGEN_POR_DEFECTO}'">
      <div class="tarjeta-cuerpo">
        <span class="badge ${item.atendido ? 'badge-atendido' : 'badge-pendiente'}">
          ${item.atendido ? 'Atendido' : 'Por Atender'}
        </span>
        <h3>${item.nombre_mascota} (${item.especie})</h3>
        <p><strong>Motivo:</strong> ${item.motivo_consulta}</p>
        ${botonesAdminHTML}
      </div>
    `;
    gridPacientes.appendChild(tarjeta);
  });
}

formMascota.addEventListener("submit", async (e) => {
  e.preventDefault();
  const editId = document.getElementById("mascota-edit-id").value;
  const campoImagen = document.getElementById("imagen-url");
  const imagenUrl = obtenerUrlImagenPublica(campoImagen.value);

  if (!imagenUrl) {
    campoImagen.setCustomValidity("Ingresa una URL pública que comience con http:// o https://.");
    campoImagen.reportValidity();
    return;
  }

  campoImagen.setCustomValidity("");
  const datosMascota = {
    nombre_mascota: document.getElementById("nombre-mascota").value.trim(),
    especie: document.getElementById("especie").value,
    motivo_consulta: document.getElementById("motivo-consulta").value.trim(),
    imagen_url: imagenUrl,
    atendido: document.getElementById("atendido").checked
  };

  const url = editId ? `${API_URL}/${editId}` : API_URL;
  const metodo = editId ? "PUT" : "POST";

  try {
    const res = await fetch(url, {
      method: metodo,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datosMascota)
    });
    if (res.ok) {
      cancelarEdicionMascota();
      await cargarPacientes();
      await cargarEstadisticas();
    }
  } catch (error) {
    console.error("Error al guardar paciente:", error);
  }
});

function prepararEdicion(id) {
  const mascota = todosLosRegistros.find(m => m.id === id);
  if (!mascota) return;

  document.getElementById("mascota-edit-id").value = mascota.id;
  document.getElementById("nombre-mascota").value = mascota.nombre_mascota;
  document.getElementById("especie").value = mascota.especie;
  document.getElementById("motivo-consulta").value = mascota.motivo_consulta;
  document.getElementById("imagen-url").value = mascota.imagen_url;
  document.getElementById("atendido").checked = mascota.atendido;

  document.getElementById("titulo-form-mascota").textContent = `Editando a ${mascota.nombre_mascota}`;
  document.getElementById("btn-guardar-mascota").textContent = "Actualizar Cambios";
  document.getElementById("btn-cancelar-edicion").classList.remove("oculto");
  panelGestion.scrollIntoView({ behavior: "smooth" });
}

function cancelarEdicionMascota() {
  formMascota.reset();
  document.getElementById("mascota-edit-id").value = "";
  document.getElementById("titulo-form-mascota").textContent = "Registrar Nueva Mascota";
  document.getElementById("btn-guardar-mascota").textContent = "Guardar Mascota";
  document.getElementById("btn-cancelar-edicion").classList.add("oculto");
}

document.getElementById("btn-cancelar-edicion").addEventListener("click", cancelarEdicionMascota);

document.getElementById("imagen-url").addEventListener("input", (e) => {
  e.target.setCustomValidity("");
});

async function cambiarEstado(id, nuevoEstado) {
  await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ atendido: nuevoEstado })
  });
  await cargarPacientes();
  await cargarEstadisticas();
}

async function eliminarPaciente(id) {
  if (!confirm("¿Seguro que deseas eliminar este paciente?")) return;
  await fetch(`${API_URL}/${id}`, { method: "DELETE" });
  await cargarPacientes();
  await cargarEstadisticas();
}

async function cargarEstadisticas() {
  try {
    const res = await fetch(API_STATS_URL);
    const stats = await res.json();
    document.getElementById("stat-total").textContent = stats.total_catalogo;
    document.getElementById("stat-espera").textContent = stats.activos_disponibles;
    document.getElementById("stat-atendidos").textContent = stats.inactivos_agotados;
    document.getElementById("stat-citas").textContent = stats.total_operaciones;
  } catch (error) {
    console.error("Error al cargar estadísticas:", error);
  }
}

async function cargarCitas() {
  try {
    const res = await fetch(API_CITAS_URL);
    const citas = await res.json();
    const ul = document.getElementById("ul-citas");
    ul.innerHTML = "";
    citas.slice(-5).reverse().forEach(c => {
      const li = document.createElement("li");
      li.innerHTML = `<strong>${c.nombre_mascota}</strong> (${c.fecha}): ${c.diagnostico} — <strong>$${c.costo}</strong>`;
      ul.appendChild(li);
    });
  } catch (error) {
    console.error("Error al cargar citas:", error);
  }
}

formCita.addEventListener("submit", async (e) => {
  e.preventDefault();
  const nuevaCita = {
    mascota_id: document.getElementById("select-mascota-cita").value,
    diagnostico: document.getElementById("diagnostico-cita").value.trim(),
    fecha: document.getElementById("fecha-cita").value,
    costo: parseFloat(document.getElementById("costo-cita").value)
  };

  try {
    const res = await fetch(API_CITAS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nuevaCita)
    });
    if (res.ok) {
      formCita.reset();
      await cargarCitas();
      await cargarEstadisticas();
    }
  } catch (error) {
    console.error("Error al registrar cita:", error);
  }
});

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
      throw new Error(`HTTP ${respuesta.status}`);
    }
    const datosExternos = await respuesta.json();
    if (!Array.isArray(datosExternos) || datosExternos.length === 0) {
      estadoAliados.textContent = "El servicio aliado está en línea, pero aún no tiene registros.";
      return;
    }

    estadoAliados.style.display = "none";
    datosExternos.slice(0, 4).forEach((item) => {
      const titulo = item.nombre || item.producto || "Medicamento Aliado";
      const detalle = item.laboratorio || "Droguería Salud Vital";
      const valor = item.precio || "";
      const imagen = obtenerUrlImagenPublica(item.imagen_url) || "https://via.placeholder.com/300x180?text=Salud+Vital";

      const tarjeta = document.createElement("article");
      tarjeta.className = "tarjeta tarjeta-aliada";
      tarjeta.innerHTML = `
        <span class="etiqueta-origen">Aliado Externo</span>
        <img src="${imagen}" alt="${titulo}" onerror="this.onerror=null;this.src='${IMAGEN_POR_DEFECTO}'">
        <div class="tarjeta-cuerpo">
          <h3>${titulo}</h3>
          <p><strong>Laboratorio:</strong> ${detalle}</p>
          ${valor ? `<p><strong>Valor:</strong> $${valor}</p>` : ""}
        </div>
      `;
      contenedorAliados.appendChild(tarjeta);
    });
  } catch (error) {
    estadoAliados.style.display = "block";
    estadoAliados.innerHTML = `No fue posible cargar los servicios aliados en este momento.<br><small>Detalle: ${error.message}</small>`;
  }
}