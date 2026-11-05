import mimetypes
from typing import List, Optional

from fastapi import APIRouter, Depends, File, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.deps import obtener_actor_id
from app.core.rag_readiness import requerir_rag_listo
from app.database.conexion import get_db
from app.schemas.documento import (
    ChatPregunta,
    ChatRespuesta,
    DocumentoPendienteResponse,
    DocumentoResponse,
    DocumentoVersionResponse,
)
from app.services.documento_service import DocumentoService

router = APIRouter(prefix="/proyectos/{id_proyecto}", tags=["Documentos RAG"])

TIPOS_MIME_POR_EXTENSION = {
    ".pdf": "application/pdf",
    ".txt": "text/plain",
    ".md": "text/markdown",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
}


def _media_type_para(nombre_archivo: str) -> str:
    extension = "." + nombre_archivo.rsplit(".", 1)[-1].lower() if "." in nombre_archivo else ""
    return (
        TIPOS_MIME_POR_EXTENSION.get(extension)
        or mimetypes.guess_type(nombre_archivo)[0]
        or "application/octet-stream"
    )


@router.get("/documentos", response_model=List[DocumentoResponse])
def listar_documentos(id_proyecto: int, db: Session = Depends(get_db), actor_id: Optional[int] = Depends(obtener_actor_id)):
    return DocumentoService(db).listar_documentos(id_proyecto, actor_id=actor_id)


@router.get("/documentos/pendientes", response_model=List[DocumentoPendienteResponse])
def listar_documentos_pendientes(id_proyecto: int, db: Session = Depends(get_db), actor_id: Optional[int] = Depends(obtener_actor_id)):
    return DocumentoService(db).listar_pendientes(id_proyecto, actor_id=actor_id)


@router.post("/documentos", response_model=DocumentoResponse, status_code=status.HTTP_201_CREATED)
def subir_documento(id_proyecto: int, archivo: UploadFile = File(...), db: Session = Depends(get_db), actor_id: Optional[int] = Depends(obtener_actor_id), _rag: None = Depends(requerir_rag_listo)):
    return DocumentoService(db).subir_documento(id_proyecto, archivo, actor_id=actor_id)


@router.post("/documentos/{id_documento}/aprobar", response_model=DocumentoResponse)
def aprobar_documento(id_proyecto: int, id_documento: int, db: Session = Depends(get_db), actor_id: Optional[int] = Depends(obtener_actor_id), _rag: None = Depends(requerir_rag_listo)):
    return DocumentoService(db).aprobar_documento(id_proyecto, id_documento, actor_id=actor_id)


@router.post("/documentos/{id_documento}/rechazar")
def rechazar_documento(id_proyecto: int, id_documento: int, db: Session = Depends(get_db), actor_id: Optional[int] = Depends(obtener_actor_id)):
    return DocumentoService(db).rechazar_documento(id_proyecto, id_documento, actor_id=actor_id)


@router.get(
    "/documentos/{id_documento}/versiones",
    response_model=List[DocumentoVersionResponse],
)
def listar_versiones_documento(
    id_proyecto: int,
    id_documento: int,
    db: Session = Depends(get_db),
    actor_id: Optional[int] = Depends(obtener_actor_id),
):
    return DocumentoService(db).listar_versiones_documento(id_proyecto, id_documento, actor_id=actor_id)


@router.post(
    "/documentos/{id_documento}/versiones",
    response_model=DocumentoVersionResponse,
    status_code=status.HTTP_201_CREATED,
)
def subir_version_documento(
    id_proyecto: int,
    id_documento: int,
    archivo: UploadFile = File(...),
    db: Session = Depends(get_db),
    actor_id: Optional[int] = Depends(obtener_actor_id),
    _rag: None = Depends(requerir_rag_listo),
):
    return DocumentoService(db).subir_version(
        id_proyecto,
        id_documento,
        archivo,
        actor_id=actor_id,
    )


@router.get("/documentos/{id_documento}/descargar")
def descargar_documento(id_proyecto: int, id_documento: int, db: Session = Depends(get_db), actor_id: Optional[int] = Depends(obtener_actor_id)):
    ruta_archivo, nombre = DocumentoService(db).obtener_archivo_descarga(id_proyecto, id_documento, actor_id=actor_id)
    return FileResponse(ruta_archivo, filename=nombre, media_type=_media_type_para(nombre))


@router.delete("/documentos/{id_documento}")
def eliminar_documento(id_proyecto: int, id_documento: int, db: Session = Depends(get_db), actor_id: Optional[int] = Depends(obtener_actor_id)):
    return DocumentoService(db).eliminar_documento(id_proyecto, id_documento, actor_id=actor_id)


@router.post("/chat", response_model=ChatRespuesta)
def chat(id_proyecto: int, datos: ChatPregunta, db: Session = Depends(get_db), actor_id: Optional[int] = Depends(obtener_actor_id), _rag: None = Depends(requerir_rag_listo)):
    return DocumentoService(db).chat(id_proyecto, datos.pregunta, datos.k, actor_id=actor_id)
