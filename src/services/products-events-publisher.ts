import { randomUUID } from 'node:crypto';
import { channel, PRODUCT_EVENTS_EXCHANGE } from '../lib/rabbitmq.js';
import type { Product } from '../schemas/products.js';

export interface ProductDeletedPayload {
  id: string;
}

export interface ProductCreatedOrUpdatedEventPayload {
  event_id: string;
  timestamp: string;
  event_type: ProductEvent.Created | ProductEvent.Updated;
  payload: Product;
}

export interface ProductDeletedEventPayload {
  event_id: string;
  timestamp: string;
  event_type: ProductEvent.Deleted;
  payload: ProductDeletedPayload;
}

export type ProductEventPayload = ProductCreatedOrUpdatedEventPayload | ProductDeletedEventPayload;

export enum ProductEvent {
  Created = 'product.created',
  Updated = 'product.updated',
  Deleted = 'product.deleted',
}

// Overload #1
export function publishProductEvent(
  eventType: ProductEvent.Created | ProductEvent.Updated,
  payload: Product,
): Promise<void>;

// Overload #2
export function publishProductEvent(eventType: ProductEvent.Deleted, payload: ProductDeletedPayload): Promise<void>;

// Actual implementation
export async function publishProductEvent(
  eventType: ProductEvent,
  payload: Product | ProductDeletedPayload,
): Promise<void> {
  const event: ProductEventPayload = {
    event_id: randomUUID(),
    timestamp: new Date().toISOString(),
    event_type: eventType,
    payload,
  } as ProductEventPayload;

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
