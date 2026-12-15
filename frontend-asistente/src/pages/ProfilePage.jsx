cd /Users/renataladrondeguevara/Documents/asistente-lectores-pwa

cat << 'EOF' > frontend-asistente/src/pages/ProfilePage.jsx
// src/pages/ProfilePage.jsx
import React, { useState, useEffect } from 'react';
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

const defaultEmptyProfile = {
  nombre: 'Mariana Renata Ladrón de Guevara Vilchis',
  carrera: 'Ingeniería en Telemática (UPIITA-IPN)',
  email: '',
  avatarUrl: '/images/Guido_app.png',
  metaSemanalDias: 5,
  diasLeidosEstaSemana: 0,
  nivelLector: 'Principiante',
  generosFavoritos: []
};

export default function ProfilePage({ userSession, initialProfile, onUpdateProfile }) {
  const [profile, setProfile] = useState(() => initialProfile || defaultEmptyProfile);
  const [editMode, setEditMode] = useState(false);
  const [password, setPassword] = useState('');

  // Estados para Gamificación y Reportes
  const [gamificacion, setGamificacion] = useState(null);
  const [reportes, setReportes] = useState(null);
  const [cargandoMetricas, setCargandoMetricas] = useState(true);

  useEffect(() => {
    if (initialProfile) {
      setProfile(initialProfile);
    }
  }, [initialProfile]);

  useEffect(() => {
    const userId = profile?.id || initialProfile?.id;
    if (!userId) return;

    const cargarGamificacionYReportes = async () => {
      setCargandoMetricas(true);
      try {
        const res = await fetch(`${API_BASE_URL}/api/gamificacion/${userId}`);
        const data = await res.json();
        if (data.success) {
          setGamificacion(data.gamificacion);
          setReportes(data.reportes);
          setProfile((prev) => ({
            ...prev,
            nivelLector: data.gamificacion.nivelLector
          }));
        }
      } catch (err) {
        console.error('Error cargando gamificación y reportes:', err);
      } finally {
        setCargandoMetricas(false);
      }
    };

    cargarGamificacionYReportes();
  }, [profile?.id, initialProfile?.id]);

  const handleGenreToggle = (genero) => {
    const actuales = Array.isArray(profile.generosFavoritos) ? profile.generosFavoritos : [];
    if (actuales.includes(genero)) {
      setProfile({
        ...profile,
        generosFavoritos: actuales.filter((g) => g !== genero)
      });
    } else {
      setProfile({
        ...profile,
        generosFavoritos: [...actuales, genero]
      });
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch(`${API_BASE_URL}/api/usuarios/${profile.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: profile.nombre,
          carrera: profile.carrera,
          avatarUrl: profile.avatarUrl,
          metaSemanalDias: Number(profile.metaSemanalDias),
          nivelLector: profile.nivelLector,
          generosFavoritos: profile.generosFavoritos,
          ...(password ? { password } : {})
        })
      });

      const data = await response.json();

      if (data.success) {
        setProfile(data.user);
        if (onUpdateProfile) onUpdateProfile(data.user);
        setPassword('');
        setEditMode(false);
        alert('Perfil actualizado exitosamente en PostgreSQL.');
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch (err) {
      console.error('Error al actualizar el perfil en la BD:', err);
      alert('No se pudo conectar con el servidor backend.');
    }
  };

  const puntos = gamificacion?.puntosAcumulados ?? 0;
  const metaNivel = gamificacion?.puntosSiguienteNivel ?? 200;
  const porcentajeNivel = metaNivel > 0 ? Math.min(100, Math.round((puntos / metaNivel) * 100)) : 100;

  return (
    <div style={{ maxWidth: '780px', margin: '24px auto', padding: '0 16px 48px 16px', fontFamily: 'sans-serif' }}>
      
      {/* 1. Credencial ID Lector + Placa de Nivel (Tabla 9) */}
      <div style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', color: '#fff', borderRadius: 'var(--radius-lg)', padding: '24px', boxShadow: 'var(--shadow-card)', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px', flexWrap: 'wrap' }}>
          <div style={{ width: '76px', height: '76px', borderRadius: '50%', overflow: 'hidden', border: '3px solid #38bdf8', background: '#334155', flexShrink: 0 }}>
            <img
              src={profile.avatarUrl || '/images/Guido_app.png'}
              alt="Avatar ID Lector"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>

          <div style={{ flex: 1, minWidth: '200px' }}>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '11px', background: 'var(--accent-orange, #f97316)', color: '#fff', padding: '3px 10px', borderRadius: '12px', fontWeight: 'bold', textTransform: 'uppercase' }}>
                ID Lector • IPN
              </span>
              <span style={{ fontSize: '11px', background: '#0284c7', color: '#fff', padding: '3px 10px', borderRadius: '12px', fontWeight: 'bold' }}>
                {puntos} pts acumulados
              </span>
            </div>
            <h2 style={{ margin: '6px 0 2px 0', fontSize: '20px' }}>
              {profile.nombre || 'Mariana Renata Ladrón de Guevara Vilchis'}
            </h2>
            <p style={{ margin: 0, color: '#94a3b8', fontSize: '13px' }}>
              {profile.email || 'mariana.ladron@ipn.mx'}
            </p>
          </div>
        </div>

        {/* Barra de Progreso hacia siguiente rango con Placa Gráfica */}
        {gamificacion && (
          <div style={{ marginTop: '18px', paddingTop: '14px', borderTop: '1px solid rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', gap: '16px' }}>
            <img
              src={gamificacion.nivelImagenUrl || '/images/niveles/principiante.png'}
              alt={`Nivel ${gamificacion.nivelLector}`}
              onError={(e) => { e.currentTarget.src = '/images/Guido_app_sin_fondo.png'; }}
              style={{
                width: '72px',
                height: '72px',
                objectFit: 'contain',
                background: '#ffffff',
                borderRadius: '14px',
                padding: '4px',
                boxShadow: '0 4px 10px rgba(0,0,0,0.25)',
                flexShrink: 0
              }}
            />
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '6px' }}>
                <span>Nivel actual: <strong style={{ color: '#38bdf8' }}>{gamificacion.nivelLector}</strong></span>
                <span style={{ color: '#cbd5e1' }}>
                  {gamificacion.siguienteNivel === 'Nivel Máximo'
                    ? 'Rango máximo alcanzado'
                    : `${puntos} / ${metaNivel} pts para ${gamificacion.siguienteNivel}`}
                </span>
              </div>
              <div style={{ width: '100%', height: '8px', background: '#334155', borderRadius: '999px', overflow: 'hidden' }}>
                <div style={{ width: `${porcentajeNivel}%`, height: '100%', background: 'linear-gradient(90deg, #38bdf8, #22c55e)', transition: 'width 0.4s ease' }} />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 2. Módulo de Reportes: Métricas de Hábito Lector y Uso */}
      <div style={{ background: 'var(--card-bg)', borderRadius: 'var(--radius-lg)', padding: '20px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-card)', marginBottom: '20px' }}>
        <h3 style={{ margin: '0 0 14px 0', color: 'var(--text-main)', fontSize: '17px' }}>
          Reporte de Progreso y Actividad Lectora
        </h3>

        {cargandoMetricas ? (
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Cargando métricas desde Neon.tech...</p>
        ) : reportes ? (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: '12px', marginBottom: '18px' }}>
              <div style={{ background: '#f0f9ff', padding: '14px 10px', borderRadius: 'var(--radius-md)', border: '1px solid #bae6fd', textAlign: 'center' }}>
                <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#0369a1' }}>{reportes.paginasLeidas}</div>
                <div style={{ fontSize: '12px', color: '#475569', marginTop: '2px' }}>Páginas leídas</div>
              </div>

              <div style={{ background: '#f0fdf4', padding: '14px 10px', borderRadius: 'var(--radius-md)', border: '1px solid #bbf7d0', textAlign: 'center' }}>
                <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#15803d' }}>
                  {reportes.librosTerminados} / {reportes.totalLibros}
                </div>
                <div style={{ fontSize: '12px', color: '#475569', marginTop: '2px' }}>Libros terminados</div>
              </div>

              <div style={{ background: '#fff7ed', padding: '14px 10px', borderRadius: 'var(--radius-md)', border: '1px solid #fed7aa', textAlign: 'center' }}>
                <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#c2410c' }}>
                  {reportes.diasRachaSemanal} / {reportes.metaSemanal}
                </div>
                <div style={{ fontSize: '12px', color: '#475569', marginTop: '2px' }}>Días meta semanal</div>
              </div>

              <div style={{ background: '#faf5ff', padding: '14px 10px', borderRadius: 'var(--radius-md)', border: '1px solid #e9d5ff', textAlign: 'center' }}>
                <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#7e22ce' }}>{reportes.totalInteraccionesGuido}</div>
                <div style={{ fontSize: '12px', color: '#475569', marginTop: '2px' }}>Interacciones con Guido</div>
              </div>
            </div>

            {reportes.actividadReciente && reportes.actividadReciente.length > 0 && (
              <div style={{ background: '#f8fafc', padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#334155', marginBottom: '10px' }}>
                  Frecuencia de interacción diaria con Guido
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '12px', height: '90px', paddingTop: '10px' }}>
                  {reportes.actividadReciente.map((item, idx) => {
                    const altura = Math.min(70, Math.max(14, Number(item.interacciones_chat) * 14));
                    return (
                      <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#0284c7' }}>{item.interacciones_chat}</span>
                        <div style={{ width: '100%', maxWidth: '34px', height: `${altura}px`, background: 'var(--primary-blue, #0284c7)', borderRadius: '6px 6px 0 0' }} />
                        <span style={{ fontSize: '10px', color: '#64748b' }}>{item.dia}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        ) : (
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No se pudieron cargar los reportes.</p>
        )}
      </div>

      {/* 3. Módulo de Gamificación: Catálogo de Retos (Tabla 7) e Insignias (Tabla 8) */}
      {gamificacion && (
        <div style={{ background: 'var(--card-bg)', borderRadius: 'var(--radius-lg)', padding: '20px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-card)', marginBottom: '20px' }}>
          <h3 style={{ margin: '0 0 14px 0', color: 'var(--text-main)', fontSize: '17px' }}>
            Retos Activos y Logros
          </h3>

          {/* Lista de Retos (Tabla 7) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '22px' }}>
            {gamificacion.retos.map((reto) => (
              <div
                key={reto.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-md)',
                  background: reto.completado ? '#f0fdf4' : '#f8fafc',
                  border: reto.completado ? '1px solid #86efac' : '1px solid #e2e8f0',
                  gap: '12px'
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '14px', fontWeight: 'bold', color: '#0f172a' }}>
                      {reto.titulo}
                    </span>
                    <span style={{ fontSize: '10px', background: '#e2e8f0', color: '#334155', padding: '2px 7px', borderRadius: '8px', fontWeight: '600' }}>
                      {reto.frecuencia}
                    </span>
                  </div>
                  <div style={{ fontSize: '12px', color: '#475569', marginTop: '3px' }}>{reto.descripcion}</div>
                  <div style={{ fontSize: '11px', color: reto.completado ? '#15803d' : '#0369a1', fontWeight: '600', marginTop: '4px' }}>
                    {reto.completado ? 'Completado • ' : 'En curso • '}
                    {reto.progresoTexto}
                  </div>
                </div>

                <span style={{
                  background: reto.completado ? '#16a34a' : '#e0f2fe',
                  color: reto.completado ? '#ffffff' : '#0369a1',
                  padding: '5px 11px',
                  borderRadius: '999px',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  whiteSpace: 'nowrap'
                }}>
                  +{reto.puntos} pts
                </span>
              </div>
            ))}
          </div>

          {/* Vitrina de Insignias con Ilustraciones (Tabla 8) */}
          <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#0f172a', marginBottom: '12px' }}>
            Insignias de Lector
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
            {gamificacion.insignias.map((insignia) => (
              <div
                key={insignia.id}
                style={{
                  padding: '14px 10px',
                  borderRadius: 'var(--radius-md)',
                  border: insignia.desbloqueado ? '2px solid #facc15' : '1px dashed #cbd5e1',
                  background: insignia.desbloqueado ? '#fefce8' : '#f8fafc',
                  textAlign: 'center',
                  transition: 'all 0.3s ease'
                }}
              >
                <div style={{
                  width: '96px',
                  height: '96px',
                  margin: '0 auto 8px auto',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <img
                    src={insignia.imagenUrl}
                    alt={insignia.titulo}
                    onError={(e) => { e.currentTarget.src = '/images/Guido_app_sin_fondo.png'; }}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      filter: insignia.desbloqueado
                        ? 'drop-shadow(0 4px 6px rgba(0,0,0,0.12))'
                        : 'grayscale(100%) opacity(0.42)'
                    }}
                  />
                </div>
                <div style={{ fontSize: '13px', fontWeight: 'bold', color: insignia.desbloqueado ? '#0f172a' : '#64748b' }}>
                  {insignia.titulo}
                </div>
                <div style={{ fontSize: '11px', color: '#475569', marginTop: '3px' }}>
                  {insignia.descripcion}
                </div>
                <span style={{
                  display: 'inline-block',
                  marginTop: '7px',
                  fontSize: '10px',
                  fontWeight: 'bold',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  background: insignia.desbloqueado ? '#16a34a' : '#e2e8f0',
                  color: insignia.desbloqueado ? '#ffffff' : '#64748b'
                }}>
                  {insignia.desbloqueado ? 'Desbloqueada' : 'Bloqueada'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Configuración del Lector */}
      <div style={{ background: 'var(--card-bg)', borderRadius: 'var(--radius-lg)', padding: '24px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-card)' }}>
        <h3 style={{ margin: '0 0 16px 0', color: 'var(--text-main)' }}>Configuración del Lector</h3>

        {!editMode ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '14px', color: 'var(--text-main)' }}>
            <p><strong>Correo electrónico:</strong> {profile.email}</p>
            <p><strong>Nivel Actual:</strong> <span style={{ color: 'var(--primary-blue)', fontWeight: 'bold' }}>{profile.nivelLector || 'Principiante'}</span></p>
            <p><strong>Meta semanal:</strong> {profile.metaSemanalDias} días a la semana ({profile.diasLeidosEstaSemana || 0} completados)</p>
            <p><strong>Géneros Favoritos:</strong> {Array.isArray(profile.generosFavoritos) ? profile.generosFavoritos.join(', ') : profile.generosFavoritos}</p>
            <p><strong>Contraseña:</strong> ••••••••</p>

            <button
              onClick={() => setEditMode(true)}
              style={{ marginTop: '12px', background: 'var(--primary-blue)', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: 'var(--radius-md)', fontWeight: 'bold', cursor: 'pointer', width: 'fit-content' }}
            >
              Editar Información y Avatar
            </button>
          </div>
        ) : (
          <form onSubmit={handleSave}>
            <div style={{ marginBottom: '18px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', marginBottom: '8px' }}>Cambiar Avatar:</label>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                {avatarOptions.map((opt) => (
                  <div
                    key={opt.id}
                    onClick={() => setProfile({ ...profile, avatarUrl: opt.src })}
                    style={{
                      width: '54px',
                      height: '54px',
                      borderRadius: '50%',
                      overflow: 'hidden',
                      border: profile.avatarUrl === opt.src ? '3px solid var(--primary-blue)' : '2px solid var(--border-color)',
                      cursor: 'pointer',
                      background: '#f1f5f9'
                    }}
                  >
                    <img src={opt.src} alt={opt.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', marginBottom: '4px' }}>Nombre Completo</label>
              <input
                type="text"
                value={profile.nombre}
                onChange={(e) => setProfile({ ...profile, nombre: e.target.value })}
                style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', marginBottom: '4px' }}>Meta Semanal (Días)</label>
              <input
                type="number"
                min="1"
                max="7"
                value={profile.metaSemanalDias}
                onChange={(e) => setProfile({ ...profile, metaSemanalDias: Number(e.target.value) })}
                style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ marginBottom: '18px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', marginBottom: '6px' }}>Preferencias de Lectura (Géneros Favoritos):</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', maxHeight: '160px', overflowY: 'auto', padding: '10px', background: '#f8fafc', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                {generosDisponibles.map((g) => {
                  const esFavorito = Array.isArray(profile.generosFavoritos) && profile.generosFavoritos.includes(g);
                  return (
                    <label key={g} style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-main)', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={esFavorito}
                        onChange={() => handleGenreToggle(g)}
                      />
                      {g}
                    </label>
                  );
                })}
              </div>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', marginBottom: '4px' }}>Nueva Contraseña (Opcional)</label>
              <input
                type="password"
                placeholder="Dejar en blanco si no deseas cambiarla"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
              <button type="submit" style={{ background: 'var(--accent-green)', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: 'var(--radius-md)', fontWeight: 'bold', cursor: 'pointer' }}>
                Guardar Cambios
              </button>
              <button type="button" onClick={() => setEditMode(false)} style={{ background: '#cbd5e1', color: 'var(--text-main)', border: 'none', padding: '10px 18px', borderRadius: 'var(--radius-md)', fontWeight: 'bold', cursor: 'pointer' }}>
                Cancelar
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
EOF
