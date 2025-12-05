import { useState, useEffect } from 'react';
import { FiStar, FiPlus, FiUser, FiTrendingUp, FiAward, FiCheckCircle, FiSearch } from 'react-icons/fi';
import { ratingsAPI, tasksAPI, usersAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';
import './Ratings.css';

const Ratings = () => {
  const [ratings, setRatings] = useState([]);
  const [ratingsByEmployee, setRatingsByEmployee] = useState([]);
  const [stats, setStats] = useState({});
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [viewMode, setViewMode] = useState('list');
  const [search, setSearch] = useState('');
  const { isEmployee, user } = useAuth();

  const [formData, setFormData] = useState({
    task_id: '',
    ratee_id: '',
    score: 5,
    comments: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [ratingsRes, statsRes, tasksRes, employeesRes] = await Promise.all([
        ratingsAPI.getAll(),
        ratingsAPI.getStats(),
        tasksAPI.getAll({ status: 'done' }),
        usersAPI.getEmployees()
      ]);
      
      setRatings(ratingsRes.data);
      setStats(statsRes.data);
      setTasks(tasksRes.data);
      setEmployees(employeesRes.data);
      
      if (!isEmployee) {
        const byEmployeeRes = await ratingsAPI.getByEmployee();
        setRatingsByEmployee(byEmployeeRes.data);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load ratings');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (alreadyRatedByMe(formData.task_id)) {
        toast.error('You already rated this task');
        return;
      }
      await ratingsAPI.create({
        task_id: parseInt(formData.task_id),
        ratee_id: parseInt(formData.ratee_id),
        score: formData.score,
        comments: formData.comments
      });
      
      toast.success('Rating submitted successfully');
      setShowModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to submit rating');
    }
  };

  const resetForm = () => {
    setFormData({
      task_id: '',
      ratee_id: '',
      score: 5,
      comments: ''
    });
  };

  const renderStars = (score, size = 'md') => {
    return (
      <div className={`stars stars-${size}`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <FiStar
            key={star}
            className={star <= score ? 'filled' : ''}
          />
        ))}
      </div>
    );
  };

  const getScoreColor = (score) => {
    if (score >= 4) return 'success';
    if (score >= 3) return 'warning';
    return 'danger';
  };

  const getPerformanceLabel = (score) => {
    if (score >= 4.5) return 'Excellent';
    if (score >= 4) return 'Very Good';
    if (score >= 3) return 'Good';
    if (score >= 2) return 'Needs Improvement';
    return 'Poor';
  };

  const filteredRatings = ratings.filter((rating) => {
    const query = search.toLowerCase();
    return (
      rating.ratee_name?.toLowerCase().includes(query) ||
      rating.task_title?.toLowerCase().includes(query)
    );
  });

  const filteredEmployees = ratingsByEmployee.filter((emp) => {
    const query = search.toLowerCase();
    return (
      emp.name?.toLowerCase().includes(query) ||
      emp.empid?.toLowerCase().includes(query)
    );
  });

  const getEmployeeImage = (id) => {
    const emp = employees.find((e) => e.id === id);
    return emp?.image_base64;
  };

  const getDefaultScoreForTask = (taskId) => {
    const t = tasks.find((task) => task.id === parseInt(taskId));
    if (!t) return 5;
    if (t.percent_complete >= 100) return 5;
    if (t.percent_complete >= 80) return 4;
    if (t.percent_complete >= 60) return 3;
    if (t.percent_complete >= 40) return 2;
    return 1;
  };

  const alreadyRatedByMe = (taskId) =>
    ratings.some((r) => r.task_id === parseInt(taskId) && r.rater_id === user?.id);

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading ratings...</p>
      </div>
    );
  }

  return (
    <div className="ratings-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Ratings</h1>
          <p className="page-subtitle">Performance ratings and reviews</p>
        </div>
        {!isEmployee && (
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <FiPlus /> Add Rating
          </button>
        )}
      </div>

      {/* Stats Cards */}
      <div className="ratings-stats-grid">
        <div className="stat-card-main">
          <div className="stat-card-icon">
            <FiAward />
          </div>
          <div className="stat-card-content">
            <div className="big-score-display">
              <span className="score-value">{(stats.average_score || 0).toFixed(1)}</span>
              <span className="score-max">/5</span>
            </div>
            {renderStars(Math.round(stats.average_score || 0), 'lg')}
            <p className="stat-label">Average Score</p>
          </div>
        </div>

        <div className="stat-card-info">
          <div className="stat-info-item">
            <FiCheckCircle className="stat-info-icon success" />
            <div>
              <span className="stat-info-value">{stats.total_ratings || 0}</span>
              <span className="stat-info-label">Total Ratings</span>
            </div>
          </div>
          <div className="stat-info-item">
            <FiTrendingUp className="stat-info-icon primary" />
            <div>
              <span className="stat-info-value">{employees.length}</span>
              <span className="stat-info-label">Employees Rated</span>
            </div>
          </div>
        </div>

        <div className="stat-card-distribution">
          <h4>Score Distribution</h4>
          <div className="score-distribution">
            {[5, 4, 3, 2, 1].map((score) => {
              const count = stats.score_distribution?.[score] || 0;
              const percentage = stats.total_ratings ? (count / stats.total_ratings * 100) : 0;
              return (
                <div key={score} className="distribution-row">
                  <span className="score-label">{score} ★</span>
                  <div className="distribution-bar">
                    <div 
                      className={`distribution-fill score-${score}`}
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                  <span className="score-count">{count}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* View Toggle */}
      {!isEmployee && (
        <div className="ratings-view-toolbar">
          <div className="ratings-view-toggle">
            <button 
              className={`toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              All Ratings
            </button>
            <button 
              className={`toggle-btn ${viewMode === 'employee' ? 'active' : ''}`}
              onClick={() => setViewMode('employee')}
            >
              By Employee
            </button>
          </div>
          <div className="search-box" style={{ maxWidth: 260 }}>
            <FiSearch className="search-box-icon" />
            <input
              type="text"
              className="form-input"
              placeholder="Search ratings or employees..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      )}

      {/* Ratings View */}
      {viewMode === 'list' ? (
        <div className="ratings-cards-grid">
          {filteredRatings.length === 0 ? (
            <div className="empty-state" style={{ gridColumn: '1 / -1' }}>
              <FiStar className="empty-state-icon" />
              <h3>No ratings yet</h3>
              <p>Ratings will appear here once submitted</p>
            </div>
          ) : (
            filteredRatings.map((rating) => (
              <div key={rating.id} className="rating-card">
                <div className="rating-card-header">
                  <div className={`rating-score-badge ${getScoreColor(rating.score)}`}>
                    <span className="score-num">{rating.score}</span>
                    <FiStar className="filled" />
                  </div>
                  <span className="rating-date">
                    {new Date(rating.rated_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </span>
                </div>

                <div className="rating-card-body">
                  <div className="rating-parties">
                    <div className="party-info ratee">
                      <div className="avatar">
                        {getEmployeeImage(rating.ratee_id) ? (
                          <img src={getEmployeeImage(rating.ratee_id)} alt={rating.ratee_name} />
                        ) : (
                          rating.ratee_name?.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div>
                        <span className="party-name">{rating.ratee_name}</span>
                        <span className="party-label">Employee</span>
                      </div>
                    </div>
                    <div className="rating-arrow">→</div>
                    <div className="party-info rater">
                      <div className="avatar small">
                        {rating.rater_name?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <span className="party-name">{rating.rater_name}</span>
                        <span className="party-label">Rated by</span>
                      </div>
                    </div>
                  </div>

                  {rating.task_title && (
                    <div className="rating-task">
                      <span className="task-label">Task:</span>
                      <span className="task-title">{rating.task_title}</span>
                    </div>
                  )}

                  {rating.comments && (
                    <div className="rating-comments">
                      <p>"{rating.comments}"</p>
                    </div>
                  )}
                </div>

                <div className="rating-card-footer">
                  {renderStars(rating.score)}
                  <span className={`performance-label ${getScoreColor(rating.score)}`}>
                    {getPerformanceLabel(rating.score)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="employees-ratings-grid">
          {filteredEmployees.map((emp) => (
            <div key={emp.id} className="employee-rating-card">
              <div className="employee-card-bg"></div>
              <div className="employee-card-content">
                <div className="employee-card-header">
                  <div className="employee-avatar-section">
                    <div className="avatar avatar-xl">
                      {emp.image_base64 ? (
                        <img src={emp.image_base64} alt={emp.name} />
                      ) : (
                        emp.name?.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className={`score-ring ${getScoreColor(emp.average_score)}`}>
                      <span>{emp.average_score?.toFixed(1) || '0.0'}</span>
                    </div>
                  </div>
                  <div className="employee-info">
                    <h3>{emp.name}</h3>
                    <p className="empid">{emp.empid}</p>
                  </div>
                </div>

                <div className="employee-stats">
                  <div className="employee-stat">
                    <span className="stat-value">{emp.total_ratings || 0}</span>
                    <span className="stat-label">Ratings</span>
                  </div>
                  <div className="employee-stat">
                    <span className={`stat-value ${getScoreColor(emp.average_score)}`}>
                      {getPerformanceLabel(emp.average_score || 0)}
                    </span>
                    <span className="stat-label">Performance</span>
                  </div>
                </div>

                <div className="employee-stars">
                  {renderStars(Math.round(emp.average_score || 0))}
                </div>

                <div className="rating-progress">
                  <div 
                    className={`progress-fill ${getScoreColor(emp.average_score)}`}
                    style={{ width: `${(emp.average_score || 0) * 20}%` }}
                  ></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Rating Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          resetForm();
        }}
        title="Add Rating"
      >
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Task *</label>
            <select
              className="form-select"
              value={formData.task_id}
              onChange={(e) => setFormData({ 
                ...formData, 
                task_id: e.target.value,
                score: getDefaultScoreForTask(e.target.value)
              })}
              required
            >
              <option value="">Select a completed task</option>
              {tasks.map((task) => (
                <option key={task.id} value={task.id}>
                  {task.title}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Employee *</label>
            <select
              className="form-select"
              value={formData.ratee_id}
              onChange={(e) => setFormData({ ...formData, ratee_id: e.target.value })}
              required
            >
              <option value="">Select employee to rate</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.empid})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Score *</label>
            <div className="score-selector">
              {[1, 2, 3, 4, 5].map((score) => (
                <button
                  key={score}
                  type="button"
                  className={`score-btn ${formData.score === score ? 'selected' : ''}`}
                  onClick={() => setFormData({ ...formData, score })}
                >
                  <FiStar className={formData.score >= score ? 'filled' : ''} />
                  <span>{score}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Comments</label>
            <textarea
              className="form-textarea"
              value={formData.comments}
              onChange={(e) => setFormData({ ...formData, comments: e.target.value })}
              placeholder="Add your feedback..."
              rows={4}
            />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => {
              setShowModal(false);
              resetForm();
            }}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={alreadyRatedByMe(formData.task_id)}>
              Submit Rating
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Ratings;
