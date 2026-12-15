// src/mock/mockData.js

export const avatarOptions = [
  { id: 'guido_mono', name: 'Guido con Moño Elegante', src: '/images/Guido_mono.png' },
  { id: 'guido_parque', name: 'Guido en el Parque', src: '/images/Guido_parque.png' },
  { id: 'schnauzer_rana', name: 'Mascota con Diadema de Rana', src: '/images/Guido_rana.png' },
  { id: 'schnauzer_cama', name: 'Mascota con Traje', src: '/images/Guido_cama.png' }
];

export const mockUserProfile = {
  id: 1,
  nombre: "Mariana Ladrón de Guevara",
  email: "mariana.renata@example.com",
  avatarUrl: "/images/Guido_mono.png", // Avatar por defecto
  generosFavoritos: ["Ciencia Ficción", "Desarrollo Personal", "Novela Histórica"],
  metaSemanalDias: 5,
  diasLeidosEstaSemana: 4,
  nivelLector: "Lector Intermedio",
  puntos: 350,
};

export const mockBooks = [
  {
    id: 101,
    titulo: "Cien años de soledad",
    autor: "Gabriel García Márquez",
    genero: "Realismo Mágico",
    totalPaginas: 417,
    paginaActual: 125,
    porcentaje: 29.9,
    estado: "Leyendo",
    disponibleOffline: true,
    portadaColor: "#3b82f6"
  },
  {
    id: 102,
    titulo: "Un mundo feliz",
    autor: "Aldous Huxley",
    genero: "Ciencia Ficción",
    totalPaginas: 288,
    paginaActual: 288,
    porcentaje: 100.0,
    estado: "Completado",
    disponibleOffline: true,
    portadaColor: "#22c55e"
  },
  {
    id: 103,
    titulo: "Clean Code",
    autor: "Robert C. Martin",
    genero: "Ingeniería de Software",
    totalPaginas: 464,
    paginaActual: 45,
    porcentaje: 9.7,
    estado: "Leyendo",
    disponibleOffline: false,
    portadaColor: "#f97316"
  }
];