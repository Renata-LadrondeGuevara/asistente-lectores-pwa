// src/pages/ChatPage.jsx
import React, { useState, useEffect, useRef } from 'react';
import { API_BASE_URL } from '../config';

const sugerenciasRapidas = [
  '¿Cómo voy con mis lecturas actuales?',
  'Hazme una pregunta reflexiva sobre mi libro',
  '¿Qué retos tengo activos hoy?',
  'Recomiéndame mi siguiente lectura'
];

export default function ChatPage({ currentUserProfile }) {
  const [mensajes, setMensajes] = useState([]);
  const [inputMensaje, setInputMensaje] = useState('');
  const [cargandoHistorial, setCargandoHistorial] = useState(true);
  const [enviando, setEnviando] = useState(false);

  const messagesEndRef = useRef(null);
  const usuarioId = currentUserProfile?.id || 1;
  const nombreUsuario = currentUserProfile?.nombre?.split(' ')[0] || 'Lector';

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [mensajes, enviando]);

  // Cargar historial desde PostgreSQL al entrar
  useEffect(() => {
    const cargarHistorial = async () => {
      setCargandoHistorial(true);
      try {
        const res = await fetch(`${API_BASE_URL}/api/chat/${usuarioId}`);
        const data = await res.json();

        if (data.success && data.mensajes.length > 0) {
          setMensajes(data.mensajes);
        } else {
          setMensajes([
            {
              id: 'welcome',
              rol: 'assistant',
              contenido: `¡Hola, ${nombreUsuario}! 🐾 Soy Guido, tu acompañante de lectura. Ya tengo acceso a tu biblioteca y tus retos activos. ¿Sobre qué libro quieres platicar hoy?`,
              timestamp: new Date().toISOString()
            }
          ]);
        }
      } catch (err) {
        console.error('Error cargando historial de chat:', err);
        setMensajes([
          {
            id: 'offline-msg',
            rol: 'assistant',
            contenido: `¡Hola, ${nombreUsuario}! Parece que no tengo conexión con el servidor (${API_BASE_URL}) en este momento. Verifica tu red Wi-Fi para conversar juntos.`,
            timestamp: new Date().toISOString()
          }
        ]);
      } finally {
        setCargandoHistorial(false);
      }
    };

    cargarHistorial();
  }, [usuarioId, nombreUsuario]);

  // Enviar mensaje al endpoint MCP + OpenAI
  const enviarMensaje = async (textoAEnviar) => {
    const contenido = (textoAEnviar ?? inputMensaje).trim();
    if (!contenido || enviando) return;

    const mensajeTempUsuario = {
      id: `temp-${Date.now()}`,
      rol: 'user',
      contenido,
      timestamp: new Date().toISOString()
    };

    setMensajes((prev) => [...prev, mensajeTempUsuario]);
    setInputMensaje('');
    setEnviando(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          usuarioId,
          mensaje: contenido
        })
      });

      const data = await res.json();

      if (data.success && data.respuesta) {
        setMensajes((prev) => [...prev, data.respuesta]);
      } else {
        setMensajes((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            rol: 'assistant',
            contenido: 'Ups, tuve un pequeño problema procesando tu mensaje. ¿Intentamos de nuevo?',
            timestamp: new Date().toISOString()
          }
        ]);
      }
    } catch (err) {
      console.error('Error enviando mensaje:', err);
      setMensajes((prev) => [
        ...prev,
        {
          id: `net-err-${Date.now()}`,
          rol: 'assistant',
          contenido: `No pude conectarme con el backend en ${API_BASE_URL}. Revisa que el servidor siga activo.`,
          timestamp: new Date().toISOString()
        }
      ]);
    } finally {
      setEnviando(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    enviarMensaje();
  };

  const formatearHora = (isoString) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div style={{
      maxWidth: '800px',
      margin: '16px auto',
      padding: '0 16px',
      display: 'flex',
      flexDirection: 'column',
      height: 'calc(100vh - 150px)',
      minHeight: '460px',
      fontFamily: 'sans-serif'
    }}>
      {/* Encabezado de Guido */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        background: 'rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(8px)',
        padding: '12px 20px',
        borderRadius: 'var(--radius-lg) var(--radius-lg) 0 0',
        borderBottom: '1px solid #e2e8f0',
        boxShadow: '0 2px 6px rgba(0,0,0,0.04)'
      }}>
        <img
          src="/images/Guido_app_sin_fondo.png"
          alt="Guido"
          style={{
            width: '42px',
            height: '42px',
            objectFit: 'contain',
            background: '#e0f2fe',
            borderRadius: '50%',
            padding: '4px'
          }}
        />
        <div>
          <h2 style={{ margin: 0, fontSize: '17px', color: '#0f172a', fontWeight: 'bold' }}>
            Guido · Asistente Lector
          </h2>
          <span style={{ fontSize: '12px', color: '#16a34a', fontWeight: '600' }}>
            ● Conectado a tu biblioteca (MCP activo)
          </span>
        </div>
      </div>

      {/* Historial de Mensajes */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '16px',
        background: 'rgba(255, 255, 255, 0.78)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}>
        {cargandoHistorial ? (
          <p style={{ textAlign: 'center', color: '#64748b', fontSize: '14px', marginTop: '20px' }}>
            Cargando conversación...
          </p>
        ) : (
          mensajes.map((msg) => {
            const esUsuario = msg.rol === 'user';
            return (
              <div
                key={msg.id}
                style={{
                  display: 'flex',
                  justifyContent: esUsuario ? 'flex-end' : 'flex-start',
                  alignItems: 'flex-end',
                  gap: '8px'
                }}
              >
                {!esUsuario && (
                  <img
                    src="/images/Guido_app_sin_fondo.png"
                    alt="Guido"
                    style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#e0f2fe', padding: '2px', flexShrink: 0 }}
                  />
                )}

                <div style={{
                  maxWidth: '78%',
                  padding: '10px 14px',
                  borderRadius: esUsuario ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                  background: esUsuario ? 'var(--primary-blue, #0284c7)' : '#ffffff',
                  color: esUsuario ? '#ffffff' : '#1e293b',
                  boxShadow: '0 2px 5px rgba(0,0,0,0.06)',
                  border: esUsuario ? 'none' : '1px solid #e2e8f0',
                  fontSize: '14px',
                  lineHeight: '1.45',
                  whiteSpace: 'pre-wrap'
                }}>
                  <div>{msg.contenido}</div>
                  <div style={{
                    fontSize: '10px',
                    marginTop: '4px',
                    textAlign: 'right',
                    opacity: esUsuario ? 0.85 : 0.55
                  }}>
                    {formatearHora(msg.timestamp)}
                  </div>
                </div>
              </div>
            );
          })
        )}

        {enviando && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <img
              src="/images/Guido_app_sin_fondo.png"
              alt="Guido pensando"
              style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#e0f2fe', padding: '2px' }}
            />
            <div style={{
              background: '#f1f5f9',
              color: '#475569',
              padding: '10px 14px',
              borderRadius: '16px 16px 16px 4px',
              fontSize: '13px',
              fontStyle: 'italic',
              border: '1px solid #e2e8f0'
            }}>
              Guido está revisando tu biblioteca y pensando... 🐾
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Sugerencias Rápidas */}
      <div style={{
        display: 'flex',
        gap: '8px',
        overflowX: 'auto',
        padding: '8px 12px',
        background: 'rgba(248, 250, 252, 0.92)',
        borderTop: '1px solid #e2e8f0'
      }}>
        {sugerenciasRapidas.map((sugerencia, idx) => (
          <button
            key={idx}
            type="button"
            disabled={enviando}
            onClick={() => enviarMensaje(sugerencia)}
            style={{
              whiteSpace: 'nowrap',
              fontSize: '12px',
              padding: '6px 12px',
              borderRadius: '999px',
              border: '1px solid #bae6fd',
              background: '#e0f2fe',
              color: '#0369a1',
              cursor: enviando ? 'not-allowed' : 'pointer',
              fontWeight: '500',
              flexShrink: 0
            }}
          >
            {sugerencia}
          </button>
        ))}
      </div>

      {/* Barra de Entrada */}
      <form
        onSubmit={handleSubmit}
        style={{
          display: 'flex',
          gap: '8px',
          padding: '12px',
          background: '#ffffff',
          borderRadius: '0 0 var(--radius-lg) var(--radius-lg)',
          borderTop: '1px solid #e2e8f0',
          boxShadow: '0 -2px 6px rgba(0,0,0,0.03)'
        }}
      >
        <input
          type="text"
          value={inputMensaje}
          onChange={(e) => setInputMensaje(e.target.value)}
          placeholder="Cuéntale a Guido qué leíste hoy..."
          disabled={enviando}
          style={{
            flex: 1,
            padding: '10px 14px',
            borderRadius: '999px',
            border: '1px solid #cbd5e1',
            fontSize: '14px',
            outline: 'none'
          }}
        />
        <button
          type="submit"
          disabled={enviando || !inputMensaje.trim()}
          style={{
            background: enviando || !inputMensaje.trim() ? '#94a3b8' : 'var(--primary-blue, #0284c7)',
            color: '#ffffff',
            border: 'none',
            borderRadius: '999px',
            padding: '10px 20px',
            fontWeight: 'bold',
            fontSize: '14px',
            cursor: enviando || !inputMensaje.trim() ? 'not-allowed' : 'pointer'
          }}
        >
          Enviar
        </button>
      </form>
    </div>
  );
}