// backend-asistente/server.js
require('dotenv').config();
const webpush = require('web-push');

if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:mariana.renata.ladron@gmail.com',
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
}

const express = require('express');
const cors = require('cors');
const pool = require('./db');
const { procesarMensajeConMCP } = require('./mcp/chatService');

const app = express();

app.use(cors());
app.use(express.json());

// 📌 RUTA PRINCIPAL DE DIAGNÓSTICO
app.get('/', (req, res) => {
  res.send('<h1>🚀 Servidor Backend Activo</h1><p>PWA Asistente de Lectura corriendo en puerto 5001.</p>');
});

// 📌 PRUEBA DE CONEXIÓN A NEON POSTGRESQL
app.get('/api/test-db', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({
      estado: 'Conexión exitosa a PostgreSQL en Neon.tech ⚡',
      fecha_servidor_bd: result.rows[0].now
    });
  } catch (err) {
    console.error('⚠️ Error al consultar Neon:', err.message);
    res.status(500).json({ error: 'Error de conexión con PostgreSQL', detalle: err.message });
  }
});

// 📌 REGISTRO Y ACTUALIZACIÓN DE USUARIO
app.post('/api/usuarios/registro', async (req, res) => {
  try {
    const { nombre, email, password, avatarUrl, metaSemanalDias, generosFavoritos } = req.body;

    const userResult = await pool.query(
      `INSERT INTO usuarios (nombre, email, password, avatar_url, meta_semanal) 
       VALUES ($1, $2, $3, $4, $5) 
       ON CONFLICT (email) DO UPDATE SET 
          nombre = EXCLUDED.nombre,
          avatar_url = EXCLUDED.avatar_url,
          meta_semanal = EXCLUDED.meta_semanal
       RETURNING *`,
      [nombre, email, password || '123456', avatarUrl || '/images/Guido_app.png', metaSemanalDias || 5]
    );

    const dbUser = userResult.rows[0];

    if (generosFavoritos && generosFavoritos.length > 0) {
      await pool.query('DELETE FROM generos_favoritos WHERE usuario_id = $1', [dbUser.id]);
      for (let genero of generosFavoritos) {
        await pool.query(
          `INSERT INTO generos_favoritos (usuario_id, genero) VALUES ($1, $2)`,
          [dbUser.id, genero]
        );
      }
    }

    const formattedUser = {
      id: dbUser.id,
      nombre: dbUser.nombre,
      email: dbUser.email,
      rol: dbUser.rol || 'lector',
      carrera: dbUser.carrera,
      avatarUrl: dbUser.avatar_url,
      metaSemanalDias: dbUser.meta_semanal,
      diasLeidosEstaSemana: dbUser.dias_leidos || 0,
      nivelLector: dbUser.nivel_lector || 'Principiante',
      generosFavoritos: generosFavoritos || []
    };

    res.json({ success: true, user: formattedUser });
  } catch (err) {
    console.error('Error al registrar usuario:', err.message);
    res.status(500).json({ success: false, error: 'Error al registrar el usuario en PostgreSQL', detalle: err.message });
  }
});

// 📌 INICIO DE SESIÓN
app.post('/api/usuarios/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const userResult = await pool.query('SELECT * FROM usuarios WHERE email = $1', [email]);

    if (userResult.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'El correo electrónico no está registrado' });
    }

    const dbUser = userResult.rows[0];

    if (dbUser.password !== password) {
      return res.status(401).json({ success: false, error: 'Contraseña incorrecta' });
    }

    const generosResult = await pool.query('SELECT genero FROM generos_favoritos WHERE usuario_id = $1', [dbUser.id]);
    const generos = generosResult.rows.map(row => row.genero);

    const formattedUser = {
      id: dbUser.id,
      nombre: dbUser.nombre,
      email: dbUser.email,
      rol: dbUser.rol || 'lector',
      carrera: dbUser.carrera,
      avatarUrl: dbUser.avatar_url,
      metaSemanalDias: dbUser.meta_semanal,
      diasLeidosEstaSemana: dbUser.dias_leidos || 0,
      nivelLector: dbUser.nivel_lector || 'Principiante',
      generosFavoritos: generos
    };

    res.json({ success: true, user: formattedUser });
  } catch (err) {
    console.error('Error en login:', err.message);
    res.status(500).json({ success: false, error: 'Error interno del servidor al iniciar sesión' });
  }
});

