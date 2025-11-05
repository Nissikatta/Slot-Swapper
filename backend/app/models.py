from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Enum as SQLEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from enum import Enum as PyEnum
from .database import Base

class EventStatus(PyEnum):
    BUSY = "BUSY"
    SWAPPABLE = "SWAPPABLE"
    SWAP_PENDING = "SWAP_PENDING"

class SwapRequestStatus(PyEnum):
    PENDING = "PENDING"
    ACCEPTED = "ACCEPTED"
    REJECTED = "REJECTED"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    events = relationship("Event", back_populates="owner", cascade="all, delete-orphan")
    sent_swap_requests = relationship("SwapRequest", foreign_keys="SwapRequest.requester_id", back_populates="requester")
    received_swap_requests = relationship("SwapRequest", foreign_keys="SwapRequest.requestee_id", back_populates="requestee")

class Event(Base):
    __tablename__ = "events"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    start_time = Column(DateTime, nullable=False)
    end_time = Column(DateTime, nullable=False)
    status = Column(SQLEnum(EventStatus), default=EventStatus.BUSY, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    owner = relationship("User", back_populates="events")
    my_swap_requests = relationship("SwapRequest", foreign_keys="SwapRequest.my_slot_id", back_populates="my_slot")
    their_swap_requests = relationship("SwapRequest", foreign_keys="SwapRequest.their_slot_id", back_populates="their_slot")

class SwapRequest(Base):
    __tablename__ = "swap_requests"

    id = Column(Integer, primary_key=True, index=True)
    my_slot_id = Column(Integer, ForeignKey("events.id"), nullable=False)
    their_slot_id = Column(Integer, ForeignKey("events.id"), nullable=False)
    requester_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    requestee_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    status = Column(SQLEnum(SwapRequestStatus), default=SwapRequestStatus.PENDING, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    requester = relationship("User", foreign_keys=[requester_id], back_populates="sent_swap_requests")
    requestee = relationship("User", foreign_keys=[requestee_id], back_populates="received_swap_requests")
    my_slot = relationship("Event", foreign_keys=[my_slot_id], back_populates="my_swap_requests")
    their_slot = relationship("Event", foreign_keys=[their_slot_id], back_populates="their_swap_requests")

