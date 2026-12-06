from datetime import datetime

import pytest

from business_hours import MONTREAL_TZ, validate_online_order, validate_reservation_time


def montreal_time(year, month, day, hour, minute):
    return datetime(year, month, day, hour, minute, tzinfo=MONTREAL_TZ)


def test_online_order_window_uses_weekday_and_weekend_opening_times():
    validate_online_order(now=montreal_time(2026, 6, 2, 15, 0))
    validate_online_order(now=montreal_time(2026, 6, 6, 12, 0))

    with pytest.raises(ValueError, match="pas encore ouvertes"):
        validate_online_order(now=montreal_time(2026, 6, 2, 14, 59))


def test_online_orders_stop_after_2030_and_mondays_are_closed():
    validate_online_order(now=montreal_time(2026, 6, 2, 20, 30))

    with pytest.raises(ValueError, match="après 20 h 30"):
        validate_online_order(now=montreal_time(2026, 6, 2, 20, 31))
    with pytest.raises(ValueError, match="fermé le lundi"):
        validate_online_order(now=montreal_time(2026, 6, 1, 16, 0))


def test_pickup_time_must_be_open_and_not_in_the_past():
    with pytest.raises(ValueError, match="déjà passée"):
        validate_online_order("15:29", now=montreal_time(2026, 6, 2, 15, 30))
    validate_online_order("20:30", now=montreal_time(2026, 6, 2, 15, 30))
    with pytest.raises(ValueError, match="20 h 30"):
        validate_online_order("20:31", now=montreal_time(2026, 6, 2, 15, 30))


def test_reservations_follow_opening_hours_and_closed_monday():
    now = montreal_time(2026, 6, 1, 12, 0)
    validate_reservation_time("2026-06-03", "15:00", now)
    validate_reservation_time("2026-06-06", "20:30", now)

    with pytest.raises(ValueError, match="fermé le lundi"):
        validate_reservation_time("2026-06-08", "18:00", now)
    with pytest.raises(ValueError, match="20 h 30"):
        validate_reservation_time("2026-06-03", "20:31", now)
