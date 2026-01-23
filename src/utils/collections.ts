import { and, asc, desc, eq, gte, inArray, isNotNull, like, or, type SQL } from 'drizzle-orm';
import type { PgColumn, PgSelect } from 'drizzle-orm/pg-core';
import { db } from '../lib/db.js';
import type { PaginationQuery } from '../schemas/pagination.js';

/**
 * IMPORTANT: Don't pass a query with existing where clauses to this class.
 * It will not work as expected.
 */
export class CollectionQuery<Q extends PgSelect> {
  query: Q;
  whereClauses: SQL[] = [];

  constructor(query: Q) {
    this.query = query;
  }

  filter(column: PgColumn, value: string | number | boolean | undefined): this {
    if (value !== undefined) {
      this.whereClauses.push(eq(column, value));
    }
    return this;
  }

  filterIn(column: PgColumn, values: unknown[]): this {
    if (values.length > 0) {
      this.whereClauses.push(inArray(column, values));
    }
    return this;
  }

  search(column: PgColumn[], searchTerm: string | undefined): this {
    if (searchTerm !== undefined) {
      const orClauses = column.map((c) => like(c, `%${searchTerm}%`));
      const orClause = or(...orClauses);
      if (orClause) this.whereClauses.push(orClause);
    }
    return this;
  }

  notNull(column: PgColumn): this {
    this.whereClauses.push(isNotNull(column));
    return this;
  }

  lastNDays(column: PgColumn, days: number | undefined): this {
    if (days !== undefined && days > 0) {
      const daysAgo = new Date();
      daysAgo.setDate(daysAgo.getDate() - days);
      this.whereClauses.push(gte(column, daysAgo));
    }
    return this;
  }

  order(column: PgColumn | undefined, direction: 'asc' | 'desc' | undefined): this {
    if (column) {
      const dirFn = direction === 'desc' ? desc : asc;
      this.query = this.query.orderBy(dirFn(column));
    }
    return this;
  }

  limit(count: number | undefined): this {
    if (count !== undefined && count > 0) {
      this.query = this.query.limit(count);
    }
    return this;
  }

  async getResult() {
    return await this.query.where(and(...this.whereClauses));
  }

  async getPaginatedResult({ page, limit }: PaginationQuery) {
    console.log(this.query.toSQL());
    const offset = (page - 1) * limit;

    const total = await db.$count(this.query.where(and(...this.whereClauses)));

    const items = await this.query
      .where(and(...this.whereClauses))
      .limit(limit)
      .offset(offset);

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
