/* eslint-disable no-console */
/**
 * Manual DB seed (no Nest). For normal runs, `SystemUsersSeedService` also seeds
 * super admin + org admin on API boot when SYSTEM_USERS_SEED_ON_BOOT is not "false".
 */
const bcrypt = require('bcrypt');
const { Client } = require('pg');
const crypto = require('crypto');

async function main() {
  const databaseUrl =
    process.env.DATABASE_URL ||
    'postgres://postgres:postgres@localhost:5433/gym_saas';
  const organizationId =
    process.env.SEED_ORG_ID || '779e1a88-1027-4ac0-bb29-61ce602ea823';
  const email = (process.env.SEED_SUPER_ADMIN_EMAIL || 'superadmin@saas.com')
    .trim()
    .toLowerCase();
  const password = process.env.SEED_SUPER_ADMIN_PASSWORD || 'Admin1234!';

  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await client.query(
      `ALTER TYPE users_role_enum ADD VALUE IF NOT EXISTS 'SUPER_ADMIN'`,
    );
    await client.query(
      `ALTER TYPE users_role_enum ADD VALUE IF NOT EXISTS 'ATHLETE'`,
    );

    // Ensure default org exists for local testing.
    await client.query(
      `
      INSERT INTO organizations (id, name, slug, email, phone)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (slug) DO NOTHING
      `,
      [
        organizationId,
        'Default Gym',
        'default-gym',
        'info@default-gym.com',
        '+20123456789',
      ],
    );

    const rounds = Number(process.env.BCRYPT_ROUNDS || 10);
    const hashed = await bcrypt.hash(password, rounds);
    const userId = crypto.randomUUID();
    await client.query(
      `
      INSERT INTO users (id, "organizationId", email, password, role, "isActive")
      VALUES ($1, $2, $3, $4, $5, true)
      ON CONFLICT ("organizationId", email) DO UPDATE
      SET role = EXCLUDED.role,
          password = EXCLUDED.password,
          "isActive" = true
      `,
      [userId, organizationId, email, hashed, 'SUPER_ADMIN'],
    );

    console.log('SUPER_ADMIN seed complete:');
    console.log(`- organizationId: ${organizationId}`);
    console.log(`- email: ${email}`);
    console.log(`- password: ${password}`);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('Failed to seed SUPER_ADMIN:', err);
  process.exit(1);
});

