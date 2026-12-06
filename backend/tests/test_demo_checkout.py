from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

from fastapi.testclient import TestClient

import server


class FakeQuery:
    def __init__(self, database, table):
        self.database = database
        self.table_name = table
        self.filters = []
        self.operation = "select"
        self.values = None

    def select(self, fields):
        return self

    def insert(self, values):
        self.operation, self.values = "insert", values
        return self

    def update(self, values):
        self.operation, self.values = "update", values
        return self

    def eq(self, field, value):
        self.filters.append(lambda row: row.get(field) == value)
        return self

    def gt(self, field, value):
        self.filters.append(lambda row: row[field] > value)
        return self

    def in_(self, field, values):
        self.filters.append(lambda row: row[field] in values)
        return self

    def limit(self, count):
        return self

    def execute(self):
        rows = self.database[self.table_name]
        if self.operation == "insert":
            inserted = self.values if isinstance(self.values, list) else [self.values]
            rows.extend(dict(value) for value in inserted)
            return SimpleNamespace(data=[dict(value) for value in inserted])
        selected = [row for row in rows if all(check(row) for check in self.filters)]
        if self.operation == "update":
            for row in selected:
                row.update(self.values)
        return SimpleNamespace(data=[dict(row) for row in selected])


def test_order_taxes_use_decimal_half_up_rounding(monkeypatch):
    db = {
        "menu_items": [{"id": "item-id", "slug": "dish", "name": "Dish", "price": 24.75}],
        "orders": [],
        "order_items": [],
    }
    monkeypatch.setattr(server, "sb", SimpleNamespace(table=lambda table: FakeQuery(db, table)))
    monkeypatch.setattr(server, "validate_online_order", lambda pickup_time: None)
    response = TestClient(server.app).post("/api/orders", json={
        "items": [{"id": "dish", "qty": 2}], "name": "Test User", "phone": "5145551234",
        "location": next(iter(server.LOCATION_NAMES)), "payment_method": "card",
    })
    assert response.status_code == 200
    order = response.json()["order"]
    assert (order["subtotal"], order["tps"], order["tvq"], order["total"]) == (49.5, 2.48, 4.94, 56.92)


def test_demo_checkout_cannot_confirm_cancelled_or_expired_orders(monkeypatch):
    now = datetime.now(timezone.utc)
    order = {
        "id": "order-id", "order_number": "CG-ABC123", "payment_method": "card",
        "payment_status": "pending", "status": "pending", "stripe_session_id": None,
        "created_at": now.isoformat(),
    }
    db = {"orders": [order]}
    monkeypatch.setattr(server, "sb", SimpleNamespace(table=lambda table: FakeQuery(db, table)))
    client = TestClient(server.app)
    payload = {"order_number": "CG-ABC123", "card_number": "123", "origin_url": "http://localhost:3000"}

    assert client.post("/api/payments/demo-checkout", json=payload).status_code == 400
    assert order["stripe_session_id"] is None

    payload["card_number"] = "4242424242424242"
    response = client.post("/api/payments/demo-checkout", json=payload)
    assert response.status_code == 200
    session = response.json()["session_id"]
    order["status"] = "cancelled"
    assert client.get(f"/api/payments/status/{session}").status_code == 400
    assert order["payment_status"] == "pending"
    assert client.post("/api/payments/demo-checkout", json=payload).status_code == 400

    order["status"] = "pending"
    order["created_at"] = (now - timedelta(minutes=31)).isoformat()
    assert client.get(f"/api/payments/status/{session}").status_code == 400
    assert client.post("/api/payments/demo-checkout", json=payload).status_code == 400
    assert order["payment_status"] == "pending"

    order["created_at"] = now.isoformat()
    response = client.get(f"/api/payments/status/{session}")
    assert response.status_code == 200
    assert response.json()["payment_status"] == "paid"
    assert client.get(f"/api/payments/status/{session}").status_code == 200
