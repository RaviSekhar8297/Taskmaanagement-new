import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  FiFolder, FiCheckSquare, FiAlertCircle, FiUsers, 
  FiCalendar, FiClock, FiArrowRight, FiTrendingUp
} from 'react-icons/fi';
import { dashboardAPI } from '../services/api';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, activitiesRes, progressRes] = await Promise.all([
        dashboardAPI.getStats(),
        dashboardAPI.getActivities(10),
        dashboardAPI.getProgress()
      ]);
      
      setStats(statsRes.data);
      setActivities(activitiesRes.data);
      setProgress(progressRes.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#0ea5e9'];

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading dashboard...</p>
      </div>
    );
  }

  const projectChartData = progress?.projects ? 
    progress.projects.labels.map((label, index) => ({
      name: label,
      value: progress.projects.data[index]
    })).filter(item => item.value > 0) : [];

  const taskChartData = progress?.tasks ?
    progress.tasks.labels.map((label, index) => ({
      name: label,
      value: progress.tasks.data[index]
    })) : [];

  return (
    <div className="dashboard">
      <div className="welcome-banner">
        <div className="welcome-content">
          <h2>Welcome back, {user?.name?.split(' ')[0]}! 👋</h2>
          <p>Here's what's happening with your projects today.</p>
        </div>
        <div className="welcome-image">
          <FiTrendingUp className="welcome-icon" />
        </div>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon primary">
            <FiFolder />
          </div>
          <div className="stat-content">
            <h4>{stats?.total_projects || 0}</h4>
            <p>Total Projects</p>
          </div>
          <div className="stat-progress">
            <div className="progress-bar">
              <div 
                className="progress-bar-fill primary" 
                style={{ width: `${stats?.total_projects ? (stats.completed_projects / stats.total_projects * 100) : 0}%` }}
              ></div>
            </div>
            <span>{stats?.completed_projects || 0} completed</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon success">
            <FiCheckSquare />
          </div>
          <div className="stat-content">
            <h4>{stats?.total_tasks || 0}</h4>
            <p>Total Tasks</p>
          </div>
          <div className="stat-progress">
            <div className="progress-bar">
              <div 
                className="progress-bar-fill success" 
                style={{ width: `${stats?.total_tasks ? (stats.completed_tasks / stats.total_tasks * 100) : 0}%` }}
              ></div>
            </div>
            <span>{stats?.completed_tasks || 0} completed</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon warning">
            <FiAlertCircle />
          </div>
          <div className="stat-content">
            <h4>{stats?.total_issues || 0}</h4>
            <p>Total Issues</p>
          </div>
          <div className="stat-progress">
            <div className="progress-bar">
              <div 
                className="progress-bar-fill warning" 
                style={{ width: `${stats?.total_issues ? (stats.resolved_issues / stats.total_issues * 100) : 0}%` }}
              ></div>
            </div>
            <span>{stats?.resolved_issues || 0} resolved</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon info">
            <FiUsers />
          </div>
          <div className="stat-content">
            <h4>{stats?.total_teams || 0}</h4>
            <p>Team Members</p>
          </div>
          <div className="stat-meta">
            <FiCalendar />
            <span>{stats?.today_meetings || 0} meetings today</span>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="quick-stats">
        <div className="quick-stat pending">
          <span className="quick-stat-value">{stats?.pending_projects || 0}</span>
          <span className="quick-stat-label">Pending Projects</span>
        </div>
        <div className="quick-stat progress">
          <span className="quick-stat-value">{stats?.in_progress_projects || 0}</span>
          <span className="quick-stat-label">In Progress</span>
        </div>
        <div className="quick-stat tasks">
          <span className="quick-stat-value">{stats?.pending_tasks || 0}</span>
          <span className="quick-stat-label">Pending Tasks</span>
        </div>
        <div className="quick-stat issues">
          <span className="quick-stat-value">{stats?.pending_issues || 0}</span>
          <span className="quick-stat-label">Open Issues</span>
        </div>
      </div>

      {/* Charts Row */}
      <div className="dashboard-row">
        <div className="card chart-card">
          <div className="card-header">
            <h3 className="card-title">Project Overview</h3>
          </div>
          <div className="chart-container">
            {projectChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={projectChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {projectChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      background: '#1e293b', 
                      border: '1px solid #334155',
                      borderRadius: '8px'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-chart">
                <p>No project data available</p>
              </div>
            )}
            <div className="chart-legend">
              {projectChartData.map((entry, index) => (
                <div key={entry.name} className="legend-item">
                  <span className="legend-dot" style={{ background: COLORS[index % COLORS.length] }}></span>
                  <span className="legend-label">{entry.name}</span>
                  <span className="legend-value">{entry.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card chart-card">
          <div className="card-header">
            <h3 className="card-title">Task Distribution</h3>
          </div>
          <div className="chart-container">
            {taskChartData.some(item => item.value > 0) ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={taskChartData}>
                  <XAxis 
                    dataKey="name" 
                    tick={{ fill: '#94a3b8', fontSize: 12 }}
                    axisLine={{ stroke: '#334155' }}
                  />
                  <YAxis 
                    tick={{ fill: '#94a3b8', fontSize: 12 }}
                    axisLine={{ stroke: '#334155' }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      background: '#1e293b', 
                      border: '1px solid #334155',
                      borderRadius: '8px'
                    }}
                  />
                  <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-chart">
                <p>No task data available</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activities */}
      <div className="card activities-card">
        <div className="card-header">
          <h3 className="card-title">Recent Activities</h3>
        </div>
        <div className="activities-grid">
          {activities.length === 0 ? (
            <div className="empty-state">
              <FiClock className="empty-state-icon" style={{ fontSize: '2rem' }} />
              <p>No recent activities</p>
            </div>
          ) : (
            activities.map((activity, index) => (
              <div key={activity.id} className="activity-card" style={{ animationDelay: `${index * 0.05}s` }}>
                <div className="activity-card-header">
                  <div className="activity-avatar">
                    {activity.user_image ? (
                      <img src={activity.user_image} alt={activity.user_name} />
                    ) : (
                      <span>{activity.user_name?.charAt(0)?.toUpperCase() || 'U'}</span>
                    )}
                  </div>
                  <div className="activity-card-info">
                    <h4 className="activity-user-name">{activity.user_name?.toUpperCase() || 'Unknown User'}</h4>
                    <span className="activity-time">
                      {new Date(activity.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>
                <div className="activity-card-body">
                  <p className="activity-action">
                    <span className="activity-action-text">{activity.action}</span> {activity.entity_type}
                    {activity.entity_name && <span className="activity-entity"> "{activity.entity_name}"</span>}
                  </p>
                  {activity.details && (
                    <p className="activity-details">{activity.details}</p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;






