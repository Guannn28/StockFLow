import { testDatabaseUrl } from './src/config/env.ts';
import { defineConfig as ormConfig } from '@prisma/orm-postgres/config';
import { definePrismaConfig } from 'prisma/config';

export default definePrismaConfig({
  orm: ormConfig({
    contract: './prisma/contract.prisma',
    migrations: { dir: './prisma/migrations' },
    db: {
      connection: process.env.npm_lifecycle_event === 'db:migrate:test'
        ? testDatabaseUrl()
        : process.env.DATABASE_URL,
    },
  }),
});
