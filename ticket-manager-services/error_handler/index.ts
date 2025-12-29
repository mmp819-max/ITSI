import Broker from 'rascal';
import { rascalConfig } from './rascalConfig';
import { appendFile } from 'node:fs/promises';

const start = async () => {
  try {
    const broker = await Broker.BrokerAsPromised.create(rascalConfig);
    broker.on('error', (err: any) => {
      console.error('Broker error', err);
    });

    const subscription = await broker.subscribe('tickets_failed_sub');
    subscription
      .on('message', async (message: any, content: any, ackOrNack: any) => {
        try {
          // Content might be Buffer or JSON depending on how it was sent and if Rascal parsed it.
          // If it came from DLX, it might be the original message body.
          // Python code: f.write(f"{time.ctime()}: {body.decode()}\n")
          
          let bodyStr = '';
          if (Buffer.isBuffer(content)) {
            bodyStr = content.toString();
          } else if (typeof content === 'object') {
            bodyStr = JSON.stringify(content);
          } else {
            bodyStr = String(content);
          }

          console.log(` [x] Error recibido: ${bodyStr}`);
          
          const logEntry = `${new Date().toString()}: ${bodyStr}\n`;
          await appendFile('/app/error_log.txt', logEntry);
          
          ackOrNack();
        } catch (err) {
          console.error('Error processing message', err);
          ackOrNack(err, { strategy: 'nack', defer: 0, requeue: false });
        }
      })
      .on('error', (err: any) => {
        console.error('Subscription error', err);
      });

    console.log(' [*] ErrorHandler esperando mensajes fallidos.');
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

start();
