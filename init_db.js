const knex = require('knex')({
  client: 'sqlite3',
  connection: {
    filename: './dev.sqlite3',
  },
  useNullAsDefault: true
});

async function setup() {
  await knex.schema.dropTableIfExists('transaction_splits');
  await knex.schema.dropTableIfExists('transactions');
  await knex.schema.dropTableIfExists('user_tags');
  await knex.schema.dropTableIfExists('trips');

  await knex.schema.createTable('trips', table => {
    table.increments('id').primary();
    table.string('name').notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('user_tags', table => {
    table.increments('id').primary();
    table.string('name').notNullable();
    table.integer('trip_id').references('id').inTable('trips').onDelete('CASCADE');
  });

  await knex.schema.createTable('transactions', table => {
    table.increments('id').primary();
    table.integer('trip_id').references('id').inTable('trips').onDelete('CASCADE');
    table.decimal('amount', 10, 2).notNullable();
    table.string('description').notNullable();
    table.string('receipt_url');
    table.integer('owner_tag_id').references('id').inTable('user_tags');
  });

  await knex.schema.createTable('transaction_splits', table => {
    table.integer('transaction_id').references('id').inTable('transactions').onDelete('CASCADE');
    table.integer('user_tag_id').references('id').inTable('user_tags').onDelete('CASCADE');
    table.primary(['transaction_id', 'user_tag_id']);
  });

  console.log('Database schema initialized.');
  process.exit(0);
}

setup().catch(console.error);
