export const rascalConfig = {
  vhosts: {
    '/': {
      connection: {
        url: process.env.RABBITMQ_URL || 'amqp://guest:guest@localhost:5672',
      },
      exchanges: {
        dlx: {
          type: 'direct',
          options: { durable: true },
        },
      },
      queues: {
        ticket_created: {
          options: {
            durable: true,
            arguments: {
              'x-dead-letter-exchange': 'dlx',
            },
          },
        },
        ticket_closed: {
          options: {
            durable: true,
            arguments: {
              'x-dead-letter-exchange': 'dlx',
            },
          },
        },
        tickets_failed: {
          options: { durable: true },
        },
      },
      bindings: {
        'dlx[ticket_created] -> tickets_failed': {},
        'dlx[ticket_closed] -> tickets_failed': {},
      },
      publications: {
        ticket_created: {
          queue: 'ticket_created',
        },
        ticket_closed: {
          queue: 'ticket_closed',
        },
      },
      subscriptions: {
        // Web service doesn't subscribe
      },
    },
  },
};
