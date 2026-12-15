// backend-asistente/db.js
require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

// Manejo de errores global del pool para evitar que la app colapse
pool.on('error', (err) => {
  console.error('⚠️ Error inesperado en el cliente de PostgreSQL:', err);
});

module.exports = pool;