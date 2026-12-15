// src/pages/LibraryPage.jsx
import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../config'; // En App.jsx usa './config'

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

export default function LibraryPage({ currentUserProfile }) {
  const [libros, setLibros] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [isOfflineMode, setIsOfflineMode] = useState(!navigator.onLine);


  // Formulario nuevo libro
  const [titulo, setTitulo] = useState('');
  const [autor, setAutor] = useState('');
  const [genero, setGenero] = useState(generosDisponibles[0]);
  const [totalPaginas, setTotalPaginas] = useState('');
  const [paginaActual, setPaginaActual] = useState('0');

  const usuarioId = currentUserProfile?.id || 1;

  // Escuchar estado de red
  useEffect(() => {
    const handleOnline = () => setIsOfflineMode(false);
    const handleOffline = () => setIsOfflineMode(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Cargar Libros de PostgreSQL o localStorage si está Offline
  useEffect(() => {
    const fetchLibros = async () => {
      setLoading(true);
      try {
        const response = await fetch(`${API_BASE_URL}/api/libros/${usuarioId}`);
        const data = await response.json();

        if (data.success) {
          setLibros(data.libros);
          localStorage.setItem(`libros_offline_${usuarioId}`, JSON.stringify(data.libros));
        } else {
          loadOfflineBackup();
        }
      } catch (err) {
        console.warn('Backend inalcanzable. Cargando vista offline local...', err);
        loadOfflineBackup();
      } finally {
        setLoading(false);
      }
    };

    fetchLibros();
  }, [usuarioId]);

  const loadOfflineBackup = () => {
    const cached = localStorage.getItem(`libros_offline_${usuarioId}`);
    if (cached) {
      setLibros(JSON.parse(cached));
    } else {
      setLibros([]);
    }
  };

  // Guardar Nuevo Libro
  const handleAddBook = async (e) => {
    e.preventDefault();
    if (!titulo || !autor || !totalPaginas) return;

    const newBookData = {
      usuarioId,
      titulo,
      autor,
      genero,
      totalPaginas: Number(totalPaginas),
      paginaActual: Number(paginaActual)
    };

    try {
      const response = await fetch(`${API_BASE_URL}/api/libros`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newBookData)
      });
      const data = await response.json();

      if (data.success) {
        const updatedList = [data.libro, ...libros];
        setLibros(updatedList);
        localStorage.setItem(`libros_offline_${usuarioId}`, JSON.stringify(updatedList));
      } else {
        alert('Error al guardar el libro');
      }
    } catch (err) {
      console.error('Error enviando nuevo libro:', err);
      const localBook = {
        id: Date.now(),
        ...newBookData,
        porcentaje: Math.min(100, Math.round((Number(paginaActual) / Number(totalPaginas)) * 100)),
        estado: Number(paginaActual) >= Number(totalPaginas) ? 'Terminado' : 'Leyendo'
      };
      const updatedList = [localBook, ...libros];
      setLibros(updatedList);
      localStorage.setItem(`libros_offline_${usuarioId}`, JSON.stringify(updatedList));
    }

    // Resetear formulario
    setTitulo('');
    setAutor('');
    setTotalPaginas('');
    setPaginaActual('0');
    setGenero(generosDisponibles[0]);
    setShowModal(false);
  };

  // ELIMINAR LIBRO
  const handleDeleteBook = async (libroId, tituloLibro) => {
    if (!window.confirm(`¿Estás segura de eliminar "${tituloLibro}" de tu biblioteca?`)) return;

    const updatedLibros = libros.filter(l => l.id !== libroId);
    setLibros(updatedLibros);
    localStorage.setItem(`libros_offline_${usuarioId}`, JSON.stringify(updatedLibros));

    try {
      await fetch(`${API_BASE_URL}/api/libros/${libroId}`, {
        method: 'DELETE'
      });
    } catch (err) {
      console.warn('Libro eliminado únicamente en modo Offline');
    }
  };

  // Actualizar Páginas Leídas
  const handleUpdateProgress = async (libroId, nuevaPagina, totalPaginas) => {
    const pag = Math.min(Number(totalPaginas), Math.max(0, Number(nuevaPagina)));

    const updatedLibros = libros.map(l => {
      if (l.id === libroId) {
        const porc = Math.min(100, Math.round((pag / totalPaginas) * 100));
        return { ...l, paginaActual: pag, porcentaje: porc, estado: porc === 100 ? 'Terminado' : 'Leyendo' };
      }
      return l;
    });

    setLibros(updatedLibros);
    localStorage.setItem(`libros_offline_${usuarioId}`, JSON.stringify(updatedLibros));

    try {
      await fetch(`${API_BASE_URL}/api/libros/${libroId}/progreso`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paginaActual: pag, totalPaginas })
      });
    } catch (err) {
      console.warn('Avance guardado localmente (Offline)');
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '20px auto', padding: '0 16px', fontFamily: 'sans-serif' }}>
      
      {/* Indicador de Estado de Red / Vista Offline */}
      {isOfflineMode && (
        <div style={{ background: '#fef3c7', color: '#92400e', padding: '10px 14px', borderRadius: 'var(--radius-md)', marginBottom: '16px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px', border: '1px solid #fde68a' }}>
          <span>📡</span>
          <span><strong>Modo Offline Activo:</strong> Estás viendo los libros guardados localmente.</span>
        </div>
      )}

      {/* Encabezado y Botón Agregar alineados a los extremos */}
      <div style={{ 
        display: 'flex',  
        alignItems: 'center', 
        marginBottom: '20px',
        background: 'rgba(255, 255, 255, 0.85)', 
        backdropFilter: 'blur(8px)',
        padding: '16px 24px',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid rgba(255, 255, 255, 0.6)',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
        width: '100%',
        boxSizing: 'border-box'
      }}>
        <div>
          <h2 style={{ margin: 0, color: '#0f172a', fontSize: '22px', fontWeight: 'bold' }}>
            📖 Mi Biblioteca
          </h2>
          <p style={{ margin: '4px 0 0 0', color: '#475569', fontSize: '13px' }}>
            Gestiona tus lecturas y registra tu progreso diario
          </p>
        </div>
        
        <button 
          onClick={() => setShowModal(true)} 
          style={{ 
            marginLeft: 'auto',
            background: 'var(--primary-blue)', 
            color: '#fff', 
            border: 'none', 
            padding: '10px 18px', 
            borderRadius: 'var(--radius-md)', 
            fontWeight: 'bold', 
            cursor: 'pointer', 
            fontSize: '14px',
            boxShadow: '0 2px 6px rgba(14, 165, 233, 0.3)',
            flexShrink: 0
          }}
        >
          + Agregar Libro
        </button>
      </div>

      {/* Lista de Libros */}
      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Cargando tus lecturas...</p>
      ) : libros.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px 20px', background: 'var(--card-bg)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)' }}>
          <p style={{ fontSize: '16px', color: 'var(--text-muted)', margin: 0 }}>Aún no has registrado ningún libro en tu biblioteca.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '16px' }}>
          {libros.map((libro) => (
            <div key={libro.id} style={{ background: 'var(--card-bg)', borderRadius: 'var(--radius-lg)', padding: '18px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-card)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <span style={{ fontSize: '11px', background: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: '10px', fontWeight: 'bold' }}>
                    {libro.genero}
                  </span>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 'bold', color: libro.estado === 'Terminado' ? '#16a34a' : 'var(--primary-blue)' }}>
                      {libro.estado}
                    </span>
                    
                    <button 
                      onClick={() => handleDeleteBook(libro.id, libro.titulo)}
                      title="Eliminar libro"
                      style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '14px', padding: '0 2px', opacity: 0.7 }}
                    >
                      🗑️
                    </button>
                  </div>
                </div>

                <h3 style={{ margin: '4px 0', fontSize: '16px', color: 'var(--text-main)' }}>{libro.titulo}</h3>
                <p style={{ margin: '0 0 14px 0', fontSize: '13px', color: 'var(--text-muted)' }}>Autor: {libro.autor}</p>

                {/* Barra de Progreso Lector */}
                <div style={{ marginBottom: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-main)', marginBottom: '4px' }}>
                    <span>Progreso: {libro.porcentaje}%</span>
                    <span>{libro.paginaActual} / {libro.totalPaginas} pág.</span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${libro.porcentaje}%`, height: '100%', background: libro.porcentaje === 100 ? '#22c55e' : 'var(--primary-blue)', transition: 'width 0.3s ease' }}></div>
                  </div>
                </div>
              </div>

              {/* Control para actualizar páginas */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '10px', borderTop: '1px solid var(--border-color)', paddingTop: '10px' }}>
                <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Actualizar pág:</label>
                <input 
                  type="number" 
                  min="0"
                  max={libro.totalPaginas}
                  value={libro.paginaActual}
                  onChange={(e) => handleUpdateProgress(libro.id, e.target.value, libro.totalPaginas)}
                  style={{ width: '64px', padding: '4px 8px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', fontSize: '13px' }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal para Agregar Libro */}
      {showModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '16px' }}>
          <div style={{ background: '#fff', borderRadius: 'var(--radius-lg)', padding: '24px', width: '100%', maxWidth: '420px', boxShadow: 'var(--shadow-card)' }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '18px' }}>📖 Agregar Nuevo Libro</h3>
            
            <form onSubmit={handleAddBook}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', marginBottom: '4px' }}>Título del libro</label>
                <input type="text" required value={titulo} onChange={(e) => setTitulo(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: 'var(--radius-md)', border: '1px solid #ccc', boxSizing: 'border-box' }} />
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', marginBottom: '4px' }}>Autor</label>
                <input type="text" required value={autor} onChange={(e) => setAutor(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: 'var(--radius-md)', border: '1px solid #ccc', boxSizing: 'border-box' }} />
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', marginBottom: '4px' }}>Género</label>
                <select value={genero} onChange={(e) => setGenero(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: 'var(--radius-md)', border: '1px solid #ccc', boxSizing: 'border-box' }}>
                  {generosDisponibles.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', marginBottom: '4px' }}>Total Páginas</label>
                  <input type="number" min="1" required value={totalPaginas} onChange={(e) => setTotalPaginas(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: 'var(--radius-md)', border: '1px solid #ccc', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', marginBottom: '4px' }}>Página Actual</label>
                  <input type="number" min="0" value={paginaActual} onChange={(e) => setPaginaActual(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: 'var(--radius-md)', border: '1px solid #ccc', boxSizing: 'border-box' }} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setShowModal(false)} style={{ background: '#cbd5e1', border: 'none', padding: '8px 14px', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: 'bold' }}>Cancelar</button>
                <button type="submit" style={{ background: 'var(--primary-blue)', color: '#fff', border: 'none', padding: '8px 14px', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: 'bold' }}>Guardar Libro</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}