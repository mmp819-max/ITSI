import Broker from 'rascal';
import { rascalConfig } from './rascalConfig';

const sendEmailNotification = async (ticketData: any) => {
  const webhookUrl = process.env.WEBHOOK_URL || 'https://webhook.site/12345678-1234-1234-1234-123456789000';
  
  const emailPayload = {
    ticket_id: ticketData.id,
    asunto: ticketData.asunto,
    descripcion: ticketData.descripcion,
    status: 'cerrado',
    message: `El ticket '${ticketData.asunto}' ha sido cerrado.`
  };

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(emailPayload),
    });
    console.log(` [✓] Email enviado para ticket ID=${ticketData.id} (Status: ${response.status})`);
  } catch (e) {
    console.error(` [✗] Error al enviar email para ticket ID=${ticketData.id}: ${e}`);
  }
};

const start = async () => {
  try {
    const broker = await Broker.BrokerAsPromised.create(rascalConfig);
    broker.on('error', (err: any) => {
      console.error('Broker error', err);
    });

    const subscription = await broker.subscribe('ticket_closed_sub');
    subscription
      .on('message', async (message: any, content: any, ackOrNack: any) => {
        try {
          const ticketData = content;
          console.log(` [📧] Notificación recibida para ticket ID=${ticketData.id}, Asunto='${ticketData.asunto}'`);
          await sendEmailNotification(ticketData);
          ackOrNack();
        } catch (err) {
          console.error('Error processing message', err);
          ackOrNack(err, { strategy: 'nack', defer: 0, requeue: false });
        }
      })
      .on('error', (err: any) => {
        console.error('Subscription error', err);
      });

    console.log(' [*] Notifier esperando mensajes. Para salir presione CTRL+C');
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

start();
