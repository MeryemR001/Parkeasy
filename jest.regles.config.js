// Tests des règles Firestore. À lancer avec « npm run test:regles » (émulateur, Java 21).
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/regles/**/*.test.js'],
  transform: { '\\.js$': 'babel-jest' },
  testTimeout: 20000,
};
