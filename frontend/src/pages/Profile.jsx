import { useState } from 'react';
import { FiUser, FiMail, FiPhone, FiEdit2, FiSave, FiLock } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { usersAPI, authAPI } from '../services/api';
import toast from 'react-hot-toast';
import './Profile.css';

const Profile = () => {
  const { user, updateUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    sms_consent: user?.sms_consent || false,
    whatsapp_consent: user?.whatsapp_consent || false,
    email_consent: user?.email_consent || false,
    image_base64: user?.image_base64 || ''
  });

  const [passwordData, setPasswordData] = useState({
    old_password: '',
    new_password: '',
    confirm_password: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const response = await usersAPI.update(user.id, formData);
      updateUser(response.data);
      toast.success('Profile updated successfully');
      setEditing(false);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    
    if (passwordData.new_password !== passwordData.confirm_password) {
      toast.error('Passwords do not match');
      return;
    }
    
    setLoading(true);
    try {
      await authAPI.changePassword({
        old_password: passwordData.old_password,
        new_password: passwordData.new_password
      });
      toast.success('Password changed successfully');
      setChangingPassword(false);
      setPasswordData({ old_password: '', new_password: '', confirm_password: '' });
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to change password');
    } finally {
      setLoading(false);
    }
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

  return (
    <div className="profile-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">PROFILE</h1>
          <p className="page-subtitle">Manage your personal information</p>
        </div>
      </div>

      <div className="profile-layout">
        {/* Profile Card */}
        <div className="card profile-card">
          <div className="profile-header">
            <div className="profile-avatar">
              {formData.image_base64 ? (
                <img src={formData.image_base64} alt={user?.name} />
              ) : (
                <span>{user?.name?.charAt(0).toUpperCase()}</span>
              )}
              {editing && (
                <label className="avatar-upload">
                  <input type="file" accept="image/*" onChange={handleImageChange} />
                  <FiEdit2 />
                </label>
              )}
            </div>
            <div className="profile-info">
              <h2>{user?.name}</h2>
              <span className="badge badge-primary">{user?.role}</span>
              <p className="profile-empid">{user?.empid}</p>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="profile-details">
              <div className="form-group">
                <label className="form-label"><FiUser /> Full Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  disabled={!editing}
                />
              </div>

              <div className="form-group">
                <label className="form-label"><FiMail /> Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  disabled={!editing}
                />
              </div>

              <div className="form-group">
                <label className="form-label"><FiPhone /> Phone</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  disabled={!editing}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Notification Preferences</label>
                <div className="consent-toggles-horizontal">
                  <div className="toggle-column">
                    <span className="toggle-title">Email</span>
                    <label className={`toggle-switch ${!editing ? 'disabled' : ''}`}>
                      <input
                        type="checkbox"
                        checked={formData.email_consent}
                        onChange={(e) => setFormData({ ...formData, email_consent: e.target.checked })}
                        disabled={!editing}
                      />
                      <span className="toggle-slider"></span>
                    </label>
                    <span className={`toggle-status ${formData.email_consent ? 'yes' : 'no'}`}>
                      {formData.email_consent ? 'Yes' : 'No'}
                    </span>
                  </div>
                  <div className="toggle-column">
                    <span className="toggle-title">WhatsApp</span>
                    <label className={`toggle-switch ${!editing ? 'disabled' : ''}`}>
                      <input
                        type="checkbox"
                        checked={formData.whatsapp_consent}
                        onChange={(e) => setFormData({ ...formData, whatsapp_consent: e.target.checked })}
                        disabled={!editing}
                      />
                      <span className="toggle-slider"></span>
                    </label>
                    <span className={`toggle-status ${formData.whatsapp_consent ? 'yes' : 'no'}`}>
                      {formData.whatsapp_consent ? 'Yes' : 'No'}
                    </span>
                  </div>
                  <div className="toggle-column">
                    <span className="toggle-title">SMS</span>
                    <label className={`toggle-switch ${!editing ? 'disabled' : ''}`}>
                      <input
                        type="checkbox"
                        checked={formData.sms_consent}
                        onChange={(e) => setFormData({ ...formData, sms_consent: e.target.checked })}
                        disabled={!editing}
                      />
                      <span className="toggle-slider"></span>
                    </label>
                    <span className={`toggle-status ${formData.sms_consent ? 'yes' : 'no'}`}>
                      {formData.sms_consent ? 'Yes' : 'No'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="profile-actions">
              {editing ? (
                <>
                  <button type="button" className="btn btn-secondary" onClick={() => setEditing(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    <FiSave /> Save Changes
                  </button>
                </>
              ) : (
                <button type="button" className="btn btn-primary" onClick={() => setEditing(true)}>
                  <FiEdit2 /> Edit Profile
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Security Card */}
        <div className="card security-card">
          <div className="card-header">
            <h3 className="card-title"><FiLock /> Security</h3>
          </div>

          {changingPassword ? (
            <form onSubmit={handlePasswordChange}>
              <div className="form-group">
                <label className="form-label">Current Password</label>
                <input
                  type="password"
                  className="form-input"
                  value={passwordData.old_password}
                  onChange={(e) => setPasswordData({ ...passwordData, old_password: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">New Password</label>
                <input
                  type="password"
                  className="form-input"
                  value={passwordData.new_password}
                  onChange={(e) => setPasswordData({ ...passwordData, new_password: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Confirm New Password</label>
                <input
                  type="password"
                  className="form-input"
                  value={passwordData.confirm_password}
                  onChange={(e) => setPasswordData({ ...passwordData, confirm_password: e.target.value })}
                  required
                />
              </div>
              <div className="profile-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setChangingPassword(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  Change Password
                </button>
              </div>
            </form>
          ) : (
            <div className="security-info">
              <p>Keep your account secure by using a strong password.</p>
              <button className="btn btn-secondary" onClick={() => setChangingPassword(true)}>
                <FiLock /> Change Password
              </button>
            </div>
          )}
        </div>

        {/* Account Info */}
        <div className="card account-card">
          <div className="card-header">
            <h3 className="card-title">Account Information</h3>
          </div>
          <div className="account-info">
            <div className="info-item">
              <span className="label">Username</span>
              <span className="value">{user?.username}</span>
            </div>
            <div className="info-item">
              <span className="label">Employee ID</span>
              <span className="value">{user?.empid}</span>
            </div>
            <div className="info-item">
              <span className="label">Role</span>
              <span className="value">{user?.role}</span>
            </div>
            <div className="info-item">
              <span className="label">Account Status</span>
              <span className="value">
                <span className={`badge badge-${user?.is_active ? 'success' : 'danger'}`}>
                  {user?.is_active ? 'Active' : 'Inactive'}
                </span>
              </span>
            </div>
            <div className="info-item">
              <span className="label">Member Since</span>
              <span className="value">
                {user?.created_at ? new Date(user.created_at).toLocaleDateString() : '-'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;





