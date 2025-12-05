import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  FiArrowLeft, FiUsers, FiCalendar, FiDollarSign, 
  FiPlus, FiEdit2, FiTrash2, FiCheckSquare
} from 'react-icons/fi';
import { projectsAPI, usersAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';
import './ProjectDetails.css';

const ProjectDetails = () => {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [teamMembers, setTeamMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [taskStats, setTaskStats] = useState({});
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddMember, setShowAddMember] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const { isAdmin, isManager, user } = useAuth();

  useEffect(() => {
    fetchProjectDetails();
    fetchEmployees();
  }, [id]);

  const fetchProjectDetails = async () => {
    try {
      const response = await projectsAPI.getDetails(id);
      setProject(response.data.project);
      setTeamMembers(response.data.team_members);
      setTasks(response.data.tasks);
      setTaskStats(response.data.task_stats);
    } catch (error) {
      console.error('Error fetching project:', error);
      toast.error('Failed to load project details');
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const response = await usersAPI.getEmployees();
      setEmployees(response.data);
    } catch (error) {
      console.error('Error fetching employees:', error);
    }
  };

  const handleAddMember = async () => {
    if (!selectedEmployee) return;
    
    try {
      await projectsAPI.addTeamMember(id, selectedEmployee);
      toast.success('Team member added');
      setShowAddMember(false);
      setSelectedEmployee('');
      fetchProjectDetails();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add member');
    }
  };

  const handleRemoveMember = async (empid) => {
    if (!window.confirm('Remove this team member?')) return;
    
    try {
      await projectsAPI.removeTeamMember(id, empid);
      toast.success('Team member removed');
      fetchProjectDetails();
    } catch (error) {
      toast.error('Failed to remove member');
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      await projectsAPI.update(id, { status: newStatus });
      toast.success('Status updated');
      fetchProjectDetails();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'planning': return 'warning';
      case 'active': return 'info';
      case 'on-hold': return 'danger';
      case 'completed': return 'success';
      default: return 'primary';
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading project...</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="empty-state">
        <h3>Project not found</h3>
        <Link to="/projects" className="btn btn-primary">Back to Projects</Link>
      </div>
    );
  }

  return (
    <div className="project-details-page">
      <Link to="/projects" className="back-link">
        <FiArrowLeft /> Back to Projects
      </Link>

      <div className="project-header">
        <div className="project-info">
          <h1>{project.name}</h1>
          <p>{project.description || 'No description'}</p>
        </div>
        <div className="project-actions">
          <select
            className="form-select"
            value={project.status}
            onChange={(e) => handleStatusChange(e.target.value)}
          >
            <option value="planning">Planning</option>
            <option value="active">Active</option>
            <option value="on-hold">On Hold</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>

      {/* Stats */}
      <div className="project-stats">
        <div className="stat-card">
          <div className="stat-icon primary">
            <FiCheckSquare />
          </div>
          <div className="stat-content">
            <h4>{taskStats.total || 0}</h4>
            <p>Total Tasks</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon warning">
            <FiCheckSquare />
          </div>
          <div className="stat-content">
            <h4>{taskStats.todo || 0}</h4>
            <p>To Do</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon info">
            <FiCheckSquare />
          </div>
          <div className="stat-content">
            <h4>{taskStats.in_progress || 0}</h4>
            <p>In Progress</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon success">
            <FiCheckSquare />
          </div>
          <div className="stat-content">
            <h4>{taskStats.completed || 0}</h4>
            <p>Completed</p>
          </div>
        </div>
      </div>

      {/* Project Details */}
      <div className="project-details-grid">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Project Details</h3>
          </div>
          <div className="details-list">
            <div className="detail-item">
              <FiCalendar />
              <span>Start Date: {project.start_date ? new Date(project.start_date).toLocaleDateString() : 'Not set'}</span>
            </div>
            <div className="detail-item">
              <FiCalendar />
              <span>End Date: {project.end_date ? new Date(project.end_date).toLocaleDateString() : 'Not set'}</span>
            </div>
            <div className="detail-item">
              <FiDollarSign />
              <span>Budget: ${parseFloat(project.project_cost || 0).toLocaleString()}</span>
            </div>
            <div className="detail-item">
              <FiUsers />
              <span>Manager: {project.project_head_name || 'Not assigned'}</span>
            </div>
          </div>
          
          <div className="project-progress-section">
            <div className="progress-header">
              <span>Overall Progress</span>
              <span>{project.progress_percent}%</span>
            </div>
            <div className="progress-bar">
              <div 
                className={`progress-bar-fill ${project.progress_percent === 100 ? 'success' : 'primary'}`}
                style={{ width: `${project.progress_percent}%` }}
              ></div>
            </div>
            {(isManager && project.project_head_id === user?.id) && (
              <div style={{ marginTop: '12px' }}>
                <label style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '8px', display: 'block' }}>
                  Update Progress (Manager)
                </label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={project.progress_percent}
                  onChange={async (e) => {
                    const newProgress = parseInt(e.target.value);
                    try {
                      await projectsAPI.update(id, { progress_percent: newProgress });
                      toast.success('Progress updated');
                      fetchProjectDetails();
                    } catch (error) {
                      toast.error('Failed to update progress');
                    }
                  }}
                  className="progress-slider"
                  style={{ width: '100%' }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Team Members */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Team Members ({teamMembers.length})</h3>
            {(isAdmin || isManager) && (
              <button className="btn btn-primary btn-sm" onClick={() => setShowAddMember(true)}>
                <FiPlus /> Add
              </button>
            )}
          </div>
          <div className="team-list">
            {teamMembers.length === 0 ? (
              <div className="empty-team">
                <p>No team members assigned</p>
              </div>
            ) : (
              teamMembers.map((member) => (
                <div key={member.empid} className="team-member">
                  <div className="avatar">
                    {member.image_base64 ? (
                      <img src={member.image_base64} alt={member.name} />
                    ) : (
                      member.name?.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="member-info">
                    <h4>{member.name}</h4>
                    <p>{member.empid} • {member.role}</p>
                  </div>
                  {(isAdmin || isManager) && (
                    <button 
                      className="btn-icon"
                      onClick={() => handleRemoveMember(member.empid)}
                    >
                      <FiTrash2 />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Tasks List */}
      <div className="card tasks-section">
        <div className="card-header">
          <h3 className="card-title">Tasks</h3>
          <Link to="/tasks" className="btn btn-secondary btn-sm">
            View All Tasks
          </Link>
        </div>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Task</th>
                <th>Assigned To</th>
                <th>Status</th>
                <th>Due Date</th>
                <th>Progress</th>
              </tr>
            </thead>
            <tbody>
              {tasks.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '40px' }}>
                    No tasks for this project
                  </td>
                </tr>
              ) : (
                tasks.map((task) => (
                  <tr key={task.id}>
                    <td>
                      <Link to={`/tasks/${task.id}`} className="task-link">
                        {task.title}
                      </Link>
                    </td>
                    <td>{task.assigned_to_name || '-'}</td>
                    <td>
                      <span className={`badge badge-${getStatusColor(task.status)}`}>
                        {task.status}
                      </span>
                    </td>
                    <td>{task.due_date ? new Date(task.due_date).toLocaleDateString() : '-'}</td>
                    <td>
                      <div className="progress-bar" style={{ width: 100 }}>
                        <div 
                          className="progress-bar-fill primary"
                          style={{ width: `${task.percent_complete}%` }}
                        ></div>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Member Modal */}
      <Modal
        isOpen={showAddMember}
        onClose={() => {
          setShowAddMember(false);
          setSelectedEmployee('');
        }}
        title="Add Team Member"
      >
        <div className="form-group">
          <label className="form-label">Select Employee</label>
          <select
            className="form-select"
            value={selectedEmployee}
            onChange={(e) => setSelectedEmployee(e.target.value)}
          >
            <option value="">Select an employee</option>
            {employees
              .filter(emp => !teamMembers.some(m => m.empid === emp.empid))
              .map((emp) => (
                <option key={emp.empid} value={emp.empid}>
                  {emp.name} ({emp.empid})
                </option>
              ))}
          </select>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => setShowAddMember(false)}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleAddMember}>
            Add Member
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default ProjectDetails;






