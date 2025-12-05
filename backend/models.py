from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, Date, Numeric, ForeignKey, CheckConstraint, Index
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    empid = Column(String(20), unique=True, nullable=False, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(120), unique=True, nullable=False)
    phone = Column(String(15))
    sms_consent = Column(Boolean, default=False)
    whatsapp_consent = Column(Boolean, default=False)
    email_consent = Column(Boolean, default=False)
    username = Column(String(50), unique=True, nullable=False)
    password = Column(Text, nullable=False)
    is_active = Column(Boolean, default=True)
    role = Column(String(20), nullable=False)
    image_base64 = Column(Text)
    report_to_id = Column(String(20), ForeignKey('users.empid'), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    created_by = Column(Integer, ForeignKey('users.id'), nullable=True)
    
    __table_args__ = (
        CheckConstraint(role.in_(['Admin', 'Manager', 'Employee']), name='check_role'),
    )

class AuthToken(Base):
    __tablename__ = "auth_tokens"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'))
    token = Column(Text, unique=True, nullable=False)
    device_info = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    expires_at = Column(DateTime, nullable=False)
    is_active = Column(Boolean, default=True)
    last_used_at = Column(DateTime, default=datetime.utcnow)

class Project(Base):
    __tablename__ = "projects"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(300), nullable=False)
    description = Column(Text)
    start_date = Column(Date)
    end_date = Column(Date)
    estimated_days = Column(Integer)
    progress_percent = Column(Integer, default=0)
    status = Column(String(20), default='planning')
    priority = Column(String(20), default='medium')
    created_by = Column(Integer, ForeignKey('users.id'), nullable=True)
    created_by_name = Column(String(100))
    created_at = Column(DateTime, default=datetime.utcnow)
    project_head_id = Column(Integer, ForeignKey('users.id'), nullable=True)
    project_head_name = Column(String(100))
    teams = Column(JSONB, default=lambda: [])
    project_cost = Column(Numeric(20, 2), default=0)
    
    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        if self.teams is None:
            self.teams = []
    
    __table_args__ = (
        CheckConstraint('progress_percent >= 0 AND progress_percent <= 100', name='check_progress'),
    )

class Task(Base):
    __tablename__ = "tasks"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey('projects.id'), nullable=True)
    title = Column(String(300), nullable=False)
    description = Column(Text)
    status = Column(String(20), default='todo')
    priority = Column(String(10), default='medium')
    assigned_by_id = Column(Integer, ForeignKey('users.id'))
    assigned_by_name = Column(String(100))
    assigned_to_id = Column(Integer, ForeignKey('users.id'))
    assigned_to_name = Column(String(100))
    assigned_to_ids = Column(JSONB, default=lambda: [])
    start_date = Column(Date)
    due_date = Column(Date)
    estimated_days = Column(Integer)
    actual_days = Column(Integer)
    percent_complete = Column(Integer, default=0)
    remarks = Column(JSONB, default=lambda: [])
    
    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        if self.assigned_to_ids is None:
            self.assigned_to_ids = []
        if self.remarks is None:
            self.remarks = []
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    __table_args__ = (
        CheckConstraint('percent_complete >= 0 AND percent_complete <= 100', name='check_task_progress'),
        Index('idx_tasks_status', 'status'),
        Index('idx_tasks_project', 'project_id'),
    )

class Subtask(Base):
    __tablename__ = "subtasks"
    
    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey('tasks.id', ondelete='CASCADE'))
    title = Column(String(300), nullable=False)
    is_completed = Column(Boolean, default=False)
    assigned_to_id = Column(Integer, ForeignKey('users.id'))
    assigned_to_name = Column(String(100))
    created_at = Column(DateTime, default=datetime.utcnow)

class Comment(Base):
    __tablename__ = "comments"
    
    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey('tasks.id', ondelete='CASCADE'))
    author_id = Column(Integer, ForeignKey('users.id'))
    author_name = Column(String(100))
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class Attachment(Base):
    __tablename__ = "attachments"
    
    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey('tasks.id', ondelete='CASCADE'))
    file_url = Column(Text, nullable=False)
    file_name = Column(String(300))
    uploaded_by = Column(Integer, ForeignKey('users.id'))
    uploaded_by_name = Column(String(100))
    uploaded_at = Column(DateTime, default=datetime.utcnow)

class TaskRating(Base):
    __tablename__ = "task_ratings"
    
    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey('tasks.id', ondelete='CASCADE'))
    rater_id = Column(Integer, ForeignKey('users.id'))
    rater_name = Column(String(100))
    ratee_id = Column(Integer, ForeignKey('users.id'))
    ratee_name = Column(String(100))
    score = Column(Integer)
    comments = Column(Text)
    rated_at = Column(DateTime, default=datetime.utcnow)
    
    __table_args__ = (
        CheckConstraint('score >= 1 AND score <= 5', name='check_score'),
    )

class Meeting(Base):
    __tablename__ = "meetings"
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(300), nullable=False)
    description = Column(Text)
    meeting_datetime = Column(DateTime, nullable=False)
    duration_minutes = Column(Integer, default=60)
    participants = Column(JSONB, default=lambda: [])
    link = Column(Text)
    status = Column(String(20), default='scheduled')
    created_by = Column(Integer, ForeignKey('users.id'), nullable=True)
    created_by_name = Column(String(100))
    created_at = Column(DateTime, default=datetime.utcnow)
    
    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        if self.participants is None:
            self.participants = []

class Issue(Base):
    __tablename__ = "issues"
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(300), nullable=False)
    description = Column(Text)
    status = Column(String(20), default='open')
    priority = Column(String(20), default='medium')
    project_id = Column(Integer, ForeignKey('projects.id'), nullable=True)
    task_id = Column(Integer, ForeignKey('tasks.id'), nullable=True)
    raised_by = Column(Integer, ForeignKey('users.id'))
    raised_by_name = Column(String(100))
    assigned_to = Column(Integer, ForeignKey('users.id'), nullable=True)
    assigned_to_name = Column(String(100))
    resolved_at = Column(DateTime, nullable=True)
    resolution_notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class TaskTimer(Base):
    __tablename__ = "task_timers"
    
    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey('tasks.id', ondelete='CASCADE'))
    user_id = Column(Integer, ForeignKey('users.id'))
    start_time = Column(DateTime, nullable=False)
    end_time = Column(DateTime, nullable=True)
    duration_seconds = Column(Integer, default=0)
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

class NotificationLog(Base):
    __tablename__ = "notifications_log"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey('users.id'))
    type = Column(String(30))
    title = Column(String(300))
    message = Column(Text)
    channel = Column(String(15))
    sent_at = Column(DateTime, default=datetime.utcnow)
    is_read = Column(Boolean, default=False)

class AuditLog(Base):
    __tablename__ = "audit_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey('users.id'))
    action = Column(String(100), nullable=False)
    target_type = Column(String(30))
    target_id = Column(Integer)
    details = Column(JSONB)
    ip_address = Column(String(45))
    created_at = Column(DateTime, default=datetime.utcnow)

class Activity(Base):
    __tablename__ = "activities"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey('users.id'))
    user_name = Column(String(100))
    action = Column(String(100), nullable=False)
    entity_type = Column(String(30))
    entity_id = Column(Integer)
    entity_name = Column(String(300))
    details = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)





