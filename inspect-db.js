const Database = require('./src/backend/node_modules/better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'couponify.db');
const db = new Database(dbPath, { readonly: true });

console.log('=== DATABASE INSPECTION ===\n');

// Get all tables
console.log('TABLES:');
const tables = db.prepare(`
  SELECT name FROM sqlite_master 
  WHERE type='table' 
  ORDER BY name
`).all();

tables.forEach(t => console.log(`  - ${t.name}`));
console.log('');

// Get schema for each table
tables.forEach(table => {
  if (table.name.startsWith('sqlite_')) return;
  
  console.log(`\n=== ${table.name.toUpperCase()} ===`);
  const info = db.prepare(`PRAGMA table_info(${table.name})`).all();
  console.log('Columns:');
  info.forEach(col => {
    const pk = col.pk ? ' [PK]' : '';
    const nn = col.notnull ? ' NOT NULL' : '';
    const def = col.dflt_value ? ` DEFAULT ${col.dflt_value}` : '';
    console.log(`  ${col.name}: ${col.type}${pk}${nn}${def}`);
  });
  
  // Row count
  const count = db.prepare(`SELECT COUNT(*) as c FROM ${table.name}`).get();
  console.log(`Rows: ${count.c}`);
  
  // Foreign keys
  const fks = db.prepare(`PRAGMA foreign_key_list(${table.name})`).all();
  if (fks.length > 0) {
    console.log('Foreign Keys:');
    fks.forEach(fk => {
      console.log(`  ${fk.from} -> ${fk.table}(${fk.to})`);
    });
  }
  
  // Indexes
  const indexes = db.prepare(`PRAGMA index_list(${table.name})`).all();
  if (indexes.length > 0) {
    console.log('Indexes:');
    indexes.forEach(idx => {
      const unique = idx.unique ? ' [UNIQUE]' : '';
      console.log(`  ${idx.name}${unique}`);
    });
  }
});

console.log('\n\n=== DATA SAMPLES ===\n');

// Show sample data from key tables
const sampleTables = ['users', 'merchants', 'customers', 'campaigns', 'coupons', 'redemptions'];
sampleTables.forEach(tableName => {
  try {
    const rows = db.prepare(`SELECT * FROM ${tableName} LIMIT 3`).all();
    if (rows.length > 0) {
      console.log(`\n${tableName} (first ${rows.length} rows):`);
      rows.forEach((row, i) => {
        console.log(`  Row ${i + 1}:`, JSON.stringify(row, null, 2));
      });
    }
  } catch (e) {
    // Table might not exist
  }
});

db.close();
console.log('\n\n=== END ===');
