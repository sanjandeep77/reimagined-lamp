const fs = require('fs');
const path = require('path');
const db = require('./db/connection');

const schemaPath = path.join(__dirname, '../../schema.sql');

try {
  const schema = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schema);
  console.log('✅ Database initialized with schema.sql');
} catch (err) {
  console.error('❌ Failed to initialize database:', err.message);
}
