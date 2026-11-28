exports.up = async function (knex) {
  await knex.schema.createTable('trips', (table) => {
    table.increments('id').primary();
    table.string('name').notNullable();
    table.string('currency').notNullable().defaultTo('USD');
    table.boolean('archived').notNullable().defaultTo(false);
    table.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('user_tags', (table) => {
    table.increments('id').primary();
    table.string('name').notNullable();
    table.integer('trip_id').notNullable().references('id').inTable('trips').onDelete('CASCADE');
  });

  await knex.schema.createTable('transactions', (table) => {
    table.increments('id').primary();
    table.integer('trip_id').notNullable().references('id').inTable('trips').onDelete('CASCADE');
    table.decimal('amount', 10, 2).notNullable();
    table.string('description').notNullable();
    table.string('category').notNullable().defaultTo('other');
    table.string('split_type').notNullable().defaultTo('equal'); // equal | exact | percentage
    table.string('receipt_url');
    table.integer('owner_tag_id').notNullable().references('id').inTable('user_tags');
    table.date('occurred_at').defaultTo(knex.fn.now());
    table.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('transaction_splits', (table) => {
    table.increments('id').primary();
    table.integer('transaction_id').notNullable().references('id').inTable('transactions').onDelete('CASCADE');
    table.integer('user_tag_id').notNullable().references('id').inTable('user_tags').onDelete('CASCADE');
    table.decimal('value', 10, 4); // null for 'equal' splits; exact $ amount or percentage otherwise
    table.unique(['transaction_id', 'user_tag_id']);
  });

  await knex.schema.createTable('settlements', (table) => {
    table.increments('id').primary();
    table.integer('trip_id').notNullable().references('id').inTable('trips').onDelete('CASCADE');
    table.integer('from_tag_id').notNullable().references('id').inTable('user_tags');
    table.integer('to_tag_id').notNullable().references('id').inTable('user_tags');
    table.decimal('amount', 10, 2).notNullable();
    table.timestamp('settled_at').defaultTo(knex.fn.now());
  });
};

exports.down = async function (knex) {
  await knex.schema.dropTableIfExists('settlements');
  await knex.schema.dropTableIfExists('transaction_splits');
  await knex.schema.dropTableIfExists('transactions');
  await knex.schema.dropTableIfExists('user_tags');
  await knex.schema.dropTableIfExists('trips');
};
