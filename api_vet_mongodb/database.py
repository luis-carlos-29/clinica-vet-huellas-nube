import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv()

MONGO_URL = os.getenv("MONGO_URL") or os.getenv("MONGODB_URL")
client = AsyncIOMotorClient(MONGO_URL)
db = client["veterinaria_huellas_db"]

coleccion_pacientes = db["pacientes_vet"]
coleccion_citas = db["historial_citas"]