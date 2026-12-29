// src/pages/LoginPage.jsx
import React, { useState } from 'react';
import { avatarOptions } from '../mock/mockData';
import { API_BASE_URL } from '../config';

const generosDisponibles = [
  'Ciencia Ficción',
  'Desarrollo Personal',
  'Novela Histórica',
  'Novela Romántica',
  'Literatura Juvenil',
  'Fantasía Épica',
  'Misterio / Thriller',
  'Ingeniería / Tecnología',
  'Filosofía',
  'Terror / Horror',
  'Biografía / Memorias',
  'Poesía'
];

export default function LoginPage({ onLogin, onRegister }) {
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nombre, setNombre] = useState('');
  const [metaSemanalDias, setMetaSemanalDias] = useState(5);
  const [generosFavoritos, setGenerosFavoritos] = useState(['Ciencia Ficción', 'Novela Romántica']);
  const [selectedAvatar, setSelectedAvatar] = useState(avatarOptions[0]?.src || '/images/Guido_app.png');

  const handleGenreToggle = (genero) => {
    if (generosFavoritos.includes(genero)) {
      setGenerosFavoritos(generosFavoritos.filter((g) => g !== genero));
    } else {
      setGenerosFavoritos([...generosFavoritos, genero]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const cleanEmail = email.trim();
    const cleanNombre = nombre.trim();

    if (isRegisterMode) {
      const newProfile = {
        nombre: cleanNombre,
        email: cleanEmail,
        password,
        avatarUrl: selectedAvatar,
        metaSemanalDias: Number(metaSemanalDias),
        generosFavoritos: generosFavoritos.length > 0 ? generosFavoritos : ['General']
      };

      try {
        const response = await fetch(`${API_BASE_URL}/api/usuarios/registro`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newProfile)
        });
        const data = await response.json();

        if (data.success) {
          onRegister(data.user);
        } else {
          alert(data.error || 'Error al registrar el usuario en la base de datos');
        }
      } catch (err) {
        console.error('Error al conectar con la API de registro:', err);
        alert('⚠️ No se pudo conectar con el servidor backend.');
      }
    } else {
      try {
        const response = await fetch(`${API_BASE_URL}/api/usuarios/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail, password })
        });
        const data = await response.json();

        if (data.success) {
          onLogin(data.user);
        } else {
          alert(`⚠️ ${data.error}`);
        }
      } catch (err) {
        console.error('Error al conectar con la API de login:', err);
        alert('⚠️ Error de conexión con el servidor de autenticación');
      }
    }
  };

  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--border-color)',
    fontSize: '16px',
    boxSizing: 'border-box'
  };

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100dvh',
        padding: '16px',
        paddingTop: 'calc(16px + env(safe-area-inset-top))',
        paddingBottom: 'calc(16px + env(safe-area-inset-bottom))',
        boxSizing: 'border-box'
      }}
    >
      <div
        style={{
          background: 'var(--card-bg)',
          borderRadius: 'var(--radius-lg)',
          padding: '28px 22px',
          width: '100%',
          maxWidth: '460px',
          boxShadow: 'var(--shadow-card)',
          border: '1px solid var(--border-color)',
          textAlign: 'center',
          boxSizing: 'border-box'
        }}
      >
        <div style={{ marginBottom: '12px' }}>
          <img
            src="/images/Guido_app_sin_fondo.png"
            alt="Guido Logo"
            style={{ width: '70px', height: '70px', objectFit: 'contain' }}
          />
        </div>

        {isRegisterMode && (
          <div
            style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              overflow: 'hidden',
              border: '3px solid #38bdf8',
              margin: '0 auto 16px auto',
              background: '#334155'
            }}
          >
            <img
              src={selectedAvatar}
              alt="Avatar Seleccionado"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
        )}

        <h2 style={{ margin: '0 0 4px 0', color: 'var(--text-main)', fontSize: '22px' }}>
          {isRegisterMode ? '📖 Crear Perfil Nuevo' : '🔐 Iniciar Sesión'}
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: 0, marginBottom: '20px' }}>
          {isRegisterMode
            ? 'Configura tus preferencias lectoras e ID de Lector'
            : 'Ingresa tus credenciales para acceder a tu Asistente de Lectura'}
        </p>

        <form onSubmit={handleSubmit} style={{ textAlign: 'left' }}>
          {isRegisterMode && (
            <>
              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: 'var(--text-main)', marginBottom: '8px' }}>
                  Elige tu Avatar de Mascota:
                </label>
                <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '12px' }}>
                  {avatarOptions.map((opt) => (
                    <div
                      key={opt.id}
                      onClick={() => setSelectedAvatar(opt.src)}
                      style={{
                        width: '54px',
                        height: '54px',
                        borderRadius: '50%',
                        overflow: 'hidden',
                        border: selectedAvatar === opt.src ? '3px solid var(--primary-blue)' : '2px solid var(--border-color)',
                        cursor: 'pointer',
                        boxShadow: selectedAvatar === opt.src ? '0 0 8px rgba(29, 110, 216, 0.4)' : 'none',
                        background: '#f1f5f9'
                      }}
                    >
                      <img src={opt.src} alt={opt.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: 'var(--text-main)', marginBottom: '4px' }}>
                  Nombre Completo
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Ana Pérez"
                  autoComplete="name"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: 'var(--text-main)', marginBottom: '4px' }}>
                  Meta Semanal (Días de lectura)
                </label>
                <input
                  type="number"
                  min="1"
                  max="7"
                  required
                  value={metaSemanalDias}
                  onChange={(e) => setMetaSemanalDias(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: 'var(--text-main)', marginBottom: '6px' }}>
                  Géneros Favoritos:
                </label>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '8px',
                    maxHeight: '160px',
                    overflowY: 'auto',
                    padding: '8px',
                    background: '#f8fafc',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-color)'
                  }}
                >
                  {generosDisponibles.map((g) => (
                    <label key={g} style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-main)', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={generosFavoritos.includes(g)}
                        onChange={() => handleGenreToggle(g)}
                      />
                      {g}
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}

          <div style={{ marginBottom: '14px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: 'var(--text-main)', marginBottom: '4px' }}>
              Correo Electrónico
            </label>
            <input
              type="email"
              required
              placeholder="correo@ejemplo.com"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: 'var(--text-main)', marginBottom: '4px' }}>
              Contraseña
            </label>
            <input
              type="password"
              required
              placeholder={isRegisterMode ? 'Crea una contraseña' : 'Tu contraseña'}
              autoComplete={isRegisterMode ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={inputStyle}
            />
          </div>

          <button
            type="submit"
            style={{
              width: '100%',
              background: 'var(--primary-blue)',
              color: '#fff',
              border: 'none',
              padding: '12px',
              borderRadius: 'var(--radius-md)',
              fontWeight: 'bold',
              fontSize: '15px',
              cursor: 'pointer'
            }}
          >
            {isRegisterMode ? 'Crear Perfil e Ingresar' : 'Ingresar a tu Asistente'}
          </button>
        </form>

        <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border-color)', fontSize: '13px', color: 'var(--text-muted)' }}>
          {isRegisterMode ? (
            <span>
              ¿Ya tienes cuenta?{' '}
              <button
                type="button"
                onClick={() => setIsRegisterMode(false)}
                style={{ background: 'none', border: 'none', color: 'var(--primary-blue)', fontWeight: 'bold', cursor: 'pointer', textDecoration: 'underline' }}
              >
                Iniciar Sesión
              </button>
            </span>
          ) : (
            <span>
              ¿Usuario nuevo?{' '}
              <button
                type="button"
                onClick={() => setIsRegisterMode(true)}
                style={{ background: 'none', border: 'none', color: 'var(--primary-blue)', fontWeight: 'bold', cursor: 'pointer', textDecoration: 'underline' }}
              >
                Crear Perfil Nuevo
              </button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}