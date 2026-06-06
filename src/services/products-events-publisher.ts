import { randomUUID } from 'node:crypto';
import { channel } from '../lib/rabbitmq.js';
import type { Product } from '../schemas/products.js';

export interface ProductEventPayload {
  event_id: string;
  timestamp: string;
  event_type: ProductEvent;
  payload: Product;
}

export const PRODUCT_EVENTS_EXCHANGE = 'product.events';

await channel.assertExchange(PRODUCT_EVENTS_EXCHANGE, 'topic', {
  durable: true,
});

export enum ProductEvent {
  Created = 'product.created',
  Updated = 'product.updated',
  Deleted = 'product.deleted',
}

export async function publishProductEvent(eventType: ProductEvent, product: Product): Promise<void> {
  const event: ProductEventPayload = {
    event_id: randomUUID(),
    timestamp: new Date().toISOString(),
    event_type: eventType,
    payload: product,
  };

  try {
    const published = channel.publish(PRODUCT_EVENTS_EXCHANGE, eventType, Buffer.from(JSON.stringify(event)), {
      persistent: true,
      contentType: 'application/json',
      timestamp: Date.now(),
    });

    if (!published) {
      throw new Error('RabbitMQ write buffer is full');
    }
  } catch (error) {
    console.error(`Failed to publish ${eventType} event`, error);

    throw error;
  }
}
