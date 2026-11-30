from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel


class AlertaOperativa(BaseModel):
    tipo: str
    texto: str
    cantidad: int
    accion: str


class InicioResumenResponse(BaseModel):
    consultas_ia_hoy: int
    proyectos_activos: int
    documentos_totales: int
    alertas: List[AlertaOperativa]


class AlertaDetalleItem(BaseModel):
    id: int
    titulo: str
    subtitulo: Optional[str] = None
    fecha: Optional[datetime] = None


class AlertaDetalleResponse(BaseModel):
    tipo: str
    items: List[AlertaDetalleItem]
