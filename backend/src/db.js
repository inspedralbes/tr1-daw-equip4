import mysql from 'mysql2/promise';

// Conexión con MySQL para todo el backend.

export const db = mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'pixelplaza',
    password: process.env.DB_PASSWORD || 'pixelplaza_dev',
    database: process.env.DB_NAME || 'pixelplaza',
    allowPublicKeyRetrieval: process.env.NODE_ENV !== 'production',
    waitForConnections: true,
    connectionLimit: 10
});