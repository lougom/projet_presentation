import pg from 'pg';
import { config } from './config.ts';

// NUMERIC -> nombre JS (pg le renvoie en texte par défaut pour ne pas perdre de précision ;
// nos valeurs (prix, nutrition) tiennent largement dans un double).
pg.types.setTypeParser(pg.types.builtins.NUMERIC, (value: string) => Number.parseFloat(value));

export const pool = new pg.Pool({ connectionString: config.databaseUrl });

export const query = <Row extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  params?: unknown[],
) => pool.query<Row>(text, params);
