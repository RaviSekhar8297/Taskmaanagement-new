import { useState, useEffect } from 'react';
import { 
  FiPlus, FiSearch, FiEdit2, FiTrash2, FiMail, 
  FiPhone, FiUser, FiEye, FiGrid, FiList,
  FiChevronLeft, FiChevronRight
} from 'react-icons/fi';
import { usersAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';
import './Users.css';

const Users = () => {
  const [users, setUsers] = useState([]);
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [viewingUser, setViewingUser] = useState(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('card'); // 'card' or 'grid'
  const [currentPage, setCurrentPage] = useState(1);
  const recordsPerPage = 16;
  const { isAdmin, user } = useAuth();

  const [formData, setFormData] = useState({
    empid: '',
    name: '',
    email: '',
    phone: '',
    username: '',
    password: '',
    role: 'Employee',
    report_to_id: '',
    sms_consent: false,
    whatsapp_consent: false,
    email_consent: false,
    image_base64: ''
  });

  useEffect(() => {
    fetchData();
  }, [filter]);

  const fetchData = async () => {
    try {
      const params = filter !== 'all' ? { role: filter } : {};
      const [usersRes, managersRes] = await Promise.all([
        usersAPI.getAll(params),
        usersAPI.getManagers()
      ]);
      setUsers(usersRes.data);
      setManagers(managersRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const data = {
        ...formData,
        name: formData.name.toUpperCase(),
        report_to_id: formData.report_to_id || null
      };

      if (editingUser) {
        if (!data.password) delete data.password;
        await usersAPI.update(editingUser.id, data);
        toast.success('User updated successfully');
      } else {
        await usersAPI.create(data);
        toast.success('User created successfully');
      }
      
      setShowModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save user');
    }
  };

  const handleEdit = (user) => {
    setEditingUser(user);
    setFormData({
      empid: user.empid,
      name: user.name?.toUpperCase() || user.name,
      email: user.email,
      phone: user.phone || '',
      username: user.username,
      password: '',
      role: user.role,
      report_to_id: user.report_to_id || '',
      sms_consent: user.sms_consent,
      whatsapp_consent: user.whatsapp_consent,
      email_consent: user.email_consent,
      image_base64: user.image_base64 || ''
    });
    setShowModal(true);
  };

  const handleView = (user) => {
    setViewingUser(user);
    setShowViewModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to deactivate this user?')) return;
    
    try {
      await usersAPI.delete(id);
      toast.success('User deactivated successfully');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to deactivate user');
    }
  };

  const resetForm = () => {
    setEditingUser(null);
    setFormData({
      empid: '',
      name: '',
      email: '',
      phone: '',
      username: '',
      password: '',
      role: 'Employee',
      report_to_id: user?.empid || '',
      sms_consent: false,
      whatsapp_consent: false,
      email_consent: false,
      image_base64: ''
    });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, image_base64: reader.result });
      };
      reader.readAsDataURL(file);
    }
  };

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'Admin': return 'danger';
      case 'Manager': return 'primary';
      case 'Employee': return 'success';
      default: return 'primary';
    }
  };

  const filteredUsers = users.filter(user =>
    user.name.toLowerCase().includes(search.toLowerCase()) ||
    user.email.toLowerCase().includes(search.toLowerCase()) ||
    user.empid.toLowerCase().includes(search.toLowerCase())
  );

  // Pagination logic
  const totalPages = Math.ceil(filteredUsers.length / recordsPerPage);
  const indexOfLastRecord = currentPage * recordsPerPage;
  const indexOfFirstRecord = indexOfLastRecord - recordsPerPage;
  const currentRecords = filteredUsers.slice(indexOfFirstRecord, indexOfLastRecord);

  // Reset to page 1 when search or filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, filter]);

  const goToPage = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading users...</p>
      </div>
    );
  }

  return (
    <div className="users-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="page-subtitle">Manage all users in the system</p>
        </div>
        {isAdmin && (
          <button className="btn btn-primary" onClick={() => {
            resetForm();
            setShowModal(true);
          }}>
            <FiPlus /> Add User
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="users-filters">
        <div className="search-box" style={{ flex: 1, maxWidth: 300 }}>
          <FiSearch className="search-box-icon" />
          <input
            type="text"
            className="form-input"
            placeholder="Search users..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filter-tabs">
          {['all', 'Admin', 'Manager', 'Employee']
            .filter(role => isAdmin || role !== 'Admin')
            .map((role) => (
              <button
                key={role}
                className={`filter-tab ${filter === role ? 'active' : ''}`}
                onClick={() => setFilter(role)}
              >
                {role === 'all' ? 'All' : role + 's'}
              </button>
            ))}
        </div>

        <div className="view-toggle">
          <button 
            className={`view-toggle-btn ${viewMode === 'card' ? 'active' : ''}`}
            onClick={() => setViewMode('card')}
            title="Card View"
          >
            <FiGrid />
          </button>
          <button 
            className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => setViewMode('grid')}
            title="Table View"
          >
            <FiList />
          </button>
        </div>
      </div>

      {/* Users Card View */}
      {viewMode === 'card' && (
        <div className="users-grid">
          {currentRecords.length === 0 ? (
            <div className="empty-state" style={{ gridColumn: '1 / -1' }}>
              <FiUser className="empty-state-icon" />
              <h3>No users found</h3>
            </div>
          ) : (
            currentRecords.map((user) => (
              <div key={user.id} className="user-card">
                <div className="user-card-header">
                  <div className="avatar avatar-lg">
                    {user.image_base64 ? (
                      <img src={user.image_base64} alt={user.name} />
                    ) : (
                      user.name?.charAt(0).toUpperCase()
                    )}
                  </div>
                  <span className={`badge badge-${getRoleBadgeColor(user.role)}`}>
                    {user.role}
                  </span>
                </div>

                <div className="user-card-body">
                  <h3>{user.name?.toUpperCase()}</h3>
                  <p className="user-empid">{user.empid}</p>

                  <div className="user-contact">
                    <div className="contact-item">
                      <FiMail />
                      <span>{user.email}</span>
                    </div>
                    {user.phone && (
                      <div className="contact-item">
                        <FiPhone />
                        <span>{user.phone}</span>
                      </div>
                    )}
                  </div>

                  <div className="user-status">
                    <span className={`status-dot ${user.is_active ? 'active' : 'inactive'}`}></span>
                    <span>{user.is_active ? 'Active' : 'Inactive'}</span>
                  </div>
                </div>

                <div className="user-card-footer">
                  <button className="btn-icon" onClick={() => handleView(user)}>
                    <FiEye />
                  </button>
                  {isAdmin && (
                    <>
                      <button className="btn-icon" onClick={() => handleEdit(user)}>
                        <FiEdit2 />
                      </button>
                      <button className="btn-icon" onClick={() => handleDelete(user.id)}>
                        <FiTrash2 />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Users Table View */}
      {viewMode === 'grid' && (
        <div className="card">
          <div className="users-table-container">
            <table className="users-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Employee ID</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {currentRecords.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="empty-table">
                      <FiUser className="empty-state-icon" />
                      <p>No users found</p>
                    </td>
                  </tr>
                ) : (
                  currentRecords.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <div className="user-cell">
                          <div className="avatar">
                            {user.image_base64 ? (
                              <img src={user.image_base64} alt={user.name} />
                            ) : (
                              user.name?.charAt(0).toUpperCase()
                            )}
                          </div>
                          <span className="user-name">{user.name?.toUpperCase()}</span>
                        </div>
                      </td>
                      <td><span className="empid-badge">{user.empid}</span></td>
                      <td>{user.email}</td>
                      <td>{user.phone || '-'}</td>
                      <td>
                        <span className={`badge badge-${getRoleBadgeColor(user.role)}`}>
                          {user.role}
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-${user.is_active ? 'success' : 'danger'}`}>
                          {user.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button className="btn-icon btn-sm" onClick={() => handleView(user)}>
                            <FiEye />
                          </button>
                          {isAdmin && (
                            <>
                              <button className="btn-icon btn-sm" onClick={() => handleEdit(user)}>
                                <FiEdit2 />
                              </button>
                              <button className="btn-icon btn-sm" onClick={() => handleDelete(user.id)}>
                                <FiTrash2 />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">
            Showing {indexOfFirstRecord + 1} to {Math.min(indexOfLastRecord, filteredUsers.length)} of {filteredUsers.length} users
          </div>
          <div className="pagination-controls">
            <button 
              className="pagination-btn"
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <FiChevronLeft />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                className={`pagination-btn ${currentPage === page ? 'active' : ''}`}
                onClick={() => goToPage(page)}
              >
                {page}
              </button>
            ))}
            <button 
              className="pagination-btn"
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              <FiChevronRight />
            </button>
          </div>
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          resetForm();
        }}
        title={editingUser ? 'Edit User' : 'Add User'}
        size="large"
      >
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Employee ID *</label>
              <input
                type="text"
                className="form-input"
                value={formData.empid}
                onChange={(e) => setFormData({ ...formData, empid: e.target.value })}
                placeholder="EMP001"
                required
                disabled={!!editingUser}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Username *</label>
              <input
                type="text"
                className="form-input"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                placeholder="username"
                required
                disabled={!!editingUser}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input
              type="text"
              className="form-input"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value.toUpperCase() })}
              placeholder="Enter full name"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Email *</label>
              <input
                type="email"
                className="form-input"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="email@example.com"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input
                type="text"
                className="form-input"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="Phone number"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Role *</label>
              <select
                className="form-select"
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              >
                <option value="Employee">Employee</option>
                <option value="Manager">Manager</option>
                <option value="Admin">Admin</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Reports To</label>
              <select
                className="form-select"
                value={formData.report_to_id}
                onChange={(e) => setFormData({ ...formData, report_to_id: e.target.value })}
              >
                <option value="">No one</option>
                {user && user.role === 'Manager' && (
                  <option key="current-user" value={user.empid}>{user.name} (You)</option>
                )}
                {managers.map((m) => (
                  <option key={m.id} value={m.empid}>{m.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password {editingUser ? '(leave blank to keep current)' : '*'}</label>
            <input
              type="password"
              className="form-input"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder="Password"
              required={!editingUser}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Notification Preferences</label>
            <div className="consent-toggles-horizontal">
              <div className="toggle-column">
                <span className="toggle-title">Email</span>
                <label className="toggle-switch">
                  <input
                    type="checkbox"
                    checked={formData.email_consent}
                    onChange={(e) => setFormData({ ...formData, email_consent: e.target.checked })}
                  />
                  <span className="toggle-slider"></span>
                </label>
                <span className={`toggle-status ${formData.email_consent ? 'yes' : 'no'}`}>
                  {formData.email_consent ? 'Yes' : 'No'}
                </span>
              </div>
              <div className="toggle-column">
                <span className="toggle-title">WhatsApp</span>
                <label className="toggle-switch">
                  <input
                    type="checkbox"
                    checked={formData.whatsapp_consent}
                    onChange={(e) => setFormData({ ...formData, whatsapp_consent: e.target.checked })}
                  />
                  <span className="toggle-slider"></span>
                </label>
                <span className={`toggle-status ${formData.whatsapp_consent ? 'yes' : 'no'}`}>
                  {formData.whatsapp_consent ? 'Yes' : 'No'}
                </span>
              </div>
              <div className="toggle-column">
                <span className="toggle-title">SMS</span>
                <label className="toggle-switch">
                  <input
                    type="checkbox"
                    checked={formData.sms_consent}
                    onChange={(e) => setFormData({ ...formData, sms_consent: e.target.checked })}
                  />
                  <span className="toggle-slider"></span>
                </label>
                <span className={`toggle-status ${formData.sms_consent ? 'yes' : 'no'}`}>
                  {formData.sms_consent ? 'Yes' : 'No'}
                </span>
              </div>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Profile Image</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="form-input"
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
              {editingUser ? 'Update' : 'Create'} User
            </button>
          </div>
        </form>
      </Modal>

      {/* View Modal */}
      <Modal
        isOpen={showViewModal}
        onClose={() => setShowViewModal(false)}
        title="User Details"
      >
        {viewingUser && (
          <div className="user-view">
            <div className="user-view-header">
              <div className="avatar avatar-lg">
                {viewingUser.image_base64 ? (
                  <img src={viewingUser.image_base64} alt={viewingUser.name} />
                ) : (
                  viewingUser.name?.charAt(0).toUpperCase()
                )}
              </div>
              <div>
                <h3>{viewingUser.name?.toUpperCase()}</h3>
                <span className={`badge badge-${getRoleBadgeColor(viewingUser.role)}`}>
                  {viewingUser.role}
                </span>
              </div>
            </div>
            <div className="user-view-details">
              <div className="detail-row">
                <span className="label">Employee ID</span>
                <span className="value">{viewingUser.empid}</span>
              </div>
              <div className="detail-row">
                <span className="label">Email</span>
                <span className="value">{viewingUser.email}</span>
              </div>
              <div className="detail-row">
                <span className="label">Phone</span>
                <span className="value">{viewingUser.phone || '-'}</span>
              </div>
              <div className="detail-row">
                <span className="label">Username</span>
                <span className="value">{viewingUser.username}</span>
              </div>
              <div className="detail-row">
                <span className="label">Status</span>
                <span className="value">
                  <span className={`badge badge-${viewingUser.is_active ? 'success' : 'danger'}`}>
                    {viewingUser.is_active ? 'Active' : 'Inactive'}
                  </span>
                </span>
              </div>
              <div className="detail-row">
                <span className="label">Notifications</span>
                <span className="value">
                  {viewingUser.email_consent && <span className="badge badge-info">Email</span>}
                  {viewingUser.sms_consent && <span className="badge badge-info">SMS</span>}
                  {viewingUser.whatsapp_consent && <span className="badge badge-info">WhatsApp</span>}
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Users;
