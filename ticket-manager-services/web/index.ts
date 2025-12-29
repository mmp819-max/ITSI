import Fastify from 'fastify';
import Broker from 'rascal';
import { rascalConfig } from './rascalConfig';
import { query, initDB } from './db';

const app = Fastify({ logger: true });

let broker: any;

const start = async () => {
  try {
    await initDB();
    console.log('Database initialized');

    broker = await Broker.BrokerAsPromised.create(rascalConfig);
    broker.on('error', (err: any) => {
      console.error('Broker error', err);
    });
    console.log('RabbitMQ Broker initialized');

    await app.listen({ port: 5000, host: '0.0.0.0' });
    console.log('Server listening on port 5000');
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

app.get('/tickets', async (request, reply) => {
  const res = await query('SELECT * FROM tickets');
  return { tickets: res.rows };
});

app.post('/tickets', async (request, reply) => {
  const { asunto, descripcion, prioridad, area, solicitante_email } = request.body as any;

  if (!asunto) {
    return reply.code(400).send({ error: 'Bad request: asunto is required' });
  }

  const allowedPriorities = ['baja', 'media', 'alta', 'critica', null, undefined];
  if (!allowedPriorities.includes(prioridad)) {
    return reply.code(400).send({ error: "Invalid prioridad: must be 'baja', 'media', 'alta', 'critica'" });
  }

  const allowedAreas = ['IT', 'RRHH', 'Finanzas', 'Legal', 'Ventas', null, undefined];
  if (!allowedAreas.includes(area)) {
    return reply.code(400).send({ error: "Invalid area: must be 'IT', 'RRHH', 'Finanzas', 'Legal', 'Ventas'" });
  }

  const res = await query(
    'INSERT INTO tickets (asunto, descripcion, prioridad, area, solicitante_email) VALUES ($1, $2, $3, $4, $5) RETURNING *',
    [asunto, descripcion || '', prioridad, area, solicitante_email]
  );
  const newTicket = res.rows[0];

  try {
    const publication = await broker.publish('ticket_created', newTicket);
    publication.on('error', (err: any) => {
      console.error('Error publishing message', err);
    });
    console.log(`[x] Sent message to queue 'ticket_created'`);
  } catch (e) {
    console.error('Error publishing message:', e);
  }

  return reply.code(201).send({ ticket: newTicket });
});

app.post('/tickets/test-malformed', async (request, reply) => {
  const message = { descripcion: 'This is a bad ticket with no asunto', id: 'invalid-uuid' };
  try {
    const publication = await broker.publish('ticket_created', message);
    publication.on('error', (err: any) => {
        console.error('Error publishing message', err);
    });
  } catch (e) {
      console.error('Error publishing message:', e);
  }
  return { status: 'Malformed message sent' };
});

app.put('/tickets/:id/close', async (request, reply) => {
  const { id } = request.params as any;
  
  const res = await query('SELECT * FROM tickets WHERE id = $1', [id]);
  if (res.rows.length === 0) {
    return reply.code(404).send({ error: 'Ticket not found' });
  }

  await query("UPDATE tickets SET estado = 'cerrado', updated_at = NOW() WHERE id = $1", [id]);
  const updatedTicket = (await query('SELECT * FROM tickets WHERE id = $1', [id])).rows[0];

  try {
    const publication = await broker.publish('ticket_closed', updatedTicket);
    publication.on('error', (err: any) => {
        console.error('Error publishing message', err);
    });
  } catch (e) {
      console.error('Error publishing message:', e);
  }

  return { ticket: updatedTicket };
});

start();