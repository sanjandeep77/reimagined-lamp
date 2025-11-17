module.exports = { 
  testEnvironment: 'node',
  roots: ['<rootDir>/../../tests/backend'],
  collectCoverage: true,
  coverageDirectory: '<rootDir>/../../coverage',
  collectCoverageFrom: [
    'modules/**/*.js',
    'db/**/*.js',
    'middleware/**/*.js',
    'jobs/**/*.js',
    'utils/**/*.js',
    'app.js'
  ],
  coveragePathIgnorePatterns: [
    '/node_modules/',
    '.*\\.routes\\.js$',
    '.*\\.validators\\.js$'
  ],
  coverageReporters: ['text', 'lcov', 'html', 'text-summary']
};
