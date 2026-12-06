from datetime import datetime, time, timedelta, timezone
from typing import Optional
from zoneinfo import ZoneInfo

MONTREAL_TZ = ZoneInfo("America/Toronto")
LAST_ORDER_TIME = time(20, 30)
LAST_RESERVATION_TIME = time(20, 30)


def _local_now(now: Optional[datetime] = None) -> datetime:
    if now is None:
        return datetime.now(MONTREAL_TZ)
    if now.tzinfo is None:
        return now.replace(tzinfo=MONTREAL_TZ)
    return now.astimezone(MONTREAL_TZ)


def _opening_time(day: int) -> Optional[time]:
    if day == 0:
        return None
    if day in (5, 6):
        return time(12, 0)
    return time(15, 0)


def validate_online_order(pickup_time: Optional[str] = None, now: Optional[datetime] = None) -> None:
    local_now = _local_now(now)
    opens = _opening_time(local_now.weekday())
    current_minutes = local_now.hour * 60 + local_now.minute

    if opens is None:
        raise ValueError("Le restaurant est fermé le lundi.")
    opening_minutes = opens.hour * 60 + opens.minute
    if current_minutes < opening_minutes:
        raise ValueError("Les commandes en ligne ne sont pas encore ouvertes.")
    last_order_minutes = LAST_ORDER_TIME.hour * 60 + LAST_ORDER_TIME.minute
    if current_minutes > last_order_minutes:
        raise ValueError("Les commandes en ligne sont fermées après 20 h 30.")

    if pickup_time:
        selected = time.fromisoformat(pickup_time)
        if selected < opens or selected > LAST_ORDER_TIME:
            raise ValueError("L'heure de cueillette doit être comprise entre l'ouverture et 20 h 30.")
        current_time = time(local_now.hour, local_now.minute)
        if selected < current_time:
            raise ValueError("L'heure de cueillette choisie est déjà passée.")


def validate_reservation_time(
    reservation_date: str,
    reservation_time: str,
    now: Optional[datetime] = None,
) -> datetime:
    try:
        requested = datetime.strptime(
            f"{reservation_date} {reservation_time}",
            "%Y-%m-%d %H:%M",
        ).replace(tzinfo=MONTREAL_TZ)
    except ValueError as exc:
        raise ValueError("Date ou heure invalide.") from exc

    opens = _opening_time(requested.weekday())
    requested_time = requested.time().replace(tzinfo=None)
    if opens is None:
        raise ValueError("Le restaurant est fermé le lundi.")
    if requested_time < opens or requested_time > LAST_RESERVATION_TIME:
        raise ValueError("Les réservations sont offertes de l'ouverture jusqu'à 20 h 30.")

    current = _local_now(now).astimezone(timezone.utc)
    requested_utc = requested.astimezone(timezone.utc)
    if requested_utc < current + timedelta(hours=48):
        raise ValueError("Les demandes de réservation en ligne doivent être faites au moins 48 heures à l'avance.")
    if requested_utc > current + timedelta(days=365):
        raise ValueError("Date trop éloignée.")
    return requested
