import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  FiPlus, FiSearch, FiClock, FiUser, FiCalendar,
  FiEdit2, FiTrash2, FiPlay, FiSquare, FiFolder
} from 'react-icons/fi';
import { tasksAPI, projectsAPI, usersAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';
import './Tasks.css';

const Tasks = () => {
  const [tasks, setTasks] = useState([]);
  const [tasksByEmployee, setTasksByEmployee] = useState([]);
  const [projects, setProjects] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [viewMode, setViewMode] = useState('list'); // list or employee
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const { user, isEmployee } = useAuth();
  const [manualProjectName, setManualProjectName] = useState('');

  const [formData, setFormData] = useState({
    project_id: '',
    title: '',
    description: '',
    priority: 'medium',
    assigned_to_id: '',
    start_date: '',
    due_date: '',
    estimated_days: ''
  });

  useEffect(() => {
    fetchData();
  }, [filter]);

  const fetchData = async () => {
    try {
      const params = filter !== 'all' ? { status: filter } : {};
      const [tasksRes, projectsRes, employeesRes] = await Promise.all([
        tasksAPI.getAll(params),
        projectsAPI.getAll(),
        usersAPI.getEmployees()
      ]);
      
      setTasks(tasksRes.data);
      setProjects(projectsRes.data);
      setEmployees(employeesRes.data);
      
      if (!isEmployee) {
        const byEmployeeRes = await tasksAPI.getByEmployee();
        setTasksByEmployee(byEmployeeRes.data);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const data = {
        ...formData,
        project_id: formData.project_id ? parseInt(formData.project_id) : null,
        assigned_to_id: formData.assigned_to_id ? parseInt(formData.assigned_to_id) : null,
        estimated_days: formData.estimated_days ? parseInt(formData.estimated_days) : null
      };
      // If no project selected but a manual name provided, attach to description
      if (!data.project_id && manualProjectName) {
        data.description = `${manualProjectName} | ${data.description || ''}`.trim();
      }

      if (editingTask) {
        await tasksAPI.update(editingTask.id, data);
        toast.success('Task updated successfully');
      } else {
        await tasksAPI.create(data);
        toast.success('Task created successfully');
      }
      
      setShowModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save task');
    }
  };

  const handleEdit = (task) => {
    setEditingTask(task);
    setFormData({
      project_id: task.project_id || '',
      title: task.title,
      description: task.description || '',
      priority: task.priority || 'medium',
      assigned_to_id: task.assigned_to_id || '',
      start_date: task.start_date || '',
      due_date: task.due_date || '',
      estimated_days: task.estimated_days || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    
    try {
      await tasksAPI.delete(id);
      toast.success('Task deleted successfully');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to delete task');
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await tasksAPI.update(taskId, { status: newStatus });
      toast.success('Status updated');
      fetchData();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const resetForm = () => {
    setEditingTask(null);
    setFormData({
      project_id: '',
      title: '',
      description: '',
      priority: 'medium',
      assigned_to_id: '',
      start_date: '',
      due_date: '',
      estimated_days: ''
    });
    setManualProjectName('');
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'todo': return 'warning';
      case 'in-progress': return 'info';
      case 'blocked': return 'danger';
      case 'review': return 'primary';
      case 'done': return 'success';
      default: return 'primary';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'low': return 'success';
      case 'medium': return 'warning';
      case 'high': return 'danger';
      case 'urgent': return 'danger';
      default: return 'primary';
    }
  };

  const getDelayDays = (task) => {
    if (!task.due_date || task.status === 'done') return 0;
    const today = new Date();
    const due = new Date(task.due_date);
    const diff = Math.floor((today - due) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  };

  const filteredTasks = tasks.filter(task =>
    task.title.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading tasks...</p>
      </div>
    );
  }

  return (
    <div className="tasks-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Tasks</h1>
          <p className="page-subtitle">Track and manage all tasks</p>
        </div>
        {!isEmployee && (
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <FiPlus /> New Task
          </button>
        )}
      </div>

      {/* View Toggle & Filters */}
      <div className="tasks-controls">
        {!isEmployee && (
          <div className="view-toggle">
            <button 
              className={`toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              All Tasks
            </button>
            <button 
              className={`toggle-btn ${viewMode === 'employee' ? 'active' : ''}`}
              onClick={() => setViewMode('employee')}
            >
              By Employee
            </button>
          </div>
        )}

        <div className="search-box" style={{ flex: 1, maxWidth: 300 }}>
          <FiSearch className="search-box-icon" />
          <input
            type="text"
            className="form-input"
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filter-tabs">
          {['all', 'todo', 'in-progress', 'blocked', 'done'].map((status) => (
            <button
              key={status}
              className={`filter-tab ${filter === status ? 'active' : ''}`}
              onClick={() => setFilter(status)}
            >
              {status.charAt(0).toUpperCase() + status.slice(1).replace('-', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Tasks View */}
      {viewMode === 'list' ? (
        <div className="tasks-grid">
          {filteredTasks.length === 0 ? (
            <div className="empty-state" style={{ gridColumn: '1 / -1' }}>
              <FiClock className="empty-state-icon" />
              <h3>No tasks found</h3>
              <p>Create your first task to get started</p>
            </div>
          ) : (
            filteredTasks.map((task) => (
              <div key={task.id} className="task-card">
                <div className="task-card-header">
                  <span className={`badge badge-${getStatusColor(task.status)}`}>
                    {task.status}
                  </span>
                  <span className={`badge badge-${getPriorityColor(task.priority)}`}>
                    {task.priority}
                  </span>
                  {(task.is_delayed && task.delayed_days > 0) && (
                    <span className="badge badge-danger">
                      Delayed by {task.delayed_days} day{task.delayed_days !== 1 ? 's' : ''}
                    </span>
                  )}
                  {!isEmployee && (
                    <div className="task-actions">
                      <button className="btn-icon" onClick={() => handleEdit(task)}>
                        <FiEdit2 />
                      </button>
                      <button className="btn-icon" onClick={() => handleDelete(task.id)}>
                        <FiTrash2 />
                      </button>
                    </div>
                  )}
                </div>

                <Link to={`/tasks/${task.id}`} className="task-card-body">
                  <h3 className="task-title">{task.title}</h3>
                  <p className="task-desc">{task.description || 'No description'}</p>

                  <div className="task-meta">
                    <div className="meta-item">
                      <FiFolder />
                      <span>{task.project_id ? `Project #${task.project_id}` : 'No Project'}</span>
                    </div>
                    {task.assigned_to_name && (
                      <div className="meta-item">
                        <FiUser />
                        <span>{task.assigned_to_name}</span>
                      </div>
                    )}
                    {task.due_date && (
                      <div className="meta-item">
                        <FiCalendar />
                        <span>{new Date(task.due_date).toLocaleDateString()}</span>
                      </div>
                    )}
                  </div>

                  <div className="task-progress">
                    <div className="progress-header">
                      <span>Progress</span>
                      <span>{task.percent_complete}%</span>
                    </div>
                    <div className="progress-bar">
                      <div 
                        className={`progress-bar-fill ${task.percent_complete === 100 ? 'success' : 'primary'}`}
                        style={{ width: `${task.percent_complete}%` }}
                      ></div>
                    </div>
                  </div>
                </Link>

                {isEmployee && (
                  <div className="task-card-footer">
                    <select
                      className="form-select"
                      value={task.status}
                      disabled={task.status === 'done' || task.percent_complete === 100}
                      onChange={(e) => handleStatusChange(task.id, e.target.value)}
                    >
                      <option value="todo">To Do</option>
                      <option value="in-progress">In Progress</option>
                      <option value="blocked">Blocked</option>
                      <option value="review">Review</option>
                      <option value="done">Done</option>
                    </select>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="employees-tasks-grid">
          {tasksByEmployee.map((emp) => (
            <div key={emp.id} className="employee-task-card">
              <div className="employee-info">
                <div className="avatar avatar-lg">
                  {emp.image_base64 ? (
                    <img src={emp.image_base64} alt={emp.name} />
                  ) : (
                    emp.name?.charAt(0).toUpperCase()
                  )}
                </div>
                <div>
                  <h3>{emp.name}</h3>
                  <p>{emp.empid}</p>
                </div>
              </div>

              <div className="employee-stats">
                <div className="stat-item">
                  <span className="stat-label">Pending</span>
                  <span className="stat-value">{emp.pending}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Completed</span>
                  <span className="stat-value success">{emp.completed}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Delayed</span>
                  <span className="stat-value danger">{emp.delayed}</span>
                </div>
              </div>

              <div className="employee-progress">
                <div className="progress-header">
                  <span>Performance</span>
                  <span>{emp.performance}%</span>
                </div>
                <div className="progress-bar">
                  <div 
                    className={`progress-bar-fill ${emp.performance >= 80 ? 'success' : emp.performance >= 50 ? 'warning' : 'danger'}`}
                    style={{ width: `${emp.performance}%` }}
                  ></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          resetForm();
        }}
        title={editingTask ? 'Edit Task' : 'Create Task'}
      >
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Task Title *</label>
            <input
              type="text"
              className="form-input"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Enter task title"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-textarea"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Task description"
              rows={3}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Project</label>
            <select
              className="form-select"
              value={formData.project_id}
              onChange={(e) => setFormData({ ...formData, project_id: e.target.value })}
            >
              <option value="">No Project</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
            <small className="form-hint">Leave as "No Project" and enter a name below if needed.</small>
          </div>

          <div className="form-group">
            <label className="form-label">Project Name (manual)</label>
            <input
              type="text"
              className="form-input"
              value={manualProjectName}
              onChange={(e) => setManualProjectName(e.target.value)}
              placeholder="Enter project name when not selecting from list"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Assign To</label>
              <select
                className="form-select"
                value={formData.assigned_to_id}
                onChange={(e) => setFormData({ ...formData, assigned_to_id: e.target.value })}
              >
                <option value="">Unassigned</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({emp.empid})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select
                className="form-select"
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Start Date</label>
              <input
                type="date"
                className="form-input"
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input
                type="date"
                className="form-input"
                value={formData.due_date}
                onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Estimated Days</label>
            <input
              type="number"
              className="form-input"
              value={formData.estimated_days}
              onChange={(e) => setFormData({ ...formData, estimated_days: e.target.value })}
              placeholder="Number of days"
              min="1"
            />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => {
              setShowModal(false);
              resetForm();
            }}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {editingTask ? 'Update' : 'Create'} Task
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Tasks;






