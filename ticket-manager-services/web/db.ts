import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const query = (text: string, params?: any[]) => pool.query(text, params);

export const initDB = async () => {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS tickets (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        prioridad VARCHAR(20) CHECK (prioridad IN ('baja', 'media', 'alta', 'critica')),
        area VARCHAR(20) CHECK (area IN ('IT', 'RRHH', 'Finanzas', 'Legal', 'Ventas')),
        asunto VARCHAR(255) NOT NULL,
        descripcion TEXT,
        solicitante_email VARCHAR(255),
        tipo_ticket VARCHAR(20)
      );
    `);
  } finally {
    client.release();
  }
};
