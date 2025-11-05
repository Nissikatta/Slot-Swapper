from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from ..models import User, Event, SwapRequest, SwapRequestStatus, EventStatus
from ..schemas import EventCreate, EventUpdate, EventResponse
from ..auth import get_current_user

router = APIRouter(prefix="/api/events", tags=["events"])

@router.post("", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def create_event(event: EventCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Ensure datetime is naive (no timezone) - treat as absolute time
    # If datetime has timezone info, convert to naive by using UTC time but removing timezone
    from datetime import datetime
    start_time = event.start_time
    end_time = event.end_time
    
    # If timezone-aware, convert to naive UTC
    if start_time.tzinfo is not None:
        start_time = start_time.replace(tzinfo=None)
    if end_time.tzinfo is not None:
        end_time = end_time.replace(tzinfo=None)
    
    db_event = Event(
        title=event.title,
        start_time=start_time,
        end_time=end_time,
        status=event.status,
        user_id=current_user.id
    )
    db.add(db_event)
    db.commit()
    db.refresh(db_event)
    return db_event

@router.get("", response_model=List[EventResponse])
def get_events(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    events = db.query(Event).filter(Event.user_id == current_user.id).all()
    return events

@router.get("/{event_id}", response_model=EventResponse)
def get_event(event_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    event = db.query(Event).filter(Event.id == event_id, Event.user_id == current_user.id).first()
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")
    return event

@router.put("/{event_id}", response_model=EventResponse)
def update_event(event_id: int, event_update: EventUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    event = db.query(Event).filter(Event.id == event_id, Event.user_id == current_user.id).first()
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")
    
    update_data = event_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(event, field, value)
    
    db.commit()
    db.refresh(event)
    return event

@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(event_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    event = db.query(Event).filter(Event.id == event_id, Event.user_id == current_user.id).first()
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")
    
    try:
        # Find all swap requests involving this event (any status)
        all_swap_requests = db.query(SwapRequest).filter(
            (SwapRequest.my_slot_id == event_id) | (SwapRequest.their_slot_id == event_id)
        ).all()
        
        # Handle pending swap requests first
        for swap_request in all_swap_requests:
            if swap_request.status == SwapRequestStatus.PENDING:
                # Cancel pending swap requests
                swap_request.status = SwapRequestStatus.REJECTED
                
                # Get the other slot involved in the swap
                other_slot_id = swap_request.their_slot_id if swap_request.my_slot_id == event_id else swap_request.my_slot_id
                other_slot = db.query(Event).filter(Event.id == other_slot_id).first()
                
                # Reset the other slot's status back to SWAPPABLE if it was SWAP_PENDING
                if other_slot and other_slot.status == EventStatus.SWAP_PENDING:
                    other_slot.status = EventStatus.SWAPPABLE
        
        # Delete all swap requests involving this event
        for swap_request in all_swap_requests:
            db.delete(swap_request)
        
        # Commit swap request changes before deleting event
        if all_swap_requests:
            db.flush()  # Flush to ensure swap requests are deleted before event deletion
        
        # Now delete the event
        db.delete(event)
        db.commit()
        return None
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot delete event: {str(e)}"
        )

