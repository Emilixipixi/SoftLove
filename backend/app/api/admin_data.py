"""Panel admin: QR, códigos, enlaces y datos de un evento (requiere iniciar sesión)."""

import logging
import uuid

from fastapi import APIRouter, Response

from app.api.admin import ADMIN_ERRORS
from app.api.deps import SessionDep
from app.core.auth import AdminDep
from app.schemas.admin import AdminStatsOut, CodeOut, DeleteDataOut, DeleteDataRequest, LiveLinkOut
from app.schemas.public import QuestionStatsOut
from app.services.admin import service
from app.services.duo.service import count_completed_duos
from app.services.events import join_url
from app.services.live.updates import push_snapshot, stats_payload
from app.services.qr.service import qr_png, qr_svg
from app.services.stats.service import effective_threshold, question_stats

log = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/admin", tags=["admin"])


@router.post("/events/{event_id}/live-link", response_model=LiveLinkOut, responses=ADMIN_ERRORS)
async def regenerate_live_link(
    event_id: uuid.UUID, admin: AdminDep, session: SessionDep
) -> LiveLinkOut:
    url = await service.new_live_link(session, await service.get_event(session, event_id))
    log.info("Panel: enlace de Live regenerado en el evento %s", event_id)
    return LiveLinkOut(live_url=url)


@router.post("/events/{event_id}/code", response_model=CodeOut, responses=ADMIN_ERRORS)
async def regenerate_code(event_id: uuid.UUID, admin: AdminDep, session: SessionDep) -> CodeOut:
    event = await service.regenerate_code(session, await service.get_event(session, event_id))
    log.info("Panel: código regenerado en el evento %s", event.id)
    await push_snapshot(event.id)
    return CodeOut(code=event.code, join_url=join_url(event))


@router.get(
    "/events/{event_id}/qr.png",
    response_class=Response,
    responses={200: {"content": {"image/png": {}}}, **ADMIN_ERRORS},
)
async def download_qr_png(event_id: uuid.UUID, admin: AdminDep, session: SessionDep) -> Response:
    event = await service.get_event(session, event_id)
    return Response(
        qr_png(join_url(event)),
        media_type="image/png",
        headers={
            "Cache-Control": "no-store",
            "Content-Disposition": f'attachment; filename="softlove-{event.code}.png"',
        },
    )


@router.get(
    "/events/{event_id}/qr.svg",
    response_class=Response,
    responses={200: {"content": {"image/svg+xml": {}}}, **ADMIN_ERRORS},
)
async def download_qr_svg(event_id: uuid.UUID, admin: AdminDep, session: SessionDep) -> Response:
    event = await service.get_event(session, event_id)
    return Response(
        qr_svg(join_url(event)),
        media_type="image/svg+xml",
        headers={
            "Cache-Control": "no-store",
            "Content-Disposition": f'attachment; filename="softlove-{event.code}.svg"',
        },
    )


@router.get("/events/{event_id}/stats", response_model=AdminStatsOut, responses=ADMIN_ERRORS)
async def event_stats(event_id: uuid.UUID, admin: AdminDep, session: SessionDep) -> AdminStatsOut:
    event = await service.get_event(session, event_id)
    c = await service.counts(session, event)
    return AdminStatsOut(
        demo_mode=event.demo_mode,
        threshold=effective_threshold(event),
        participants=c.participants,
        completed_attempts=c.completed_attempts,
        real_participants=c.real_participants,
        duos_completed=await count_completed_duos(session, event.id),
        questions=[
            QuestionStatsOut.model_validate(q)
            for q in stats_payload(await question_stats(session, event))
        ],
    )


@router.post("/events/{event_id}/delete-data", response_model=DeleteDataOut, responses=ADMIN_ERRORS)
async def delete_data(
    event_id: uuid.UUID, body: DeleteDataRequest, admin: AdminDep, session: SessionDep
) -> DeleteDataOut:
    event = await service.get_event(session, event_id)
    deleted = await service.delete_event_data(session, event, body.confirm_code)
    log.info("Panel: datos del evento %s borrados (%s participantes)", event.id, deleted)
    await push_snapshot(event.id)
    return DeleteDataOut(participants_deleted=deleted)
