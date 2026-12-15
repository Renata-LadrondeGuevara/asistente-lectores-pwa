const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { z } = require('zod');
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// Definición de herramientas MCP (formato compatible con SDK MCP y OpenAI Function Calling)
const toolsDefinitions = [
  {
    type: 'function',
    function: {
      name: 'obtener_biblioteca_usuario',
      description: 'Obtiene los libros registrados, estado de lectura y progreso de páginas del usuario.',
      parameters: {
        type: 'object',
        properties: {
          usuarioId: { type: 'number', description: 'ID numérico del usuario lector' }
        },
        required: ['usuarioId']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'obtener_progreso_gamificacion',
      description: 'Consulta el nivel lector, puntos acumulados, días leídos y meta semanal del usuario.',
      parameters: {
        type: 'object',
        properties: {
          usuarioId: { type: 'number', description: 'ID numérico del usuario lector' }
        },
        required: ['usuarioId']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'actualizar_progreso_libro',
      description: 'Actualiza la página actual de un libro y lo marca como Terminado si alcanzó el total de páginas.',
      parameters: {
        type: 'object',
        properties: {
          libroId: { type: 'number', description: 'ID del libro' },
          paginaActual: { type: 'number', description: 'Nueva página alcanzada' }
        },
        required: ['libroId', 'paginaActual']
      }
    }
  }
];

// Ejecutor central de herramientas contra PostgreSQL (Neon.tech)
async function ejecutarHerramienta(nombre, args = {}) {
  switch (nombre) {
    case 'obtener_biblioteca_usuario': {
      const res = await pool.query(
        `SELECT id, titulo, autor, genero, estado, pagina_actual, total_paginas
         FROM libros
         WHERE usuario_id = $1
         ORDER BY id DESC`,
        [args.usuarioId]
      );
      if (res.rows.length === 0) {
        return 'El usuario aún no tiene libros registrados en su biblioteca.';
      }
      return JSON.stringify(res.rows);
    }

    case 'obtener_progreso_gamificacion': {
      const res = await pool.query(
        `SELECT nombre, nivel_lector, puntos_acumulados, dias_leidos, meta_semanal
         FROM usuarios
         WHERE id = $1`,
        [args.usuarioId]
      );
      if (res.rows.length === 0) {
        return 'Usuario no encontrado.';
      }
      return JSON.stringify(res.rows[0]);
    }

    case 'actualizar_progreso_libro': {
      const libroRes = await pool.query(
        'SELECT titulo, total_paginas FROM libros WHERE id = $1',
        [args.libroId]
      );
      if (libroRes.rows.length === 0) {
        return 'Libro no encontrado.';
      }
      const { titulo, total_paginas } = libroRes.rows[0];
      const nuevoEstado =
        total_paginas && args.paginaActual >= total_paginas ? 'Terminado' : 'Leyendo';

      await pool.query(
        'UPDATE libros SET pagina_actual = $1, estado = $2 WHERE id = $3',
        [args.paginaActual, nuevoEstado, args.libroId]
      );

      return `Progreso actualizado para "${titulo}": página ${args.paginaActual}${
        total_paginas ? ` de ${total_paginas}` : ''
      } (Estado: ${nuevoEstado}).`;
    }

    default:
      return `Herramienta desconocida: ${nombre}`;
  }
}

// Instancia oficial McpServer registrada con las mismas herramientas
function crearServidorMCP() {
  const server = new McpServer({
    name: 'guido-lector-mcp',
    version: '1.0.0'
  });

  server.tool(
    'obtener_biblioteca_usuario',
    'Obtiene los libros registrados, estado de lectura y progreso de páginas de un usuario',
    { usuarioId: z.number() },
    async ({ usuarioId }) => ({
      content: [{ type: 'text', text: await ejecutarHerramienta('obtener_biblioteca_usuario', { usuarioId }) }]
    })
  );

  server.tool(
    'obtener_progreso_gamificacion',
    'Consulta el nivel lector, puntos acumulados, días leídos y meta semanal del usuario',
    { usuarioId: z.number() },
    async ({ usuarioId }) => ({
      content: [{ type: 'text', text: await ejecutarHerramienta('obtener_progreso_gamificacion', { usuarioId }) }]
    })
  );

  server.tool(
    'actualizar_progreso_libro',
    'Actualiza la página actual de un libro y lo marca como Terminado si alcanzó el total de páginas',
    { libroId: z.number(), paginaActual: z.number().min(0) },
    async ({ libroId, paginaActual }) => ({
      content: [{ type: 'text', text: await ejecutarHerramienta('actualizar_progreso_libro', { libroId, paginaActual }) }]
    })
  );

  return server;
}

const mcpServer = crearServidorMCP();

module.exports = {
  mcpServer,
  crearServidorMCP,
  toolsDefinitions,
  tools: toolsDefinitions,
  ejecutarHerramienta,
  executeTool: ejecutarHerramienta
};