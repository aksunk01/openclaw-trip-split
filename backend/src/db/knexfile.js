const path = require('path');

module.exports = {
  client: 'sqlite3',
  connection: {
    filename: process.env.DB_FILE || path.join(__dirname, '../../data/tripsplit.sqlite3')
  },
  useNullAsDefault: true,
  pool: {
    afterCreate: (conn, cb) => conn.run('PRAGMA foreign_keys = ON', cb)
  },
  migrations: {
    directory: path.join(__dirname, 'migrations')
  }
};
