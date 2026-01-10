CREATE TABLE IF NOT EXISTS tickets (
  id SERIAL PRIMARY KEY,
  email_solicitante VARCHAR(255),
  asunto VARCHAR(255),
  descripcion VARCHAR(255),
  tipo_ticket VARCHAR(255),
  departamento VARCHAR(255),
  prioridad VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Optional index for faster queries by created_at
CREATE INDEX IF NOT EXISTS idx_tickets_created_at ON tickets(created_at);