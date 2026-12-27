// Tests rapides : règles du parking, service local, écrans.
const { transformIgnorePatterns } = require('jest-expo/jest-preset');

module.exports = {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/tests/unitaires/**/*.test.js'],
  testTimeout: 30000,
  setupFiles: ['<rootDir>/tests/preparation.js'],
  // @noble/hashes est écrit en modules ES : Babel doit aussi le transformer.
  transformIgnorePatterns: transformIgnorePatterns.map((motif) => motif.replace('(?!', '(?!(.*[\\\\/])?@noble[\\\\/]|')),
};
