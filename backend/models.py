import uuid
from sqlalchemy import Column, String, Integer, Float, Boolean, Text, ForeignKey
from sqlalchemy.orm import DeclarativeBase, relationship


def generate_uuid():
    return str(uuid.uuid4())


class Base(DeclarativeBase):
    pass


class MenuCategory(Base):
    __tablename__ = 'menu_categories'
    id = Column(String(36), primary_key=True, default=generate_uuid)
    slug = Column(String(50), unique=True, nullable=False, index=True)
    name = Column(String(120), nullable=False)
    description = Column(Text)
    image = Column(Text)
    sort_order = Column(Integer, default=0)
    items = relationship('MenuItem', back_populates='category', cascade='all, delete-orphan', order_by='MenuItem.sort_order')


class MenuItem(Base):
    __tablename__ = 'menu_items'
    id = Column(String(36), primary_key=True, default=generate_uuid)
    category_id = Column(String(36), ForeignKey('menu_categories.id', ondelete='CASCADE'), index=True)
    slug = Column(String(60), unique=True, nullable=False, index=True)
    name = Column(String(160), nullable=False)
    description = Column(Text)
    price = Column(Float, nullable=False)
    image = Column(Text)
    popular = Column(Boolean, default=False)
    sort_order = Column(Integer, default=0)
    category = relationship('MenuCategory', back_populates='items')


class Promo(Base):
    __tablename__ = 'promos'
    id = Column(String(36), primary_key=True, default=generate_uuid)
    slug = Column(String(60), unique=True, nullable=False, index=True)
    title = Column(String(160), nullable=False)
    description = Column(Text)
    image = Column(Text)
    tag = Column(String(60))


class Location(Base):
    __tablename__ = 'locations'
    id = Column(String(36), primary_key=True, default=generate_uuid)
    slug = Column(String(60), unique=True, nullable=False, index=True)
    city = Column(String(120), nullable=False)
    address = Column(String(255))
    phone = Column(String(30))
    hours = Column(String(60))


class Order(Base):
    __tablename__ = 'orders'
    id = Column(String(36), primary_key=True, default=generate_uuid)
    order_number = Column(String(20), unique=True, nullable=False, index=True)
    name = Column(String(80), nullable=False)
    phone = Column(String(20), nullable=False)
    email = Column(String(120))
    location = Column(String(120), nullable=False)
    pickup_time = Column(String(10))
    notes = Column(Text)
    subtotal = Column(Float, nullable=False)
    tps = Column(Float, nullable=False)
    tvq = Column(Float, nullable=False)
    total = Column(Float, nullable=False)
    payment_method = Column(String(20), default='pickup')
    payment_status = Column(String(20), default='pending', index=True)
    stripe_session_id = Column(String(80))
    status = Column(String(20), default='reçue')
    created_at = Column(String(40), nullable=False)
    items = relationship('OrderItem', back_populates='order', cascade='all, delete-orphan')


class OrderItem(Base):
    __tablename__ = 'order_items'
    id = Column(String(36), primary_key=True, default=generate_uuid)
    order_id = Column(String(36), ForeignKey('orders.id', ondelete='CASCADE'), index=True)
    item_slug = Column(String(60), nullable=False)
    name = Column(String(160), nullable=False)
    price = Column(Float, nullable=False)
    qty = Column(Integer, nullable=False)
    line_total = Column(Float, nullable=False)
    order = relationship('Order', back_populates='items')


class Reservation(Base):
    __tablename__ = 'reservations'
    id = Column(String(36), primary_key=True, default=generate_uuid)
    confirmation = Column(String(20), unique=True, nullable=False, index=True)
    name = Column(String(80), nullable=False)
    phone = Column(String(20), nullable=False)
    email = Column(String(120))
    location = Column(String(120), nullable=False)
    date = Column(String(10), nullable=False)
    time = Column(String(5), nullable=False)
    guests = Column(Integer, nullable=False)
    notes = Column(Text)
    status = Column(String(20), default='en attente')
    created_at = Column(String(40), nullable=False)


class ClubMember(Base):
    __tablename__ = 'club_members'
    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(80), nullable=False)
    email = Column(String(120), unique=True, nullable=False, index=True)
    created_at = Column(String(40), nullable=False)
