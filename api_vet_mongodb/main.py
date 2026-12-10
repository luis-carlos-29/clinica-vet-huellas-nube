from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from bson import ObjectId
from database import coleccion_pacientes, coleccion_citas
from models import Mascota, ActualizarMascota, CitaMedica

app = FastAPI(title="API Clínica Veterinaria Huellas - Capstone")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

def serializar_mascota(doc) -> dict:
    return {
        "id": str(doc["_id"]),
        "nombre_mascota": doc["nombre_mascota"],
        "especie": doc["especie"],
        "motivo_consulta": doc["motivo_consulta"],
        "atendido": doc["atendido"],
        "imagen_url": doc["imagen_url"],
    }

def serializar_cita(doc) -> dict:
    return {
        "id": str(doc["_id"]),
        "mascota_id": doc["mascota_id"],
        "nombre_mascota": doc.get("nombre_mascota", "Paciente"),
        "diagnostico": doc["diagnostico"],
        "fecha": doc["fecha"],
        "costo": doc["costo"],
    }

# --- COLECCIÓN 1: PACIENTES_VET ---
@app.get("/pacientes")
async def listar_pacientes():
    pacientes = []
    async for doc in coleccion_pacientes.find():
        pacientes.append(serializar_mascota(doc))
    return pacientes

@app.post("/pacientes", status_code=201)
async def registrar_paciente(mascota: Mascota):
    resultado = await coleccion_pacientes.insert_one(mascota.model_dump())
    creado = await coleccion_pacientes.find_one({"_id": resultado.inserted_id})
    return serializar_mascota(creado)

@app.put("/pacientes/{id}")
async def actualizar_paciente(id: str, datos: ActualizarMascota):
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=400, detail="ID de mascota inválido")
    campos_actualizar = {k: v for k, v in datos.model_dump().items() if v is not None}
    if not campos_actualizar:
        raise HTTPException(status_code=400, detail="No se enviaron campos para actualizar")
    resultado = await coleccion_pacientes.update_one(
        {"_id": ObjectId(id)}, {"$set": campos_actualizar}
    )
    if resultado.matched_count == 0:
        raise HTTPException(status_code=404, detail="Paciente no encontrado")
    actualizado = await coleccion_pacientes.find_one({"_id": ObjectId(id)})
    return serializar_mascota(actualizado)

@app.delete("/pacientes/{id}")
async def eliminar_paciente(id: str):
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=400, detail="ID de mascota inválido")
    resultado = await coleccion_pacientes.delete_one({"_id": ObjectId(id)})
    if resultado.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Paciente no encontrado")
    return {"mensaje": "Paciente eliminado correctamente"}

# --- COLECCIÓN 2: HISTORIAL_CITAS ---
@app.get("/historial_citas")
async def listar_citas():
    citas = []
    async for doc in coleccion_citas.find():
        citas.append(serializar_cita(doc))
    return citas

@app.post("/historial_citas", status_code=201)
async def registrar_cita(cita: CitaMedica):
    if not ObjectId.is_valid(cita.mascota_id):
        raise HTTPException(status_code=404, detail="El ID de la mascota no es válido o no existe")
    mascota = await coleccion_pacientes.find_one({"_id": ObjectId(cita.mascota_id)})
    if not mascota:
        raise HTTPException(status_code=404, detail="La mascota asociada no existe en pacientes_vet")

    doc_cita = cita.model_dump()
    doc_cita["nombre_mascota"] = mascota["nombre_mascota"]
    resultado = await coleccion_citas.insert_one(doc_cita)
    creada = await coleccion_citas.find_one({"_id": resultado.inserted_id})
    return serializar_cita(creada)

# --- ENDPOINT ANALÍTICO ---
@app.get("/estadisticas")
async def obtener_estadisticas():
    total_catalogo = await coleccion_pacientes.count_documents({})
    activos_disponibles = await coleccion_pacientes.count_documents({"atendido": False})
    inactivos_agotados = await coleccion_pacientes.count_documents({"atendido": True})
    total_operaciones = await coleccion_citas.count_documents({})

    return {
        "total_catalogo": total_catalogo,
        "activos_disponibles": activos_disponibles,
        "inactivos_agotados": inactivos_agotados,
        "total_operaciones": total_operaciones
    }