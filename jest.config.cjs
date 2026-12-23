module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  moduleNameMapper: { '\\.(webp|wav)$': '<rootDir>/scripts/jest-picture.js' },
  testMatch: ['**/__tests__/**/*.test.ts'],
};
