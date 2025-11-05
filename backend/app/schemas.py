from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional
from .models import EventStatus, SwapRequestStatus

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class EventCreate(BaseModel):
    title: str
    start_time: datetime
    end_time: datetime
    status: EventStatus = EventStatus.BUSY

class EventUpdate(BaseModel):
    title: Optional[str] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    status: Optional[EventStatus] = None

class EventResponse(BaseModel):
    id: int
    title: str
    start_time: datetime
    end_time: datetime
    status: EventStatus
    user_id: int

    class Config:
        from_attributes = True

class SwappableSlotResponse(BaseModel):
    id: int
    title: str
    start_time: datetime
    end_time: datetime
    owner_name: str
    owner_id: int

    class Config:
        from_attributes = True

class SwapRequestCreate(BaseModel):
    my_slot_id: int
    their_slot_id: int

class UserBasicResponse(BaseModel):
    id: int
    name: str
    email: str

    class Config:
        from_attributes = True

class SwapRequestResponse(BaseModel):
    id: int
    my_slot_id: int
    their_slot_id: int
    requester_id: int
    requestee_id: int
    status: SwapRequestStatus
    created_at: datetime
    my_slot: EventResponse
    their_slot: EventResponse
    requester: Optional[UserBasicResponse] = None
    requestee: Optional[UserBasicResponse] = None

    class Config:
        from_attributes = True

class SwapResponse(BaseModel):
    accepted: bool

