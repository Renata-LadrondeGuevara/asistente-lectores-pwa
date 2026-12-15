cd /Users/renataladrondeguevara/Documents/asistente-lectores-pwa

cat << 'EOF' > frontend-asistente/src/pages/AdminDashboardPage.jsx
// src/pages/AdminDashboardPage.jsx
import React, { useEffect, useState } from 'react';
import { API_BASE_URL } from '../config';

export default function AdminDashboardPage({ currentUserProfile }) {
  const [data, setData] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!currentUserProfile?.id) return;

    const cargarResumen = async () => {
      try {
        setCargando(true);
        const res = await fetch(`${API_BASE_URL}/api/admin/resumen/${currentUserProfile.id}`);
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.error || 'No se pudo cargar el panel de administración');
        }
        setData(json);
      } catch (err) {
        setError(err.message);
      } finally {
        setCargando(false);
      }
    };

    cargarResumen();
  }, [currentUserProfile]);

  const exportarCSV = () => {
    if (!data?.usuarios?.length) return;
    const encabezados = [
      'ID',
      'Nombre',
      'Correo',
      'Rol',
      'Nivel',
      'Puntos',
      'Dias_Activos',
      'Libros_Registrados',
      'Libros_Terminados',
      'Paginas_Leidas',
      'Interacciones_Guido'
    ];
    const filas = data.usuarios.map((u) => [
      u.id,
      `"${u.nombre}"`,
      u.email,
      u.rol,
      u.nivel_lector,
      u.puntos_acumulados,
      u.dias_leidos,
      u.total_libros,
      u.libros_terminados,
      u.paginas_leidas,
      u.interacciones_guido
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [encabezados.join(','), ...filas.map((f) => f.join(','))].join('\n');

    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `metricas_lectores_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (cargando) {
    return (
      <div style={{ padding: '32px', textAlign: 'center', color: '#475569' }}>
        Cargando métricas globales de lectores...
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ maxWidth: '720px', margin: '24px auto', padding: '20px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '14px', color: '#b91c1c' }}>
        <strong>Acceso restringido:</strong> {error}
      </div>
    );
  }

  const { resumen, distribucionNiveles, actividadDiaria, usuarios } = data;
  const maxInteracciones = Math.max(...actividadDiaria.map((d) => d.interacciones), 1);

  return (
    <div style={{ maxWidth: '1040px', margin: '0 auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Banner Superior Oscuro (estilo ProfilePage) */}
      <div style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', color: '#fff', borderRadius: '18px', padding: '24px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '16px', boxShadow: '0 4px 14px rgba(15, 23, 42, 0.15)' }}>
        <div>
          <span style={{ display: 'inline-block', backgroundColor: '#d97706', color: '#fff', fontSize: '11px', fontWeight: 'bold', padding: '4px 10px', borderRadius: '999px', marginBottom: '8px' }}>
            PANEL ADMINISTRATIVO • EVALUACIÓN PILOTO
          </span>
          <h2 style={{ margin: '0 0 6px 0', fontSize: '22px' }}>Resumen de Métricas de Usuarios</h2>
          <p style={{ margin: 0, fontSize: '13px', color: '#cbd5e1' }}>
            Monitoreo global de actividad lectora, gamificación e interacciones con Guido
          </p>
        </div>

        <button
          onClick={exportarCSV}
          style={{ backgroundColor: '#10b981', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '12px', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' }}
        >
          📥 Exportar reporte
        </button>
      </div>

      {/* Tarjetas KPI */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
        <div style={{ backgroundColor: '#eff6ff', border: '1px solid #dbeafe', borderRadius: '14px', padding: '16px', textAlign: 'center' }}>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#1d4ed8' }}>{resumen.totalUsuarios}</div>
          <div style={{ fontSize: '12px', color: '#475569', marginTop: '4px' }}>Lectores registrados</div>
        </div>
        <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #dcfce7', borderRadius: '14px', padding: '16px', textAlign: 'center' }}>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#15803d' }}>
            {resumen.librosTerminados} / {resumen.totalLibros}
          </div>
          <div style={{ fontSize: '12px', color: '#475569', marginTop: '4px' }}>Libros terminados</div>
        </div>
        <div style={{ backgroundColor: '#fff7ed', border: '1px solid #ffedd5', borderRadius: '14px', padding: '16px', textAlign: 'center' }}>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#c2410c' }}>{resumen.paginasTotales}</div>
          <div style={{ fontSize: '12px', color: '#475569', marginTop: '4px' }}>Páginas leídas</div>
        </div>
        <div style={{ backgroundColor: '#faf5ff', border: '1px solid #f3e8ff', borderRadius: '14px', padding: '16px', textAlign: 'center' }}>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#7e22ce' }}>{resumen.interaccionesTotales}</div>
          <div style={{ fontSize: '12px', color: '#475569', marginTop: '4px' }}>Interacciones Guido</div>
        </div>
        <div style={{ backgroundColor: '#fefce8', border: '1px solid #fef08a', borderRadius: '14px', padding: '16px', textAlign: 'center' }}>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#a16207' }}>{resumen.retosCompletadosTotales}</div>
          <div style={{ fontSize: '12px', color: '#475569', marginTop: '4px' }}>Retos completados</div>
        </div>
        <div style={{ backgroundColor: '#eef2ff', border: '1px solid #e0e7ff', borderRadius: '14px', padding: '16px', textAlign: 'center' }}>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#4338ca' }}>{resumen.puntosTotales}</div>
          <div style={{ fontSize: '12px', color: '#475569', marginTop: '4px' }}>Puntos globales</div>
        </div>
      </div>

      {/* Gráficas: Distribución por Nivel y Frecuencia Diaria */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px' }}>
          <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', color: '#1e293b' }}>
            Distribución por Nivel de Lector
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {distribucionNiveles.map((item) => {
              const porcentaje =
                resumen.totalUsuarios > 0
                  ? Math.round((item.cantidad / resumen.totalUsuarios) * 100)
                  : 0;
              return (
                <div key={item.nivel}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '6px' }}>
                    <span style={{ fontWeight: 'bold', color: '#334155' }}>{item.nivel}</span>
                    <span style={{ color: '#64748b' }}>
                      {item.cantidad} lector(es) ({porcentaje}%)
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '10px', backgroundColor: '#f1f5f9', borderRadius: '999px', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${porcentaje}%`,
                        height: '100%',
                        backgroundColor: 'var(--primary-blue, #2563eb)',
                        borderRadius: '999px'
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px' }}>
          <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', color: '#1e293b' }}>
            Frecuencia Global de Interacción con Guido
          </h3>
          {actividadDiaria.length === 0 ? (
            <p style={{ fontSize: '13px', color: '#64748b' }}>Aún no hay interacciones registradas.</p>
          ) : (
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '12px', height: '140px', paddingTop: '20px', borderBottom: '1px solid #e2e8f0' }}>
              {actividadDiaria.map((d) => {
                const altura = Math.max((d.interacciones / maxInteracciones) * 100, 14);
                return (
                  <div key={d.dia} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                    <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#2563eb', marginBottom: '4px' }}>
                      {d.interacciones}
                    </span>
                    <div
                      style={{
                        width: '100%',
                        maxWidth: '34px',
                        height: `${altura}%`,
                        backgroundColor: '#2563eb',
                        borderRadius: '6px 6px 0 0'
                      }}
                      title={`${d.interacciones} mensajes (${d.usuarios_activos} usuarios)`}
                    />
                    <span style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>{d.dia}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Tabla de Desglose Individual */}
      <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '16px', overflow: 'hidden' }}>
        <div style={{ padding: '18px 20px', borderBottom: '1px solid #e2e8f0' }}>
          <h3 style={{ margin: 0, fontSize: '16px', color: '#1e293b' }}>Desglose Individual por Lector</h3>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8fafc', color: '#475569', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '12px 16px' }}>Lector</th>
                <th style={{ padding: '12px 16px' }}>Nivel</th>
                <th style={{ padding: '12px 16px' }}>Puntos</th>
                <th style={{ padding: '12px 16px' }}>Libros (Term/Tot)</th>
                <th style={{ padding: '12px 16px' }}>Páginas</th>
                <th style={{ padding: '12px 16px' }}>Días Activos</th>
                <th style={{ padding: '12px 16px' }}>Chats Guido</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ fontWeight: 'bold', color: '#1e293b' }}>
                      {u.nombre}{' '}
                      {u.rol === 'admin' && (
                        <span style={{ marginLeft: '6px', fontSize: '10px', backgroundColor: '#fef3c7', color: '#92400e', padding: '2px 8px', borderRadius: '999px' }}>
                          Admin
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>{u.email}</div>
                  </td>
                  <td style={{ padding: '12px 16px', fontWeight: '600', color: '#334155' }}>{u.nivel_lector}</td>
                  <td style={{ padding: '12px 16px', fontWeight: 'bold', color: '#2563eb' }}>{u.puntos_acumulados} pts</td>
                  <td style={{ padding: '12px 16px' }}>{u.libros_terminados} / {u.total_libros}</td>
                  <td style={{ padding: '12px 16px' }}>{u.paginas_leidas}</td>
                  <td style={{ padding: '12px 16px' }}>{u.dias_leidos} d</td>
                  <td style={{ padding: '12px 16px', fontWeight: 'bold', color: '#7e22ce' }}>{u.interacciones_guido}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
EOF

