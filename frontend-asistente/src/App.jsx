// src/App.jsx
import React, { useState } from 'react';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';
import LibraryPage from './pages/LibraryPage';
import ChatPage from './pages/ChatPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import { API_BASE_URL } from './config';

export default function App() {
  const [userSession, setUserSession] = useState(null); 
  const [currentUserProfile, setCurrentUserProfile] = useState(null);
  const [tab, setTab] = useState('library');

  // 📌 1. LOGIN CON REGISTRO DE RACHA DIARIA AUTOMÁTICO
  const handleLogin = async (userData) => {
    setUserSession({ email: userData.email });
    setCurrentUserProfile(userData);

    if (!userData?.id) return;

    try {
      const res = await fetch(`${API_BASE_URL}/api/usuarios/${userData.id}/registrar-dia`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (data.success) {
        setCurrentUserProfile(prev => ({
          ...prev,
          diasLeidosEstaSemana: data.diasLeidosEstaSemana
        }));
      }
    } catch (err) {
      console.warn('No se pudo actualizar la racha diaria automáticamente:', err);
    }
  };

  // 📌 2. REGISTRO (Guarda el perfil completo con el ID asignado por PostgreSQL)
  const handleRegister = (newProfileData) => {
    setUserSession({ email: newProfileData.email });
    setCurrentUserProfile(newProfileData);
  };

  const handleUpdateProfile = (updatedProfile) => {
    setCurrentUserProfile(updatedProfile);
  };

  const handleLogout = () => {
    setUserSession(null);
    setCurrentUserProfile(null);
    setTab('library');
  };

  if (!userSession) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-app)' }}>
        <LoginPage onLogin={handleLogin} onRegister={handleRegister} />
      </div>
    );
  }

  // Validación exclusiva para cuenta administradora
  const esAdmin =
    currentUserProfile?.rol === 'admin' ||
    (currentUserProfile?.email || userSession?.email || '').toLowerCase() ===
      'mariana.renata.ladron@gmail.com';

  return (
    <div className="app-container">
      {/* Header Superior */}
      <header className="navbar navbar-top">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <img 
            src="/images/Guido_app_sin_fondo.png" 
            alt="Logo Asistente" 
            style={{ width: '36px', height: '36px', objectFit: 'contain' }}
          />
          <h1 style={{ margin: 0, fontSize: '17px', fontWeight: 'bold' }}>Asistente para Lectores</h1>
        </div>

        <div className="nav-buttons nav-buttons-top">
          <button 
            onClick={() => setTab('library')} 
            style={{ background: tab === 'library' ? 'var(--primary-blue)' : 'transparent', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: 'bold' }}
          >
            📚 Biblioteca
          </button>
          <button 
            onClick={() => setTab('chat')} 
            style={{ background: tab === 'chat' ? 'var(--primary-blue)' : 'transparent', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: 'bold' }}
          >
            💬 Guido
          </button>
          <button 
            onClick={() => setTab('profile')} 
            style={{ background: tab === 'profile' ? 'var(--primary-blue)' : 'transparent', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: 'bold' }}
          >
            👤 Perfil (ID)
          </button>

          {esAdmin && (
            <button 
              onClick={() => setTab('admin')} 
              style={{ background: tab === 'admin' ? '#d97706' : 'transparent', color: '#fff', border: '1px solid rgba(255,255,255,0.25)', padding: '6px 14px', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: 'bold' }}
            >
              📊 Admin
            </button>
          )}

          <button 
            onClick={handleLogout} 
            style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: 'var(--radius-md)', cursor: 'pointer', marginLeft: '8px', fontWeight: 'bold' }}
          >
            Cerrar Sesión
          </button>
        </div>
      </header>

      {/* Contenido Principal */}
      <main className="main-content">
        {tab === 'library' && <LibraryPage currentUserProfile={currentUserProfile} />}
        {tab === 'chat' && <ChatPage currentUserProfile={currentUserProfile} />}
        {tab === 'profile' && (
          <ProfilePage 
            userSession={userSession} 
            initialProfile={currentUserProfile} 
            onUpdateProfile={handleUpdateProfile} 
          />
        )}
        {tab === 'admin' && esAdmin && (
          <AdminDashboardPage currentUserProfile={currentUserProfile} />
        )}
      </main>

      {/* Navegación Inferior Móvil */}
      <nav className="mobile-nav">
        <button onClick={() => setTab('library')} className={tab === 'library' ? 'active' : ''}>
          <span style={{ fontSize: '18px' }}>📚</span>
          <span>Biblioteca</span>
        </button>
        <button onClick={() => setTab('chat')} className={tab === 'chat' ? 'active' : ''}>
          <span style={{ fontSize: '18px' }}>💬</span>
          <span>Guido</span>
        </button>
        <button onClick={() => setTab('profile')} className={tab === 'profile' ? 'active' : ''}>
          <span style={{ fontSize: '18px' }}>👤</span>
          <span>Perfil</span>
        </button>

        {esAdmin && (
          <button onClick={() => setTab('admin')} className={tab === 'admin' ? 'active' : ''}>
            <span style={{ fontSize: '18px' }}>📊</span>
            <span>Admin</span>
          </button>
        )}

        <button onClick={handleLogout} style={{ color: '#ef4444' }}>
          <span style={{ fontSize: '18px' }}>🚪</span>
          <span>Salir</span>
        </button>
      </nav>
    </div>
  );
}