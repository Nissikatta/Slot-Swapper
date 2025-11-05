from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from typing import List
from ..database import get_db
from ..models import User, Event, SwapRequest, EventStatus, SwapRequestStatus
from ..schemas import SwapRequestCreate, SwapRequestResponse, SwapResponse, SwappableSlotResponse
from ..auth import get_current_user

router = APIRouter(prefix="/api", tags=["swaps"])

@router.get("/swappable-slots", response_model=List[SwappableSlotResponse])
def get_swappable_slots(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Get all slots from other users that are marked as SWAPPABLE
    slots = db.query(Event, User.name).join(User, Event.user_id == User.id).filter(
        Event.status == EventStatus.SWAPPABLE,
        Event.user_id != current_user.id
    ).all()
    
    return [
        SwappableSlotResponse(
            id=event.id,
            title=event.title,
            start_time=event.start_time,
            end_time=event.end_time,
            owner_name=owner_name,
            owner_id=event.user_id
        )
        for event, owner_name in slots
    ]

@router.post("/swap-request", response_model=SwapRequestResponse, status_code=status.HTTP_201_CREATED)
def create_swap_request(swap_request: SwapRequestCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Verify both slots exist
    my_slot = db.query(Event).filter(Event.id == swap_request.my_slot_id).first()
    their_slot = db.query(Event).filter(Event.id == swap_request.their_slot_id).first()
    
    if not my_slot or not their_slot:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="One or both slots not found")
    
    # Verify my_slot belongs to current user
    if my_slot.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only offer your own slots")
    
    # Verify their_slot doesn't belong to current user
    if their_slot.user_id == current_user.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot swap with yourself")
    
    # Verify both slots are SWAPPABLE
    if my_slot.status != EventStatus.SWAPPABLE:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Your slot is not swappable")
    
    if their_slot.status != EventStatus.SWAPPABLE:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="The requested slot is not swappable")
    
    # Create swap request
    db_swap_request = SwapRequest(
        my_slot_id=swap_request.my_slot_id,
        their_slot_id=swap_request.their_slot_id,
        requester_id=current_user.id,
        requestee_id=their_slot.user_id,
        status=SwapRequestStatus.PENDING
    )
    db.add(db_swap_request)
    
    # Update both slots to SWAP_PENDING
    my_slot.status = EventStatus.SWAP_PENDING
    their_slot.status = EventStatus.SWAP_PENDING
    
    db.commit()
    db.refresh(db_swap_request)
    # Reload with relationships
    db_swap_request = db.query(SwapRequest).options(
        joinedload(SwapRequest.my_slot),
        joinedload(SwapRequest.their_slot),
        joinedload(SwapRequest.requester)
    ).filter(SwapRequest.id == db_swap_request.id).first()
    return db_swap_request

@router.post("/swap-response/{request_id}", response_model=SwapRequestResponse)
def respond_to_swap_request(request_id: int, response: SwapResponse, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    swap_request = db.query(SwapRequest).filter(SwapRequest.id == request_id).first()
    
    if not swap_request:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Swap request not found")
    
    # Verify current user is the requestee
    if swap_request.requestee_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only respond to requests sent to you")
    
    # Verify request is still pending
    if swap_request.status != SwapRequestStatus.PENDING:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Swap request is no longer pending")
    
    my_slot = db.query(Event).filter(Event.id == swap_request.my_slot_id).first()
    their_slot = db.query(Event).filter(Event.id == swap_request.their_slot_id).first()
    
    if response.accepted:
        # Accept the swap
        swap_request.status = SwapRequestStatus.ACCEPTED
        
        # Swap the owners of the slots
        my_slot.user_id, their_slot.user_id = their_slot.user_id, my_slot.user_id
        
        # Set both slots back to BUSY
        my_slot.status = EventStatus.BUSY
        their_slot.status = EventStatus.BUSY
    else:
        # Reject the swap
        swap_request.status = SwapRequestStatus.REJECTED
        
        # Set both slots back to SWAPPABLE
        my_slot.status = EventStatus.SWAPPABLE
        their_slot.status = EventStatus.SWAPPABLE
    
    db.commit()
    db.refresh(swap_request)
    # Reload with relationships
    swap_request = db.query(SwapRequest).options(
        joinedload(SwapRequest.my_slot),
        joinedload(SwapRequest.their_slot),
        joinedload(SwapRequest.requester)
    ).filter(SwapRequest.id == swap_request.id).first()
    return swap_request

@router.get("/swap-requests/incoming", response_model=List[SwapRequestResponse])
def get_incoming_swap_requests(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    requests = db.query(SwapRequest).options(
        joinedload(SwapRequest.my_slot),
        joinedload(SwapRequest.their_slot),
        joinedload(SwapRequest.requester)
    ).filter(SwapRequest.requestee_id == current_user.id).all()
    return requests

@router.get("/swap-requests/outgoing", response_model=List[SwapRequestResponse])
def get_outgoing_swap_requests(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    requests = db.query(SwapRequest).options(
        joinedload(SwapRequest.my_slot),
        joinedload(SwapRequest.their_slot),
        joinedload(SwapRequest.requester),
        joinedload(SwapRequest.requestee)
    ).filter(SwapRequest.requester_id == current_user.id).all()
    return requests