// 📌 REGISTRAR ASISTENCIA / RACHA DIARIA DE LECTURA
app.post('/api/usuarios/:id/registrar-dia', async (req, res) => {
  try {
    const { id } = req.params;

    const userResult = await pool.query('SELECT dias_leidos, meta_semanal, ultima_fecha_lectura FROM usuarios WHERE id = $1', [id]);
    if (userResult.rows.length === 0) return res.status(404).json({ success: false, error: 'Usuario no encontrado' });

    const user = userResult.rows[0];
    const hoy = new Date().toISOString().split('T')[0];
    const ultimaFecha = user.ultima_fecha_lectura ? new Date(user.ultima_fecha_lectura).toISOString().split('T')[0] : null;

    let nuevosDias = user.dias_leidos || 0;

    if (ultimaFecha !== hoy) {
      nuevosDias = Math.min(7, nuevosDias + 1);

      await pool.query(
        `UPDATE usuarios 
         SET dias_leidos = $1, ultima_fecha_lectura = CURRENT_DATE 
         WHERE id = $2`,
        [nuevosDias, id]
      );
    }

    res.json({
      success: true,
      diasLeidosEstaSemana: nuevosDias,
      metaSemanalDias: user.meta_semanal
    });
  } catch (err) {
    console.error('Error al registrar día:', err.message);
    res.status(500).json({ success: false, error: 'Error al actualizar día de lectura' });
  }
});

// 📌 ACTUALIZAR PERFIL DE USUARIO
app.put('/api/usuarios/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, carrera, avatarUrl, metaSemanalDias, nivelLector, generosFavoritos } = req.body;

    const userResult = await pool.query(
      `UPDATE usuarios 
       SET nombre = COALESCE($1, nombre),
           carrera = COALESCE($2, carrera),
           avatar_url = COALESCE($3, avatar_url),
           meta_semanal = COALESCE($4, meta_semanal),
           nivel_lector = COALESCE($5, nivel_lector)
       WHERE id = $6
       RETURNING *`,
      [nombre, carrera, avatarUrl, metaSemanalDias, nivelLector, id]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Usuario no encontrado' });
    }

    const dbUser = userResult.rows[0];

    if (generosFavoritos && Array.isArray(generosFavoritos)) {
      await pool.query('DELETE FROM generos_favoritos WHERE usuario_id = $1', [id]);
      for (let genero of generosFavoritos) {
        await pool.query(
          `INSERT INTO generos_favoritos (usuario_id, genero) VALUES ($1, $2)`,
          [id, genero]
        );
      }
    }

    const formattedUser = {
      id: dbUser.id,
      nombre: dbUser.nombre,
      email: dbUser.email,
      carrera: dbUser.carrera,
      avatarUrl: dbUser.avatar_url,
      metaSemanalDias: dbUser.meta_semanal,
      diasLeidosEstaSemana: dbUser.dias_leidos || 0,
      nivelLector: dbUser.nivel_lector || 'Principiante',
      generosFavoritos: generosFavoritos || []
    };

    res.json({ success: true, user: formattedUser });
  } catch (err) {
    console.error('Error al actualizar perfil:', err.message);
    res.status(500).json({ success: false, error: 'Error al actualizar el perfil en PostgreSQL' });
  }
});

