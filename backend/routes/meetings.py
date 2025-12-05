from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func, or_, and_, cast, text
from sqlalchemy.dialects.postgresql import JSONB
from typing import List
from database import get_db
from models import Meeting, User, Activity, NotificationLog
from schemas import MeetingCreate, MeetingUpdate, MeetingResponse
from routes.auth import get_current_user
from utils import generate_meeting_link
from datetime import datetime, timedelta

router = APIRouter(prefix="/meetings", tags=["Meetings"])

@router.get("/", response_model=List[MeetingResponse])
def get_meetings(
    status: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Meeting)
    
    if status:
        query = query.filter(Meeting.status == status)
    
    # Filter based on role
    if current_user.role == "Employee":
        # Employee can see meetings they are part of
        # Use text search for participants to avoid JSONB type issues
        query = query.filter(
            or_(
                Meeting.created_by == current_user.id,
                cast(Meeting.participants, JSONB).contains([{"empid": current_user.empid}])
            )
        )
    elif current_user.role == "Manager":
        # Manager can see meetings they created or are part of
        query = query.filter(
            or_(
                Meeting.created_by == current_user.id,
                cast(Meeting.participants, JSONB).contains([{"empid": current_user.empid}])
            )
        )
    
    return query.order_by(Meeting.meeting_datetime.desc()).all()

@router.get("/today")
def get_today_meetings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get meetings scheduled for today"""
    today_start = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    today_end = today_start + timedelta(days=1)
    
    query = db.query(Meeting).filter(
        Meeting.meeting_datetime >= today_start,
        Meeting.meeting_datetime < today_end
    )
    
    if current_user.role != "Admin":
        query = query.filter(
            or_(
                Meeting.created_by == current_user.id,
                cast(Meeting.participants, JSONB).contains([{"empid": current_user.empid}])
            )
        )
    
    return query.order_by(Meeting.meeting_datetime).all()

@router.get("/upcoming")
def get_upcoming_meetings(
    days: int = 7,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get meetings for the next n days"""
    try:
        now = datetime.now()
        end_date = now + timedelta(days=days)
        
        query = db.query(Meeting).filter(
            Meeting.meeting_datetime >= now,
            Meeting.meeting_datetime <= end_date
        )
        
        if current_user.role != "Admin":
            query = query.filter(
                or_(
                    Meeting.created_by == current_user.id,
                    cast(Meeting.participants, JSONB).contains([{"empid": current_user.empid}])
                )
            )
        
        return query.order_by(Meeting.meeting_datetime).all()
    except Exception as e:
        print(f"Error in get_upcoming_meetings: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error fetching upcoming meetings: {str(e)}")

