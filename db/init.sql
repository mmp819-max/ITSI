CREATE TABLE IF NOT EXISTS tickets (
  id SERIAL PRIMARY KEY,
  fecha TIMESTAMP NULL,
  email_solicitante TEXT,
  asunto TEXT,
  descripcion TEXT,
  tipo_ticket TEXT,
  departamento TEXT,
  prioridad TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Optional index for faster queries by created_at
CREATE INDEX IF NOT EXISTS idx_tickets_created_at ON tickets(created_at);