// 📌 ENDPOINT UNIFICADO: GAMIFICACIÓN CON ACREDITACIÓN AUTOMÁTICA DE PUNTOS Y ROL ADMIN
app.get('/api/gamificacion/:usuarioId', async (req, res) => {
  const { usuarioId } = req.params;

  try {
    // 1. Datos base del usuario (incluyendo columna rol)
    const userRes = await pool.query(
      'SELECT id, nombre, email, rol, nivel_lector, puntos_acumulados, dias_leidos, meta_semanal FROM usuarios WHERE id = $1',
      [usuarioId]
    );
    if (userRes.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Usuario no encontrado' });
    }
    const usuario = userRes.rows[0];
    let puntos = Number(usuario.puntos_acumulados) || 0;
    const diasLeidos = Number(usuario.dias_leidos) || 0;
    const metaSemanal = Number(usuario.meta_semanal) || 5;

    // 2. Estadísticas de Biblioteca
    const librosRes = await pool.query(
      `SELECT 
         COUNT(*) AS total_libros,
         COUNT(*) FILTER (WHERE estado = 'Terminado') AS libros_terminados,
         COALESCE(SUM(pagina_actual), 0) AS paginas_leidas,
         COUNT(DISTINCT genero) AS generos_distintos
       FROM libros WHERE usuario_id = $1`,
      [usuarioId]
    );
    const statsLibros = librosRes.rows[0];
    const totalLibros = Number(statsLibros.total_libros) || 0;
    const librosTerminados = Number(statsLibros.libros_terminados) || 0;
    const paginasLeidas = Number(statsLibros.paginas_leidas) || 0;
    const generosDistintos = Number(statsLibros.generos_distintos) || 0;

    // 3. Métricas de Conversación con Guido
    const chatStatsRes = await pool.query(
      `SELECT 
         COALESCE(SUM(interacciones_chat), 0) AS total_interacciones,
         COALESCE((SELECT interacciones_chat FROM metricas_uso WHERE usuario_id = $1 AND fecha = CURRENT_DATE), 0) AS interacciones_hoy
       FROM metricas_uso WHERE usuario_id = $1`,
      [usuarioId]
    );
    const totalInteracciones = Number(chatStatsRes.rows[0].total_interacciones) || 0;
    const interaccionesHoy = Number(chatStatsRes.rows[0].interacciones_hoy) || 0;

    const actividadSemanalRes = await pool.query(
      `SELECT TO_CHAR(fecha, 'DD/MM') AS dia, interacciones_chat
       FROM metricas_uso
       WHERE usuario_id = $1
       ORDER BY fecha DESC
       LIMIT 7`,
      [usuarioId]
    );

    // 4. Catálogo de Retos (Tabla 7) con identificador de periodo
    const hoy = new Date();
    const periodoDiario = hoy.toISOString().split('T')[0];
    const periodoMensual = periodoDiario.slice(0, 7);
    const numSemana = Math.ceil((hoy.getDate() + 6 - hoy.getDay()) / 7);
    const periodoSemanal = `${periodoMensual}-S${numSemana}`;

    const retos = [
      {
        id: 'reto-diario',
        titulo: 'Reto Diario',
        frecuencia: 'Diario',
        periodo: periodoDiario,
        yaPagadoEnOtroEndpoint: true, // Se acredita directamente en POST /api/chat
        descripcion: 'Interactuar con el asistente al menos una vez',
        puntos: 15,
        completado: interaccionesHoy >= 1,
        progresoTexto: interaccionesHoy >= 1 ? 'Completado hoy (+15 pts)' : 'Habla con Guido hoy'
      },
      {
        id: 'meta-semanal',
        titulo: 'Meta Semanal',
        frecuencia: 'Semanal',
        periodo: periodoSemanal,
        descripcion: `Leer 30 minutos o más durante ${metaSemanal} días en la semana`,
        puntos: 80,
        completado: diasLeidos >= metaSemanal,
        progresoTexto: `${Math.min(diasLeidos, metaSemanal)}/${metaSemanal} días completados`
      },
      {
        id: 'explorador',
        titulo: 'Explorador',
        frecuencia: 'Único',
        periodo: 'unico',
        descripcion: 'Registrar libros de 3 géneros distintos',
        puntos: 50,
        completado: generosDistintos >= 3,
        progresoTexto: `${Math.min(generosDistintos, 3)}/3 géneros registrados`
      },
      {
        id: 'capitulo-a-capitulo',
        titulo: 'Capítulo a capítulo',
        frecuencia: 'Semanal',
        periodo: periodoSemanal,
        descripcion: 'Reportar avance en 7 días consecutivos',
        puntos: 100,
        completado: diasLeidos >= 7,
        progresoTexto: `${Math.min(diasLeidos, 7)}/7 días consecutivos`
      },
      {
        id: 'reflexivo',
        titulo: 'Reflexivo',
        frecuencia: 'Semanal',
        periodo: periodoSemanal,
        descripcion: 'Responder 5 preguntas reflexivas del asistente',
        puntos: 60,
        completado: totalInteracciones >= 5,
        progresoTexto: `${Math.min(totalInteracciones, 5)}/5 interacciones reflexivas`
      },
      {
        id: 'maraton-lector',
        titulo: 'Maratón Lector',
        frecuencia: 'Mensual',
        periodo: periodoMensual,
        descripcion: 'Completar un libro dentro del mes',
        puntos: 200,
        completado: librosTerminados >= 1,
        progresoTexto: `${librosTerminados}/1 libro terminado`
      }
    ];

    // 5. Acreditar automáticamente los puntos de retos recién completados
    let puntosNuevosAcreditados = 0;
    for (const reto of retos) {
      if (reto.completado && !reto.yaPagadoEnOtroEndpoint) {
        const insertReto = await pool.query(
          `INSERT INTO retos_completados (usuario_id, reto_id, periodo, puntos_otorgados)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (usuario_id, reto_id, periodo) DO NOTHING
           RETURNING puntos_otorgados`,
          [usuarioId, reto.id, reto.periodo, reto.puntos]
        );
        if (insertReto.rows.length > 0) {
          puntosNuevosAcreditados += reto.puntos;
        }
      }
    }

    if (puntosNuevosAcreditados > 0) {
      puntos += puntosNuevosAcreditados;
      await pool.query(
        'UPDATE usuarios SET puntos_acumulados = $1 WHERE id = $2',
        [puntos, usuarioId]
      );
    }

    // 6. Niveles del Lector (Tabla 9) recalculados con los puntos ya acreditados
    let nivelCalculado = 'Principiante';
    let nivelImagenUrl = '/images/niveles/principiante.png';
    let siguienteNivel = 'Intermedio';
    let puntosSiguienteNivel = 200;

    if (puntos >= 1000) {
      nivelCalculado = 'Experto';
      nivelImagenUrl = '/images/niveles/experto.png';
      siguienteNivel = 'Nivel Máximo';
      puntosSiguienteNivel = 1000;
    } else if (puntos >= 500) {
      nivelCalculado = 'Avanzado';
      nivelImagenUrl = '/images/niveles/avanzado.png';
      siguienteNivel = 'Experto';
      puntosSiguienteNivel = 1000;
    } else if (puntos >= 200) {
      nivelCalculado = 'Intermedio';
      nivelImagenUrl = '/images/niveles/intermedio.png';
      siguienteNivel = 'Avanzado';
      puntosSiguienteNivel = 500;
    }

    if (usuario.nivel_lector !== nivelCalculado) {
      await pool.query('UPDATE usuarios SET nivel_lector = $1 WHERE id = $2', [nivelCalculado, usuarioId]);
    }

    // 7. Catálogo de Insignias y Logros (Tabla 8)
    const esAdmin =
      usuario.rol === 'admin' ||
      (usuario.email || '').toLowerCase() === 'mariana.renata.ladron@gmail.com';

    const insignias = [
      {
        id: 'constancia',
        imagenUrl: '/images/insignias/constancia.png',
        titulo: 'Constancia',
        descripcion: '7 días activos consecutivos',
        desbloqueado: diasLeidos >= 7
      },
      {
        id: 'explorador',
        imagenUrl: '/images/insignias/explorador.png',
        titulo: 'Explorador',
        descripcion: '3 o más géneros distintos registrados',
        desbloqueado: generosDistintos >= 3
      },
      {
        id: 'pensador',
        imagenUrl: '/images/insignias/pensador.png',
        titulo: 'Pensador',
        descripcion: '5 preguntas reflexivas en la semana',
        desbloqueado: totalInteracciones >= 5
      },
      {
        id: 'lector-dedicado',
        imagenUrl: '/images/insignias/lector-dedicado.png',
        titulo: 'Lector Dedicado',
        descripcion: 'Avance reportado 7 días seguidos',
        desbloqueado: diasLeidos >= 7
      },
      {
        id: 'maratonista',
        imagenUrl: '/images/insignias/maratonista.png',
        titulo: 'Maratonista',
        descripcion: '1 libro completado en el mes',
        desbloqueado: librosTerminados >= 1
      },
      {
        id: 'colaborador',
        imagenUrl: '/images/insignias/colaborador.png',
        titulo: 'Colaborador',
        descripcion: 'Perfil de administrador de la comunidad lectora',
        desbloqueado: esAdmin
      }
    ];

    res.json({
      success: true,
      gamificacion: {
        puntosAcumulados: puntos,
        nivelLector: nivelCalculado,
        nivelImagenUrl,
        siguienteNivel,
        puntosSiguienteNivel,
        retos,
        insignias
      },
      reportes: {
        totalLibros,
        librosTerminados,
        paginasLeidas,
        generosDistintos,
        diasRachaSemanal: diasLeidos,
        metaSemanal,
        totalInteraccionesGuido: totalInteracciones,
        interaccionesHoy,
        actividadReciente: actividadSemanalRes.rows.reverse()
      }
    });
  } catch (err) {
    console.error('Error en /api/gamificacion:', err);
    res.status(500).json({ success: false, error: 'Error al obtener gamificación y reportes' });
  }
});

