import { useState, useEffect } from 'react';
import { 
  FiPlus, FiSearch, FiVideo, FiClock, FiUsers, 
  FiCalendar, FiEdit2, FiTrash2, FiExternalLink
} from 'react-icons/fi';
import { meetingsAPI, usersAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';
import './Meetings.css';

const Meetings = () => {
  const [meetings, setMeetings] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState(null);
  const [filter, setFilter] = useState('upcoming');
  const [search, setSearch] = useState('');
  const { isEmployee } = useAuth();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    meeting_datetime: '',
    duration_minutes: 60,
    participants: []
  });

  useEffect(() => {
    fetchData();
  }, [filter]);

  const fetchData = async () => {
    try {
      let meetingsRes;
      if (filter === 'upcoming') {
        meetingsRes = await meetingsAPI.getUpcoming(30);
      } else if (filter === 'today') {
        meetingsRes = await meetingsAPI.getToday();
      } else {
        meetingsRes = await meetingsAPI.getAll({ status: filter });
      }
      
      const employeesRes = await usersAPI.getEmployees();
      
      setMeetings(meetingsRes.data);
      setEmployees(employeesRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load meetings');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const data = {
        ...formData,
        meeting_datetime: new Date(formData.meeting_datetime).toISOString()
      };

      if (editingMeeting) {
        await meetingsAPI.update(editingMeeting.id, data);
        toast.success('Meeting updated successfully');
      } else {
        await meetingsAPI.create(data);
        toast.success('Meeting created successfully');
      }
      
      setShowModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save meeting');
    }
  };

  const handleEdit = (meeting) => {
    const datetime = new Date(meeting.meeting_datetime);
    const localDatetime = datetime.toISOString().slice(0, 16);
    
    setEditingMeeting(meeting);
    setFormData({
      title: meeting.title,
      description: meeting.description || '',
      meeting_datetime: localDatetime,
      duration_minutes: meeting.duration_minutes || 60,
      participants: meeting.participants || []
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this meeting?')) return;
    
    try {
      await meetingsAPI.delete(id);
      toast.success('Meeting deleted successfully');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to delete meeting');
    }
  };

  const toggleParticipant = (emp) => {
    const exists = formData.participants.some(p => p.empid === emp.empid);
    if (exists) {
      setFormData({
        ...formData,
        participants: formData.participants.filter(p => p.empid !== emp.empid)
      });
    } else {
      setFormData({
        ...formData,
        participants: [...formData.participants, {
          empid: emp.empid,
          name: emp.name,
          image_base64: emp.image_base64
        }]
      });
    }
  };

  const resetForm = () => {
    setEditingMeeting(null);
    setFormData({
      title: '',
      description: '',
      meeting_datetime: '',
      duration_minutes: 60,
      participants: []
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'scheduled': return 'info';
      case 'ongoing': return 'success';
      case 'completed': return 'primary';
      case 'cancelled': return 'danger';
      default: return 'primary';
    }
  };

  const formatDateTime = (dateString) => {
    const date = new Date(dateString);
    return {
      date: date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      time: date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    };
  };

  const filteredMeetings = meetings.filter(meeting =>
    meeting.title.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading meetings...</p>
      </div>
    );
  }

  return (
    <div className="meetings-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Meetings</h1>
          <p className="page-subtitle">Schedule and manage your meetings</p>
        </div>
        {!isEmployee && (
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <FiPlus /> Schedule Meeting
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="meetings-filters">
        <div className="search-box" style={{ flex: 1, maxWidth: 300 }}>
          <FiSearch className="search-box-icon" />
          <input
            type="text"
            className="form-input"
            placeholder="Search meetings..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filter-tabs">
          {['upcoming', 'today', 'scheduled', 'completed'].map((status) => (
            <button
              key={status}
              className={`filter-tab ${filter === status ? 'active' : ''}`}
              onClick={() => setFilter(status)}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Meetings Grid */}
      <div className="meetings-grid">
        {filteredMeetings.length === 0 ? (
          <div className="empty-state" style={{ gridColumn: '1 / -1' }}>
            <FiVideo className="empty-state-icon" />
            <h3>No meetings found</h3>
            <p>Schedule a meeting to get started</p>
          </div>
        ) : (
          filteredMeetings.map((meeting) => {
            const { date, time } = formatDateTime(meeting.meeting_datetime);
            return (
              <div key={meeting.id} className="meeting-card">
                <div className="meeting-card-header">
                  <span className={`badge badge-${getStatusColor(meeting.status)}`}>
                    {meeting.status}
                  </span>
                  {!isEmployee && (
                    <div className="meeting-actions">
                      <button className="btn-icon" onClick={() => handleEdit(meeting)}>
                        <FiEdit2 />
                      </button>
                      <button className="btn-icon" onClick={() => handleDelete(meeting.id)}>
                        <FiTrash2 />
                      </button>
                    </div>
                  )}
                </div>

                <div className="meeting-card-body">
                  <h3 className="meeting-title">{meeting.title}</h3>
                  <p className="meeting-desc">{meeting.description || 'No description'}</p>

                  <div className="meeting-datetime">
                    <div className="datetime-item">
                      <FiCalendar />
                      <span>{date}</span>
                    </div>
                    <div className="datetime-item">
                      <FiClock />
                      <span>{time} ({meeting.duration_minutes} min)</span>
                    </div>
                  </div>

                  <div className="meeting-participants">
                    <FiUsers />
                    <div className="avatar-group">
                      {meeting.participants?.slice(0, 4).map((p) => (
                        <div key={p.empid} className="avatar avatar-sm" title={p.name}>
                          {p.image_base64 ? (
                            <img src={p.image_base64} alt={p.name} />
                          ) : (
                            p.name?.charAt(0).toUpperCase()
                          )}
                        </div>
                      ))}
                      {meeting.participants?.length > 4 && (
                        <div className="avatar avatar-sm more">
                          +{meeting.participants.length - 4}
                        </div>
                      )}
                    </div>
                    <span>{meeting.participants?.length || 0} participants</span>
                  </div>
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
                      <div className="meeting-link disabled">
                        Meeting Closed
                      </div>
                    );
                  }
                  
                  return (
                    <a 
                      href={meeting.link} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className={`meeting-link ${canJoin ? '' : 'disabled'}`}
                      onClick={(e) => {
                        if (!canJoin) {
                          e.preventDefault();
                          toast.error('Meeting join will be available 5 minutes before the scheduled time');
                        }
                      }}
                    >
                      <FiExternalLink /> {canJoin ? 'Join Now' : 'Join Meeting'}
                    </a>
                  );
                })()}
              </div>
            );
          })
        )}
      </div>

      {/* Create/Edit Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          resetForm();
        }}
        title={editingMeeting ? 'Edit Meeting' : 'Schedule Meeting'}
        size="large"
      >
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Meeting Title *</label>
            <input
              type="text"
              className="form-input"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Enter meeting title"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-textarea"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Meeting agenda"
              rows={3}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Date & Time *</label>
              <input
                type="datetime-local"
                className="form-input"
                value={formData.meeting_datetime}
                onChange={(e) => setFormData({ ...formData, meeting_datetime: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Duration (minutes)</label>
              <select
                className="form-select"
                value={formData.duration_minutes}
                onChange={(e) => setFormData({ ...formData, duration_minutes: parseInt(e.target.value) })}
              >
                <option value="15">15 minutes</option>
                <option value="30">30 minutes</option>
                <option value="45">45 minutes</option>
                <option value="60">1 hour</option>
                <option value="90">1.5 hours</option>
                <option value="120">2 hours</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Participants</label>
            <div className="participants-selector">
              {employees.map((emp) => (
                <div 
                  key={emp.empid} 
                  className={`participant-chip ${formData.participants.some(p => p.empid === emp.empid) ? 'selected' : ''}`}
                  onClick={() => toggleParticipant(emp)}
                >
                  <div className="avatar avatar-sm">
                    {emp.image_base64 ? (
                      <img src={emp.image_base64} alt={emp.name} />
                    ) : (
                      emp.name?.charAt(0).toUpperCase()
                    )}
                  </div>
                  <span>{emp.name}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => {
              setShowModal(false);
              resetForm();
            }}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {editingMeeting ? 'Update' : 'Schedule'} Meeting
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Meetings;






