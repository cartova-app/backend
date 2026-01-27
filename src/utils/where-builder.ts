import { and, eq, ilike, inArray, isNotNull, or, type SQL } from 'drizzle-orm';
import type { PgColumn } from 'drizzle-orm/pg-core';

export const whereBuilder = () => {
  const clauses: SQL[] = [];

  return {
    where(clause: SQL | undefined) {
      clause && clauses.push(clause);
      return this;
    },

    filter(column: PgColumn, value: string | number | boolean | undefined) {
      if (value !== undefined) {
        clauses.push(eq(column, value));
      }
      return this;
    },

    filterIn(column: PgColumn, values: unknown[]) {
      if (values.length > 0) {
        clauses.push(inArray(column, values));
      }
      return this;
    },

    search(columns: PgColumn[], searchTerm: string | undefined) {
      if (searchTerm !== undefined) {
        const orClauses = columns.map((c) => ilike(c, `%${searchTerm}%`));
        const orClause = or(...orClauses);
        if (orClause) clauses.push(orClause);
      }
      return this;
    },

    notNull(column: PgColumn) {
      clauses.push(isNotNull(column));
      return this;
    },

    done() {
      return and(...clauses);
    },
  };
};
