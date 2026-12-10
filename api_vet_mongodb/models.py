from pydantic import BaseModel, Field

class Mascota(BaseModel):
    nombre_mascota: str = Field(..., min_length=2, description="Nombre del paciente")
    especie: str = Field(..., min_length=2, description="Perro, Gato, Ave, etc.")
    motivo_consulta: str = Field(..., min_length=4, description="Motivo de ingreso")
    atendido: bool = Field(default=False, description="False: Por atender | True: Atendido")
    imagen_url: str = Field(..., min_length=5, description="URL o ruta pública de la foto")

class ActualizarMascota(BaseModel):
    nombre_mascota: str | None = Field(default=None, min_length=2)
    especie: str | None = Field(default=None, min_length=2)
    motivo_consulta: str | None = Field(default=None, min_length=4)
    atendido: bool | None = None
    imagen_url: str | None = None

class CitaMedica(BaseModel):
    mascota_id: str = Field(..., min_length=2, description="ID de la mascota en pacientes_vet")
    diagnostico: str = Field(..., min_length=4, description="Diagnóstico veterinario")
    fecha: str = Field(..., min_length=4, description="Fecha de atención (YYYY-MM-DD)")
    costo: float = Field(..., gt=0, description="Costo de la consulta (mayor a 0)")