// 📌 OBTENER LIBROS
app.get('/api/libros/:usuarioId', async (req, res) => {
  try {
    const { usuarioId } = req.params;
    const result = await pool.query(
      'SELECT * FROM libros WHERE usuario_id = $1 ORDER BY fecha_actualizacion DESC',
      [usuarioId]
    );

    const libros = result.rows.map(libro => ({
      id: libro.id,
      usuarioId: libro.usuario_id,
      titulo: libro.titulo,
      autor: libro.autor,
      genero: libro.genero,
      totalPaginas: libro.total_paginas,
      paginaActual: libro.pagina_actual,
      porcentaje: libro.porcentaje,
      estado: libro.estado,
      disponibleOffline: libro.disponible_offline
    }));

    res.json({ success: true, libros });
  } catch (err) {
    console.error('Error al obtener libros:', err.message);
    res.status(500).json({ success: false, error: 'Error al consultar libros en la base de datos' });
  }
});

// 📌 REGISTRAR NUEVO LIBRO (Captura hora ancla si es el primer registro)
app.post('/api/libros', async (req, res) => {
  try {
    const { usuarioId, titulo, autor, genero, totalPaginas, paginaActual } = req.body;
    
    const paginas = Number(totalPaginas) || 1;
    const actual = Number(paginaActual) || 0;
    const porcentaje = Math.min(100, Math.round((actual / paginas) * 100));
    const estado = porcentaje === 100 ? 'Terminado' : 'Leyendo';

    const result = await pool.query(
      `INSERT INTO libros (usuario_id, titulo, autor, genero, total_paginas, pagina_actual, porcentaje, estado)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [usuarioId, titulo, autor, genero || 'General', paginas, actual, porcentaje, estado]
    );

    const dbLibro = result.rows[0];

    // Capturar hora exacta del primer registro en CDMX (solo si aún es NULL)
    await pool.query(
      `UPDATE usuarios
       SET hora_recordatorio = COALESCE(hora_recordatorio, (CURRENT_TIMESTAMP AT TIME ZONE 'America/Mexico_City')::time)
       WHERE id = $1`,
      [dbLibro.usuario_id]
    );

    const nuevoLibro = {
      id: dbLibro.id,
      usuarioId: dbLibro.usuario_id,
      titulo: dbLibro.titulo,
      autor: dbLibro.autor,
      genero: dbLibro.genero,
      totalPaginas: dbLibro.total_paginas,
      paginaActual: dbLibro.pagina_actual,
      porcentaje: dbLibro.porcentaje,
      estado: dbLibro.estado,
      disponibleOffline: dbLibro.disponible_offline
    };

    res.json({ success: true, libro: nuevoLibro });
  } catch (err) {
    console.error('Error al crear libro:', err.message);
    res.status(500).json({ success: false, error: 'Error al registrar libro en la base de datos' });
  }
});

// 📌 ACTUALIZAR PROGRESO DEL LIBRO (Captura hora ancla si es el primer registro)
app.put('/api/libros/:id/progreso', async (req, res) => {
  try {
    const { id } = req.params;
    const { paginaActual, totalPaginas } = req.body;

    const actual = Number(paginaActual);
    const total = Number(totalPaginas);
    const porcentaje = Math.min(100, Math.round((actual / total) * 100));
    const estado = porcentaje === 100 ? 'Terminado' : 'Leyendo';

    const result = await pool.query(
      `UPDATE libros 
       SET pagina_actual = $1, 
           porcentaje = $2, 
           estado = $3, 
           fecha_actualizacion = CURRENT_TIMESTAMP
       WHERE id = $4
       RETURNING *`,
      [actual, porcentaje, estado, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Libro no encontrado' });
    }

    const dbLibro = result.rows[0];

    // Capturar hora exacta del primer registro en CDMX (solo si aún es NULL)
    await pool.query(
      `UPDATE usuarios
       SET hora_recordatorio = COALESCE(hora_recordatorio, (CURRENT_TIMESTAMP AT TIME ZONE 'America/Mexico_City')::time)
       WHERE id = $1`,
      [dbLibro.usuario_id]
    );

    res.json({
      success: true,
      libro: {
        id: dbLibro.id,
        usuarioId: dbLibro.usuario_id,
        titulo: dbLibro.titulo,
        autor: dbLibro.autor,
        genero: dbLibro.genero,
        totalPaginas: dbLibro.total_paginas,
        paginaActual: dbLibro.pagina_actual,
        porcentaje: dbLibro.porcentaje,
        estado: dbLibro.estado
      }
    });
  } catch (err) {
    console.error('Error al actualizar avance:', err.message);
    res.status(500).json({ success: false, error: 'Error al actualizar lectura' });
  }
});

// 📌 ELIMINAR LIBRO
app.delete('/api/libros/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query('DELETE FROM libros WHERE id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'El libro no existe o ya fue eliminado' });
    }

    res.json({ success: true, mensaje: 'Libro eliminado con éxito', libroEliminado: result.rows[0] });
  } catch (err) {
    console.error('Error al eliminar libro:', err.message);
    res.status(500).json({ success: false, error: 'Error al eliminar el libro de la base de datos' });
  }
});

// 📌 OBTENER HISTORIAL DE CHAT DEL USUARIO
app.get('/api/chat/:usuarioId', async (req, res) => {
  const { usuarioId } = req.params;
  try {
    const result = await pool.query(
      'SELECT id, rol, contenido, timestamp FROM mensajes WHERE usuario_id = $1 ORDER BY timestamp ASC LIMIT 50',
      [usuarioId]
    );
    res.json({ success: true, mensajes: result.rows });
  } catch (err) {
    console.error('Error obteniendo historial de chat:', err);
    res.status(500).json({ success: false, error: 'Error al cargar historial' });
  }
});

// 📌 ENVIAR MENSAJE AL ASISTENTE GUIDO (LLM + MCP + PERSISTENCIA + GAMIFICACIÓN)
app.post('/api/chat', async (req, res) => {
  const { usuarioId, mensaje } = req.body;
  if (!usuarioId || !mensaje) {
    return res.status(400).json({ success: false, error: 'Faltan datos requeridos' });
  }

  try {
    let sesionRes = await pool.query(
      'SELECT id FROM sesiones_conversacion WHERE usuario_id = $1 ORDER BY fecha_inicio DESC LIMIT 1',
      [usuarioId]
    );
    let sesionId;
    if (sesionRes.rows.length === 0) {
      const nuevaSesion = await pool.query(
        'INSERT INTO sesiones_conversacion (usuario_id) VALUES ($1) RETURNING id',
        [usuarioId]
      );
      sesionId = nuevaSesion.rows[0].id;
    } else {
      sesionId = sesionRes.rows[0].id;
    }

    const histRes = await pool.query(
      'SELECT rol, contenido FROM mensajes WHERE usuario_id = $1 ORDER BY timestamp DESC LIMIT 10',
      [usuarioId]
    );
    const historialPrevio = histRes.rows.reverse();

    await pool.query(
      'INSERT INTO mensajes (sesion_id, usuario_id, rol, contenido) VALUES ($1, $2, $3, $4)',
      [sesionId, usuarioId, 'user', mensaje]
    );

    const respuestaGuido = await procesarMensajeConMCP(pool, Number(usuarioId), mensaje, historialPrevio);

    const savedReply = await pool.query(
      'INSERT INTO mensajes (sesion_id, usuario_id, rol, contenido) VALUES ($1, $2, $3, $4) RETURNING id, rol, contenido, timestamp',
      [sesionId, usuarioId, 'assistant', respuestaGuido]
    );

    const metricaRes = await pool.query(
      `INSERT INTO metricas_uso (usuario_id, fecha, interacciones_chat)
       VALUES ($1, CURRENT_DATE, 1)
       ON CONFLICT (usuario_id, fecha)
       DO UPDATE SET interacciones_chat = metricas_uso.interacciones_chat + 1
       RETURNING interacciones_chat`,
      [usuarioId]
    );

    let puntosGanadosHoy = 0;
    if (metricaRes.rows[0].interacciones_chat === 1) {
      await pool.query(
        'UPDATE usuarios SET puntos_acumulados = COALESCE(puntos_acumulados, 0) + 15 WHERE id = $1',
        [usuarioId]
      );
      puntosGanadosHoy = 15;
    }

    res.json({
      success: true,
      respuesta: savedReply.rows[0],
      puntosGanadosHoy
    });
  } catch (err) {
    console.error('Error en el flujo MCP/Chat:', err);
    res.status(500).json({ success: false, error: 'Error procesando conversación con Guido' });
  }
});

// 📌 ENDPOINT EXCLUSIVO ADMINISTRADOR: MÉTRICAS GLOBALES DE USUARIOS
app.get('/api/admin/resumen/:adminId', async (req, res) => {
  const { adminId } = req.params;

  try {
    // 1. Validar permisos de administrador en PostgreSQL
    const adminCheck = await pool.query(
      'SELECT id, email, rol FROM usuarios WHERE id = $1',
      [adminId]
    );

    if (adminCheck.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Usuario no encontrado' });
    }

    const solicitante = adminCheck.rows[0];
    const esAdmin =
      solicitante.rol === 'admin' ||
      (solicitante.email || '').toLowerCase() === 'mariana.renata.ladron@gmail.com';

    if (!esAdmin) {
      return res.status(403).json({
        success: false,
        error: 'Acceso denegado: se requieren privilegios de administrador'
      });
    }

    // 2. KPIs Globales de la Plataforma
    const kpisRes = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM usuarios) AS total_usuarios,
        (SELECT COALESCE(SUM(puntos_acumulados), 0) FROM usuarios) AS puntos_totales,
        (SELECT COUNT(*) FROM libros) AS total_libros,
        (SELECT COUNT(*) FROM libros WHERE estado = 'Terminado') AS libros_terminados,
        (SELECT COALESCE(SUM(pagina_actual), 0) FROM libros) AS paginas_totales,
        (SELECT COALESCE(SUM(interacciones_chat), 0) FROM metricas_uso) AS interacciones_totales,
        (SELECT COUNT(*) FROM retos_completados) AS retos_completados_totales
    `);
    const kpis = kpisRes.rows[0];

    // 3. Distribución de usuarios por Nivel Lector (Tabla 9)
    const nivelesRes = await pool.query(`
      SELECT 
        COALESCE(nivel_lector, 'Principiante') AS nivel,
        COUNT(*)::INT AS cantidad
      FROM usuarios
      GROUP BY COALESCE(nivel_lector, 'Principiante')
      ORDER BY 
        CASE COALESCE(nivel_lector, 'Principiante')
          WHEN 'Principiante' THEN 1
          WHEN 'Intermedio' THEN 2
          WHEN 'Avanzado' THEN 3
          WHEN 'Experto' THEN 4
          ELSE 5
        END
    `);

    // 4. Actividad diaria global (últimos 14 días)
    const actividadDiariaRes = await pool.query(`
      SELECT 
        TO_CHAR(fecha, 'DD/MM') AS dia,
        fecha,
        SUM(interacciones_chat)::INT AS interacciones,
        COUNT(DISTINCT usuario_id)::INT AS usuarios_activos
      FROM metricas_uso
      GROUP BY fecha
      ORDER BY fecha DESC
      LIMIT 14
    `);

    // 5. Detalle por usuario para tabla de seguimiento
    const usuariosRes = await pool.query(`
      SELECT 
        u.id,
        u.nombre,
        u.email,
        COALESCE(u.rol, 'lector') AS rol,
        COALESCE(u.nivel_lector, 'Principiante') AS nivel_lector,
        COALESCE(u.puntos_acumulados, 0)::INT AS puntos_acumulados,
        COALESCE(u.dias_leidos, 0)::INT AS dias_leidos,
        COUNT(DISTINCT l.id)::INT AS total_libros,
        COUNT(DISTINCT l.id) FILTER (WHERE l.estado = 'Terminado')::INT AS libros_terminados,
        COALESCE(SUM(l.pagina_actual), 0)::INT AS paginas_leidas,
        COALESCE(m.interacciones_guido, 0)::INT AS interacciones_guido
      FROM usuarios u
      LEFT JOIN libros l ON l.usuario_id = u.id
      LEFT JOIN (
        SELECT usuario_id, SUM(interacciones_chat) AS interacciones_guido
        FROM metricas_uso
        GROUP BY usuario_id
      ) m ON m.usuario_id = u.id
      GROUP BY u.id, u.nombre, u.email, u.rol, u.nivel_lector, u.puntos_acumulados, u.dias_leidos, m.interacciones_guido
      ORDER BY u.puntos_acumulados DESC, u.id ASC
    `);

    res.json({
      success: true,
      resumen: {
        totalUsuarios: Number(kpis.total_usuarios) || 0,
        puntosTotales: Number(kpis.puntos_totales) || 0,
        totalLibros: Number(kpis.total_libros) || 0,
        librosTerminados: Number(kpis.libros_terminados) || 0,
        paginasTotales: Number(kpis.paginas_totales) || 0,
        interaccionesTotales: Number(kpis.interacciones_totales) || 0,
        retosCompletadosTotales: Number(kpis.retos_completados_totales) || 0
      },
      distribucionNiveles: nivelesRes.rows,
      actividadDiaria: actividadDiariaRes.rows.reverse(),
      usuarios: usuariosRes.rows
    });
  } catch (err) {
    console.error('Error en /api/admin/resumen:', err);
    res.status(500).json({ success: false, error: 'Error al generar el resumen administrativo' });
  }
});

