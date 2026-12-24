// `npm run balance`: a simulated player plays many games with every character (takes minutes, so it is not in `npm test`).
module.exports = { ...require('./jest.config.cjs'), roots: ['<rootDir>/tests/balance'], testMatch: ['**/*.sim.ts'] };
