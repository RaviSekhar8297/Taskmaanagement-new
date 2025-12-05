from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from database import get_db
from models import User, Activity
from schemas import UserCreate, UserUpdate, UserResponse
from utils import hash_password, generate_empid
from routes.auth import get_current_user
from datetime import datetime

router = APIRouter(prefix="/users", tags=["Users"])

def check_admin_or_manager(current_user: User):
    if current_user.role not in ["Admin", "Manager"]:
        raise HTTPException(status_code=403, detail="Access denied")

@router.get("/", response_model=List[UserResponse])
def get_users(
    role: str = None,
    is_active: bool = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    check_admin_or_manager(current_user)
    
    query = db.query(User)
    
    if role:
        query = query.filter(User.role == role)
    if is_active is not None:
        query = query.filter(User.is_active == is_active)
    
    # Manager can only see employees reporting to them
    if current_user.role == "Manager":
        query = query.filter(
            (User.report_to_id == current_user.empid) | (User.id == current_user.id)
        )
    
    return query.order_by(User.created_at.desc()).all()

@router.get("/employees", response_model=List[UserResponse])
def get_employees(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all employees for assignment"""
    query = db.query(User).filter(User.is_active == True)
    
    if current_user.role == "Manager":
        query = query.filter(User.report_to_id == current_user.empid)
    elif current_user.role == "Employee":
        return [current_user]
    
    return query.order_by(User.name).all()

@router.get("/managers", response_model=List[UserResponse])
def get_managers(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all managers for project assignment"""
    check_admin_or_manager(current_user)
    return db.query(User).filter(
        User.role == "Manager",
        User.is_active == True
    ).order_by(User.name).all()

@router.get("/{user_id}", response_model=UserResponse)
def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Employees can only view their own profile
    if current_user.role == "Employee" and user.id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    return user

@router.post("/", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(
    user_data: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "Admin":
        raise HTTPException(status_code=403, detail="Only Admin can create users")
    
    # Check existing
    existing = db.query(User).filter(
        (User.email == user_data.email) | 
        (User.username == user_data.username) |
        (User.empid == user_data.empid)
    ).first()
    
    if existing:
        raise HTTPException(status_code=400, detail="User with this email, username or empid already exists")
    
    user = User(
        empid=user_data.empid,
        name=user_data.name,
        email=user_data.email,
        phone=user_data.phone,
        username=user_data.username,
        password=hash_password(user_data.password),
        role=user_data.role,
        sms_consent=user_data.sms_consent,
        whatsapp_consent=user_data.whatsapp_consent,
        email_consent=user_data.email_consent,
        report_to_id=user_data.report_to_id,
        image_base64=user_data.image_base64,
        created_by=current_user.id
    )
    
    db.add(user)
    db.commit()
    db.refresh(user)
    
    # Log activity
    activity = Activity(
        user_id=current_user.id,
        user_name=current_user.name,
        action="created",
        entity_type="user",
        entity_id=user.id,
        entity_name=user.name,
        details=f"Created new {user.role}: {user.name}"
    )
    db.add(activity)
    db.commit()
    
    return user

@router.put("/{user_id}", response_model=UserResponse)
def update_user(
    user_id: int,
    user_data: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Only Admin can update others, employees can only update themselves
    if current_user.role != "Admin" and current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Employees cannot change their role
    if current_user.role == "Employee" and user_data.role:
        raise HTTPException(status_code=403, detail="Cannot change role")
    
    update_data = user_data.model_dump(exclude_unset=True)
    
    if "password" in update_data and update_data["password"]:
        update_data["password"] = hash_password(update_data["password"])
    
    for key, value in update_data.items():
        if value is not None:
            setattr(user, key, value)
    
    db.commit()
    db.refresh(user)
    
    return user

@router.delete("/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "Admin":
        raise HTTPException(status_code=403, detail="Only Admin can delete users")
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Soft delete
    user.is_active = False
    db.commit()
    
    return {"message": "User deactivated successfully"}

@router.get("/{user_id}/team", response_model=List[UserResponse])
def get_user_team(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all users reporting to a specific user"""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        return []
    return db.query(User).filter(
        User.report_to_id == user.empid,
        User.is_active == True
    ).order_by(User.name).all()


