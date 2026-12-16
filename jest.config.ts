import type { Config } from 'jest';

const config: Config = {
  testEnvironment: 'node',
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { tsconfig: { module: 'commonjs' } }],
    // three.js ships as ES modules; the Net Lab body-motion maths is tested with the real library, so it is compiled for jest
    '^.+/node_modules/three/.+\\.js$': ['ts-jest', { tsconfig: { module: 'commonjs', allowJs: true }, diagnostics: false }],
  },
  transformIgnorePatterns: ['/node_modules/(?!three/)'],
  moduleNameMapper: {
    // Stylesheets are not code: tests import components that import .css, so give them an empty module.
    '\\.css$': '<rootDir>/src/__tests__/__mocks__/style.js',
    '^three$': '<rootDir>/node_modules/three/build/three.module.js',
    '^@/(.*)$': '<rootDir>/src/$1',
    // `import 'server-only'` throws outside a server bundle; in tests we are on the server, so use Next's no-op build of it.
    '^server-only$': 'next/dist/compiled/server-only/empty',
  },
  testMatch: ['**/__tests__/**/*.test.ts'],
  clearMocks: true,
};

export default config;
