import type { Config } from 'jest';

const config: Config = {
  testEnvironment: 'node',
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { tsconfig: { module: 'commonjs' } }],
  },
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    // `import 'server-only'` throws outside a server bundle; in tests we are on the server, so use Next's no-op build of it.
    '^server-only$': 'next/dist/compiled/server-only/empty',
  },
  testMatch: ['**/__tests__/**/*.test.ts'],
  clearMocks: true,
};

export default config;
