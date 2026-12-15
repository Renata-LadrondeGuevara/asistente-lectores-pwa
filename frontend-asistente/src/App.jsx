// src/App.jsx
import React, { useState, useEffect } from 'react';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';
import LibraryPage from './pages/LibraryPage';
import ChatPage from './pages/ChatPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import { API_BASE_URL, VAPID_PUBLIC_KEY } from './config';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export default function App() {
  const [userSession, setUserSession] = useState(() => {
    try {
      const saved = localStorage.getItem('guido_user_session');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [currentUserProfile, setCurrentUserProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('guido_user_profile');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [tab, setTab] = useState('library');
  const [pushActivo, setPushActivo] = useState(false);

  // Verificar si este navegador/celular ya tiene suscripción Push activa
  useEffect(() => {
    if ('serviceWorker' in navigator && 'PushManager' in window) {
      navigator.serviceWorker.ready.then((reg) => {
        reg.pushManager.getSubscription().then((sub) => {
          setPushActivo(Boolean(sub));
        });
      });
    }
  }, [userSession]);

  const suscribirNotificacionesPush = async (usuarioId) => {
    if (!usuarioId || !('serviceWorker' in navigator) || !('PushManager' in window)) {
      alert('Tu navegador no soporta notificaciones Push. En iPhone debes agregar la app a la Pantalla de Inicio primero.');
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        alert('Permiso de notificaciones denegado en el navegador.');
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
        });
      }

      const res = await fetch(`${API_BASE_URL}/api/notificaciones/suscribir`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          usuarioId,
          subscription: subscription.toJSON()
        })
      });

      const data = await res.json();
      if (data.success) {
        setPushActivo(true);
        alert('¡Listo! Recibirás tu recordatorio diario a la hora de tu primer registro hasta cumplir tu meta semanal.');
      }
    } catch (err) {
      console.error('Error al suscribir notificaciones Push:', err);
      alert('No se pudo activar la notificación en este dispositivo.');
    }
  };

  // 📌 1. LOGIN CON REGISTRO DE RACHA DIARIA AUTOMÁTICO Y PERSISTENCIA
  const handleLogin = async (userData) => {
    const sessionObj = { email: userData.email };
    setUserSession(sessionObj);
    setCurrentUserProfile(userData);
    localStorage.setItem('guido_user_session', JSON.stringify(sessionObj));
    localStorage.setItem('guido_user_profile', JSON.stringify(userData));

    if (!userData?.id) return;

    try {
      const res = await fetch(`${API_BASE_URL}/api/usuarios/${userData.id}/registrar-dia`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (data.success) {
        setCurrentUserProfile((prev) => {
          const updated = { ...prev, diasLeidosEstaSemana: data.diasLeidosEstaSemana };
          localStorage.setItem('guido_user_profile', JSON.stringify(updated));
          return updated;
        });
      }
    } catch (err) {
      console.warn('No se pudo actualizar la racha diaria automáticamente:', err);
    }
  };

  // 📌 2. REGISTRO
  const handleRegister = (newProfileData) => {
    const sessionObj = { email: newProfileData.email };
    setUserSession(sessionObj);
    setCurrentUserProfile(newProfileData);
    localStorage.setItem('guido_user_session', JSON.stringify(sessionObj));
    localStorage.setItem('guido_user_profile', JSON.stringify(newProfileData));
  };

  const handleUpdateProfile = (updatedProfile) => {
    setCurrentUserProfile(updatedProfile);
    localStorage.setItem('guido_user_profile', JSON.stringify(updatedProfile));
  };

  const handleLogout = () => {
    setUserSession(null);
    setCurrentUserProfile(null);
    localStorage.removeItem('guido_user_session');
    localStorage.removeItem('guido_user_profile');
    setTab('library');
  };

  if (!userSession) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-app)' }}>
        <LoginPage onLogin={handleLogin} onRegister={handleRegister} />
      </div>
    );
  }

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

          <button
            onClick={() => suscribirNotificacionesPush(currentUserProfile?.id)}
            title="Activar recordatorios diarios"
            style={{
              background: pushActivo ? '#059669' : 'rgba(255,255,255,0.12)',
              color: '#fff',
              border: '1px solid rgba(255,255,255,0.25)',
              padding: '6px 12px',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
          >
            {pushActivo ? '🔔 Avisos ON' : '🔕 Activar avisos'}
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
        <button
          onClick={() => suscribirNotificacionesPush(currentUserProfile?.id)}
          style={{ color: pushActivo ? '#10b981' : 'inherit' }}
        >
          <span style={{ fontSize: '18px' }}>{pushActivo ? '🔔' : '🔕'}</span>
          <span>Avisos</span>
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