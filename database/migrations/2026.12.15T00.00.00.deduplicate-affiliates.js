'use strict';

// Keep the earliest affiliate for each wallet and code before Strapi adds both unique constraints.
async function up(knex) {
  const table = 'affiliates';
  if (!(await knex.schema.hasTable(table))) return;

  const affiliates = await knex(table)
    .select('id', 'wallet_address', 'code')
    .orderByRaw('?? asc nulls last', ['created_at'])
    .orderBy('id');

  const wallets = new Set();
  const codes = new Set();

  for (const { id, wallet_address, code } of affiliates) {
    if (wallets.has(wallet_address) || codes.has(code)) {
      await knex(table).where({ id }).delete();
      continue;
    }

    if (wallet_address != null) wallets.add(wallet_address);
    if (code != null) codes.add(code);
  }
}

module.exports = { up };
