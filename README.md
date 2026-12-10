# Clínica Veterinaria "Huellas" - Capstone Full-Stack

Aplicación web Full-Stack desarrollada por **Luis Carlos García** y **Wilmer Alexander Sanchez** (Ficha 3409609 - SENA CBA Mosquera) para la gestión de pacientes veterinarios, historial clínico e interoperabilidad con servicios aliados.

## Arquitectura del Sistema
- **Base de Datos:** MongoDB Atlas (`veterinaria_huellas_db`) con dos colecciones relacionadas: `pacientes_vet` (Catálogo Maestro) e `historial_citas` (Operaciones).
- **Backend:** API REST desarrollada en Python con FastAPI, Motor (asíncrono) y Pydantic, desplegada en Render.
- **Frontend:** Interfaz web responsive en HTML5, CSS3 y JavaScript Vanilla con control de acceso administrativo (`Modo Gestión`) e interoperabilidad mediante `fetch()`, desplegada en Vercel.
- **Interoperabilidad:** Consumo en tiempo real del catálogo de medicamentos de **Droguería "Salud Vital"** (Grupo 1).

## Enlaces en Producción
- **Frontend (Vercel):** https://clinica-vet-huellas-nube-clientevet.vercel.app/
- **Backend API Docs (Render):** https://clinica-vet-huellas-nube.onrender.com/docs
- **API Aliada Consumida (Grupo 1):** https://proyecto-parejas.onrender.com/docs

## Ejecución Local
1. Clonar el repositorio: `git clone https://github.com/luis-carlos-29/clinica-vet-huellas-nube.git`
2. Entrar a `api_vet_mongodb`, instalar dependencias (`pip install -r requirements.txt`), configurar `MONGO_URL` en `.env` y ejecutar `uvicorn main:app --reload`.
3. Abrir `cliente_vet_app/index.html` con Live Server.