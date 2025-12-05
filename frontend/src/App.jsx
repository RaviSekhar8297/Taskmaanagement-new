import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import ProjectDetails from './pages/ProjectDetails';
import Tasks from './pages/Tasks';
import TaskDetails from './pages/TaskDetails';
import Meetings from './pages/Meetings';
import Calendar from './pages/Calendar';
import Reports from './pages/Reports';
import Users from './pages/Users';
import Profile from './pages/Profile';
import Issues from './pages/Issues';
import Ratings from './pages/Ratings';

const PrivateRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="loading-container" style={{ height: '100vh' }}>
        <div className="spinner"></div>
        <p>Loading...</p>
      </div>
    );
  }
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return children;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 3000,
            style: {
              background: '#1e293b',
              color: '#f8fafc',
              border: '1px solid #334155',
            },
            success: {
              iconTheme: {
                primary: '#10b981',
                secondary: '#f8fafc',
              },
            },
            error: {
              iconTheme: {
                primary: '#ef4444',
                secondary: '#f8fafc',
              },
            },
          }}
        />
        <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route path="/" element={
            <PrivateRoute>
              <Layout />
            </PrivateRoute>
          }>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            
            <Route path="projects" element={
              <PrivateRoute allowedRoles={['Admin', 'Manager']}>
                <Projects />
              </PrivateRoute>
            } />
            <Route path="projects/:id" element={
              <PrivateRoute allowedRoles={['Admin', 'Manager']}>
                <ProjectDetails />
              </PrivateRoute>
            } />
            
            <Route path="tasks" element={<Tasks />} />
            <Route path="tasks/:id" element={<TaskDetails />} />
            
            <Route path="meetings" element={<Meetings />} />
            <Route path="calendar" element={<Calendar />} />
            
            <Route path="reports" element={
              <PrivateRoute allowedRoles={['Admin', 'Manager']}>
                <Reports />
              </PrivateRoute>
            } />
            
            <Route path="users" element={
              <PrivateRoute allowedRoles={['Admin', 'Manager']}>
                <Users />
              </PrivateRoute>
            } />
            
            <Route path="profile" element={<Profile />} />
            <Route path="issues" element={<Issues />} />
            <Route path="ratings" element={<Ratings />} />
          </Route>
          
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;






