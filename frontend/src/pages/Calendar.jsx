import { useState, useEffect } from 'react';
import { 
  FiClock, FiVideo, FiCalendar
} from 'react-icons/fi';
import { meetingsAPI } from '../services/api';
import toast from 'react-hot-toast';
import './Calendar.css';

const Calendar = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [calendarData, setCalendarData] = useState({});
  const [upcomingMeetings, setUpcomingMeetings] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCalendarData();
    fetchUpcoming();
  }, [currentDate]);

  const fetchCalendarData = async () => {
    try {
      const month = currentDate.getMonth() + 1;
      const year = currentDate.getFullYear();
      const response = await meetingsAPI.getCalendar(month, year);
      setCalendarData(response.data);
    } catch (error) {
      console.error('Error fetching calendar:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUpcoming = async () => {
    try {
      const response = await meetingsAPI.getUpcoming(7);
      setUpcomingMeetings(response.data);
    } catch (error) {
      console.error('Error fetching upcoming:', error);
    }
  };

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDay = firstDay.getDay();
    
    return { daysInMonth, startingDay };
  };

  const navigateMonth = (direction) => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + direction, 1));
  };

  const isToday = (day) => {
    const today = new Date();
    return (
      day === today.getDate() &&
      currentDate.getMonth() === today.getMonth() &&
      currentDate.getFullYear() === today.getFullYear()
    );
  };

  const getDateKey = (day) => {
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0');
    const dayStr = String(day).padStart(2, '0');
    return `${year}-${month}-${dayStr}`;
  };

  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Get next 7 days from today
  const getNext7Days = () => {
    const days = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      days.push(date);
    }
    return days;
  };

  // Time slots from 8 AM to 8 PM
  const timeSlots = Array.from({ length: 13 }, (_, i) => {
    const hour = i + 8;
    return `${hour.toString().padStart(2, '0')}:00`;
  });

  const getDateKeyFromDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const getMeetingsForDate = (date) => {
    const dateKey = getDateKeyFromDate(date);
    return upcomingMeetings.filter(meeting => {
      const meetingDate = new Date(meeting.meeting_datetime);
      return getDateKeyFromDate(meetingDate) === dateKey;
    });
  };

  const next7Days = getNext7Days();
  const hasAnyMeetings = next7Days.some((date) => getMeetingsForDate(date).length > 0);

  const { daysInMonth, startingDay } = getDaysInMonth(currentDate);
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const fullDayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  const renderCalendarDays = () => {
    const days = [];
    
    // Empty cells for days before the first of the month
    for (let i = 0; i < startingDay; i++) {
      days.push(<div key={`empty-${i}`} className="calendar-day empty"></div>);
    }
    
    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = getDateKey(day);
      const dayMeetings = calendarData[dateKey] || [];
      const hasEvents = dayMeetings.length > 0;
      
      days.push(
        <div
          key={day}
          className={`calendar-day ${isToday(day) ? 'today' : ''} ${hasEvents ? 'has-events' : ''} ${selectedDate === dateKey ? 'selected' : ''}`}
          onClick={() => setSelectedDate(dateKey)}
        >
          <span className="day-number">{day}</span>
          {hasEvents && (
            <div className="event-dots">
              {dayMeetings.slice(0, 3).map((_, i) => (
                <span key={i} className="event-dot"></span>
              ))}
            </div>
          )}
        </div>
      );
    }
    
    return days;
  };

  const selectedMeetings = selectedDate ? (calendarData[selectedDate] || []) : [];

  return (
    <div className="calendar-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Calendar</h1>
          <p className="page-subtitle">View your scheduled meetings</p>
        </div>
      </div>

      {/* 7-Day Timeline View */}
      <div className="week-timeline-section">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <FiCalendar /> Next 7 Days Schedule
            </h3>
          </div>
          
          <div className="week-timeline">
            <div className="timeline-header">
              <div className="time-column"></div>
              {next7Days.map((date, index) => (
                <div 
                  key={index} 
                  className={`day-column-header ${index === 0 ? 'today' : ''}`}
                >
                  <span className="day-name">{fullDayNames[date.getDay()]}</span>
                  <span className="day-date">{date.getDate()}</span>
                  <span className="month-name">{monthNames[date.getMonth()]}</span>
                </div>
              ))}
            </div>
            
            {!hasAnyMeetings ? (
              <div className="no-schedule">No schedule created</div>
            ) : (
              <div className="timeline-body">
                {(() => {
                  // Get all unique meeting times from the next 7 days
                  const allMeetingTimes = new Set();
                  next7Days.forEach(date => {
                    const dateMeetings = getMeetingsForDate(date);
                    dateMeetings.forEach(meeting => {
                      const meetingTime = new Date(meeting.meeting_datetime);
                      const timeStr = `${String(meetingTime.getHours()).padStart(2, '0')}:00`;
                      allMeetingTimes.add(timeStr);
                    });
                  });
                  
                  const sortedTimes = Array.from(allMeetingTimes).sort();
                  
                  return sortedTimes.map((time) => (
                    <div key={time} className="time-row">
                      <div className="time-label">{time}</div>
                      {next7Days.map((date, dateIndex) => {
                        const dateMeetings = getMeetingsForDate(date);
                        const hour = parseInt(time.split(':')[0]);
                        const meetingsAtTime = dateMeetings.filter(m => {
                          const meetingHour = new Date(m.meeting_datetime).getHours();
                          return meetingHour === hour;
                        });
                        
                        return (
                          <div 
                            key={dateIndex} 
                            className={`time-slot ${dateIndex === 0 ? 'today' : ''}`}
                          >
                            {meetingsAtTime.map((meeting, idx) => {
                              const now = new Date();
                              const meetingTime = new Date(meeting.meeting_datetime);
                              const fiveMinutesBefore = new Date(meetingTime.getTime() - 5 * 60 * 1000);
                              const meetingEnd = new Date(meetingTime.getTime() + (meeting.duration_minutes || 60) * 60 * 1000);
                              const canJoin = now >= fiveMinutesBefore && now < meetingEnd;
                              const isPast = now >= meetingEnd;
                              
                              return (
                                <div key={idx} className="timeline-event">
                                  <span className="event-time">{formatTime(meeting.meeting_datetime)}</span>
                                  <span className="event-title">{meeting.title}</span>
                                  {meeting.link && (
                                    <a 
                                      href={meeting.link} 
                                      target="_blank" 
                                      rel="noopener noreferrer"
                                      className={`join-link ${canJoin ? '' : 'disabled'}`}
                                      onClick={(e) => {
                                        if (!canJoin || isPast) {
                                          e.preventDefault();
                                          if (isPast) {
                                            toast.error('Meeting has ended');
                                          } else {
                                            toast.error('Meeting join will be available 5 minutes before the scheduled time');
                                          }
                                        }
                                      }}
                                    >
                                      {isPast ? 'Closed' : canJoin ? 'Join' : 'Join Soon'}
                                    </a>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  ));
                })()}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Day Cards Section */}
      <div className="day-cards-section">
        <div className="day-cards-grid">
          {next7Days.map((date, index) => {
            const dateMeetings = getMeetingsForDate(date);
            const isCurrentDay = index === 0;
            
            return (
              <div key={index} className={`day-card ${isCurrentDay ? 'current' : ''}`}>
                <div className="day-card-header">
                  <div className="day-info">
                    <span className="day-name">{fullDayNames[date.getDay()]}</span>
                    <span className="day-full-date">
                      {monthNames[date.getMonth()]} {date.getDate()}, {date.getFullYear()}
                    </span>
                  </div>
                  <div className="meeting-count">
                    <span className="count">{dateMeetings.length}</span>
                    <span className="label">Meeting{dateMeetings.length !== 1 ? 's' : ''}</span>
                  </div>
                </div>
                <div className="day-card-body">
                  {dateMeetings.length === 0 ? (
                    <p className="no-events">No meetings scheduled</p>
                  ) : (
                    <div className="day-meetings-list">
                      {dateMeetings.map((meeting, idx) => (
                        <div key={idx} className="day-meeting-item">
                          <div className="meeting-time-badge">
                            <FiClock />
                            {formatTime(meeting.meeting_datetime)}
                          </div>
                          <div className="meeting-details">
                            <h5>{meeting.title}</h5>
                            {meeting.description && (
                              <p>{meeting.description.substring(0, 50)}...</p>
                            )}
                          </div>
                          {meeting.link && (() => {
                            const now = new Date();
                            const meetingTime = new Date(meeting.meeting_datetime);
                            const fiveMinutesBefore = new Date(meetingTime.getTime() - 5 * 60 * 1000);
                            const meetingEnd = new Date(meetingTime.getTime() + (meeting.duration_minutes || 60) * 60 * 1000);
                            const canJoin = now >= fiveMinutesBefore && now < meetingEnd;
                            const isPast = now >= meetingEnd;
                            
                            if (isPast) {
                              return (
                                <div className="join-btn disabled">
                                  Closed
                                </div>
                              );
                            }
                            
                            return (
                              <a 
                                href={meeting.link} 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className={`join-btn ${canJoin ? '' : 'disabled'}`}
                                onClick={(e) => {
                                  if (!canJoin) {
                                    e.preventDefault();
                                    toast.error('Meeting join will be available 5 minutes before the scheduled time');
                                  }
                                }}
                              >
                                <FiVideo /> {canJoin ? 'Join' : 'Join Soon'}
                              </a>
                            );
                          })()}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Calendar;
