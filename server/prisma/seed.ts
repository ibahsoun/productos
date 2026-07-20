/**
 * Prisma seed — multi-tenant, isolated.
 *
 * Each user owns a SEPARATE, EMPTY workspace (no shared demo data). This mirrors the
 * register() flow: a new sign-up gets its own workspace and starts with nothing. The
 * accounts below exist only as convenient demo logins (shared password) so you can log
 * in as different users and confirm that one user's products/projects are never visible
 * to another.
 *
 * Run with `pnpm prisma:seed`. NOTE: this is a full reset — it deletes every workspace
 * (cascading all data and users) and recreates only these demo accounts.
 */
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

/** Shared password for every demo login below: <email> / password123 */
const DEMO_PASSWORD = 'password123';

/** Demo login accounts — each gets its own isolated, empty workspace. */
const ACCOUNTS = [
  { id: '1', name: 'Alex Chen', email: 'alex@productos.dev', role: 'Owner' },
  { id: '2', name: 'Sarah Kim', email: 'sarah@productos.dev', role: 'Owner' },
  { id: '3', name: 'Marcus Wright', email: 'marcus@productos.dev', role: 'Owner' },
  { id: '4', name: 'Elena Garcia', email: 'elena@productos.dev', role: 'Owner' },
  { id: '5', name: 'Devon Park', email: 'devon@productos.dev', role: 'Owner' },
  { id: '6', name: 'Priya Nair', email: 'priya@productos.dev', role: 'Owner' },
  { id: '7', name: 'Tomás Silva', email: 'tomas@productos.dev', role: 'Owner' },
  { id: '8', name: 'Hannah Lee', email: 'hannah@productos.dev', role: 'Owner' },
  { id: '9', name: 'Omar Haddad', email: 'omar@productos.dev', role: 'Owner' },
  { id: '10', name: 'Yuki Tanaka', email: 'yuki@productos.dev', role: 'Owner' },
];

async function main() {
  console.log('Resetting to isolated, empty per-user workspaces…');

  // Full reset: deleting workspaces cascades all child rows (users + every domain table).
  await prisma.workspace.deleteMany();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const a of ACCOUNTS) {
    await prisma.workspace.create({
      data: { id: `ws_${a.id}`, name: `${a.name}'s Workspace`, slug: `ws-${a.id}` },
    });
    await prisma.user.create({
      data: {
        id: `user_${a.id}`,
        workspaceId: `ws_${a.id}`,
        email: a.email,
        name: a.name,
        role: a.role,
        passwordHash,
      },
    });
  }

  console.table({
    workspaces: await prisma.workspace.count(),
    users: await prisma.user.count(),
    products: await prisma.product.count(),
  });
  console.log(`Seed complete — ${ACCOUNTS.length} isolated accounts, each with an empty workspace.`);
  console.log('Demo login: alex@productos.dev / password123 (every demo account shares this password).');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
