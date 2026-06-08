import amqp from 'amqplib';
import env from '../env.js';

export const connection = await amqp.connect(env.RABBITMQ_URL);

export const channel = await connection.createChannel();

export const PRODUCT_EVENTS_EXCHANGE = 'product.events';

connection.on('error', (err) => {
  console.error('RabbitMQ connection error:', err);
});

connection.on('close', () => {
  console.error('RabbitMQ connection closed');
});

const exchange = 'product.events';

await channel.assertExchange(exchange, 'topic', {
  durable: true,
});

const bindings = {
  product_created: 'product.created',
  product_updated: 'product.updated',
  product_deleted: 'product.deleted',
};

for (const [queue, routingKey] of Object.entries(bindings)) {
  await channel.assertQueue(queue, {
    durable: true,
    arguments: {
      'x-queue-type': 'quorum',
    },
  });

  await channel.bindQueue(queue, exchange, routingKey);
}

await channel.assertExchange(PRODUCT_EVENTS_EXCHANGE, 'topic', {
  durable: true,
});