@router.get("/calendar")
def get_calendar_meetings(
    month: int = None,
    year: int = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get meetings for calendar view"""
    try:
        if not month:
            month = datetime.now().month
        if not year:
            year = datetime.now().year
        
        start_date = datetime(year, month, 1)
        if month == 12:
            end_date = datetime(year + 1, 1, 1)
        else:
            end_date = datetime(year, month + 1, 1)
        
        query = db.query(Meeting).filter(
            Meeting.meeting_datetime >= start_date,
            Meeting.meeting_datetime < end_date
        )
        
        if current_user.role != "Admin":
            query = query.filter(
                or_(
                    Meeting.created_by == current_user.id,
                    cast(Meeting.participants, JSONB).contains([{"empid": current_user.empid}])
                )
            )
        
        meetings = query.order_by(Meeting.meeting_datetime).all()
        
        # Group by date
        calendar_data = {}
        for meeting in meetings:
            date_key = meeting.meeting_datetime.strftime("%Y-%m-%d")
            if date_key not in calendar_data:
                calendar_data[date_key] = []
            calendar_data[date_key].append(MeetingResponse.model_validate(meeting))
        
        return calendar_data
    except Exception as e:
        print(f"Error in get_calendar_meetings: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error fetching calendar meetings: {str(e)}")

@router.get("/{meeting_id}", response_model=MeetingResponse)
def get_meeting(
    meeting_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    meeting = db.query(Meeting).filter(Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return meeting

@router.post("/", response_model=MeetingResponse, status_code=status.HTTP_201_CREATED)
def create_meeting(
    meeting_data: MeetingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role == "Employee":
        raise HTTPException(status_code=403, detail="Employees cannot create meetings")
    
    # Generate meeting link
    meeting_link = generate_meeting_link()
    
    # Auto-add logged-in user to participants if not already included
    participants = list(meeting_data.participants or [])
    current_user_participant = {
        "empid": current_user.empid,
        "name": current_user.name,
        "role": current_user.role,
        "image_base64": current_user.image_base64
    }
    # Check if current user is already in participants
    if not any(p.get("empid") == current_user.empid for p in participants):
        participants.append(current_user_participant)
    
    meeting = Meeting(
        title=meeting_data.title,
        description=meeting_data.description,
        meeting_datetime=meeting_data.meeting_datetime,
        duration_minutes=meeting_data.duration_minutes,
        participants=participants,
        link=meeting_link,
        status="scheduled",
        created_by=current_user.id,
        created_by_name=current_user.name
    )
    
    db.add(meeting)
    db.commit()
    db.refresh(meeting)
    
    # Send notifications to participants based on consent
    send_meeting_notifications(db, meeting, current_user)
    
    # Log activity
    activity = Activity(
        user_id=current_user.id,
        user_name=current_user.name,
        action="created",
        entity_type="meeting",
        entity_id=meeting.id,
        entity_name=meeting.title,
        details=f"Created meeting: {meeting.title}"
    )
    db.add(activity)
    db.commit()
    
    return meeting

def send_meeting_notifications(db: Session, meeting: Meeting, creator: User):
    """Send notifications to meeting participants based on their consent preferences"""
    if not meeting.participants:
        return
    
    meeting_time = meeting.meeting_datetime.strftime("%B %d, %Y at %I:%M %p")
    message = f"""
You are invited to a meeting!

Title: {meeting.title}
Date & Time: {meeting_time}
Duration: {meeting.duration_minutes} minutes
Organized by: {creator.name}

Meeting Link: {meeting.link}

Description: {meeting.description or 'No description provided'}
    """
    
    for participant in meeting.participants:
        user = db.query(User).filter(User.empid == participant.get("empid")).first()
        if not user:
            continue
        
        # Check consent and create notification logs
        if user.email_consent:
            notification = NotificationLog(
                user_id=user.id,
                type="meeting",
                title=f"Meeting Invitation: {meeting.title}",
                message=message,
                channel="email"
            )
            db.add(notification)
        
        if user.sms_consent:
            sms_message = f"Meeting: {meeting.title} on {meeting_time}. Link: {meeting.link}"
            notification = NotificationLog(
                user_id=user.id,
                type="meeting",
                title=f"Meeting: {meeting.title}",
                message=sms_message,
                channel="sms"
            )
            db.add(notification)
        
        if user.whatsapp_consent:
            notification = NotificationLog(
                user_id=user.id,
                type="meeting",
                title=f"Meeting Invitation: {meeting.title}",
                message=message,
                channel="whatsapp"
            )
            db.add(notification)
        
        # Always create in-app notification
        notification = NotificationLog(
            user_id=user.id,
            type="meeting",
            title=f"Meeting Invitation: {meeting.title}",
            message=message,
            channel="in-app"
        )
        db.add(notification)
    
    db.commit()

@router.put("/{meeting_id}", response_model=MeetingResponse)
def update_meeting(
    meeting_id: int,
    meeting_data: MeetingUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    meeting = db.query(Meeting).filter(Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    
    # Only creator or admin can update
    if current_user.role != "Admin" and meeting.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    update_data = meeting_data.model_dump(exclude_unset=True)
    
    for key, value in update_data.items():
        if value is not None:
            setattr(meeting, key, value)
    
    db.commit()
    db.refresh(meeting)
    
    return meeting

@router.post("/{meeting_id}/participants")
def add_participant(
    meeting_id: int,
    empid: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    meeting = db.query(Meeting).filter(Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    
    user = db.query(User).filter(User.empid == empid).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    participants = list(meeting.participants) if meeting.participants else []
    
    # Check if already participant
    if any(p.get("empid") == empid for p in participants):
        raise HTTPException(status_code=400, detail="User already a participant")
    
    participants.append({
        "empid": user.empid,
        "name": user.name,
        "image_base64": user.image_base64
    })
    
    meeting.participants = participants
    db.commit()
    
    return {"message": "Participant added", "participants": participants}

@router.delete("/{meeting_id}/participants/{empid}")
def remove_participant(
    meeting_id: int,
    empid: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    meeting = db.query(Meeting).filter(Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    
    participants = [p for p in meeting.participants if p.get("empid") != empid]
    meeting.participants = participants
    db.commit()
    
    return {"message": "Participant removed", "participants": participants}

@router.delete("/{meeting_id}")
def delete_meeting(
    meeting_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    meeting = db.query(Meeting).filter(Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    
    # Only creator or admin can delete
    if current_user.role != "Admin" and meeting.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    db.delete(meeting)
    db.commit()
    
    return {"message": "Meeting deleted successfully"}