// 📌 GUARDAR SUSCRIPCIÓN WEB PUSH DEL DISPOSITIVO
app.post('/api/notificaciones/suscribir', async (req, res) => {
  try {
    const { usuarioId, subscription } = req.body;
    if (!usuarioId || !subscription?.endpoint || !subscription?.keys) {
      return res.status(400).json({ success: false, error: 'Datos de suscripción incompletos' });
    }

    await pool.query(
      `INSERT INTO push_suscripciones (usuario_id, endpoint, p256dh, auth)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (endpoint) DO UPDATE
       SET usuario_id = EXCLUDED.usuario_id,
           p256dh = EXCLUDED.p256dh,
           auth = EXCLUDED.auth`,
      [usuarioId, subscription.endpoint, subscription.keys.p256dh, subscription.keys.auth]
    );

    await pool.query(
      'UPDATE usuarios SET notificaciones_activas = TRUE WHERE id = $1',
      [usuarioId]
    );

    res.json({ success: true });
  } catch (err) {
    console.error('Error al guardar suscripción push:', err.message);
    res.status(500).json({ success: false, error: 'Error al registrar suscripción Push' });
  }
});

// 📌 CICLO DE EVALUACIÓN DIARIA DE NOTIFICACIONES (Llamado por cron cada 15 min)
app.get('/api/notificaciones/ejecutar-ciclo', async (req, res) => {
  try {
    const secret = req.query.secret || req.headers['x-cron-secret'];
    if (process.env.CRON_SECRET && secret !== process.env.CRON_SECRET) {
      return res.status(401).json({ success: false, error: 'No autorizado' });
    }

    const candidatosRes = await pool.query(`
      SELECT u.id, u.nombre, u.dias_leidos, u.meta_semanal, u.hora_recordatorio,
             (CURRENT_TIMESTAMP AT TIME ZONE 'America/Mexico_City')::date AS fecha_hoy,
             (
               SELECT titulo FROM libros
               WHERE usuario_id = u.id AND estado = 'Leyendo'
               ORDER BY fecha_actualizacion DESC LIMIT 1
             ) AS libro_actual
      FROM usuarios u
      WHERE u.notificaciones_activas = TRUE
        AND u.hora_recordatorio IS NOT NULL
        AND COALESCE(u.dias_leidos, 0) < COALESCE(u.meta_semanal, 3)
        AND (CURRENT_TIMESTAMP AT TIME ZONE 'America/Mexico_City')::time >= u.hora_recordatorio
        AND NOT EXISTS (
          SELECT 1 FROM notificaciones n
          WHERE n.usuario_id = u.id
            AND n.fecha_objetivo = (CURRENT_TIMESTAMP AT TIME ZONE 'America/Mexico_City')::date
        )
    `);

    let enviadas = 0;

    for (const u of candidatosRes.rows) {
      const diasLeidos = Number(u.dias_leidos || 0);
      const meta = Number(u.meta_semanal || 3);
      const faltantes = Math.max(1, meta - diasLeidos);
      const titulo = 'Guido • Hora de tu lectura diaria';
      const mensaje = u.libro_actual
        ? `¡Hola ${u.nombre || 'lector'}! Continúa con "${u.libro_actual}". Te ${faltantes === 1 ? 'falta 1 día' : `faltan ${faltantes} días`} para cumplir tu meta semanal.`
        : `¡Hola ${u.nombre || 'lector'}! Es la hora de tu registro diario. Te ${faltantes === 1 ? 'falta 1 día' : `faltan ${faltantes} días`} para cumplir tu meta semanal.`;

      const notifInsert = await pool.query(
        `INSERT INTO notificaciones (usuario_id, titulo, mensaje, fecha_objetivo, hora_programada, estado)
         VALUES ($1, $2, $3, $4, $5, 'entregada')
         ON CONFLICT (usuario_id, fecha_objetivo) DO NOTHING
         RETURNING id`,
        [u.id, titulo, mensaje, u.fecha_hoy, u.hora_recordatorio]
      );

      if (notifInsert.rows.length === 0) continue;

      const subsRes = await pool.query(
        'SELECT id, endpoint, p256dh, auth FROM push_suscripciones WHERE usuario_id = $1',
        [u.id]
      );

      const payload = JSON.stringify({ title: titulo, body: mensaje, url: '/' });

      for (const sub of subsRes.rows) {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth }
            },
            payload
          );
          enviadas++;
        } catch (pushErr) {
          if (pushErr.statusCode === 404 || pushErr.statusCode === 410) {
            await pool.query('DELETE FROM push_suscripciones WHERE id = $1', [sub.id]);
          }
        }
      }
    }

    res.json({
      success: true,
      usuariosEvaluados: candidatosRes.rows.length,
      notificacionesPushEnviadas: enviadas
    });
  } catch (err) {
    console.error('Error en /api/notificaciones/ejecutar-ciclo:', err.message);
    res.status(500).json({ success: false, error: 'Error ejecutando ciclo de notificaciones' });
  }
});

// 📌 ARRANCAR SERVIDOR
const PORT = process.env.PORT || 5001;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Servidor backend escuchando en http://192.168.1.83:${PORT}`);
});