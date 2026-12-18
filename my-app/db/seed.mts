// Dev-only seed: 1 admin, 2 trainers, 3 members, classes, memberships, bookings.
// Run via `pnpm db:seed`. Refuses to run in production or on a non-empty database.
import argon2 from "@node-rs/argon2";
import postgres from "postgres";

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to seed: NODE_ENV=production");
  process.exit(1);
}
const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

const password = process.env.SEED_PASSWORD ?? "ChangeMe!Dev123";
const sql = postgres(url, { max: 1, onnotice: () => {} });

try {
  const [{ count }] = await sql<{ count: number }[]>`select count(*)::int as count from users`;
  if (count > 0) {
    console.log("Database already has users; skipping seed.");
  } else {
    const passwordHash = await argon2.hash(password);
    const people = [
      { email: "admin@gym.local", fullName: "Ada Admin", role: "ADMIN" },
      { email: "trainer1@gym.local", fullName: "Tom Trainer", role: "TRAINER" },
      { email: "trainer2@gym.local", fullName: "Tina Trainer", role: "TRAINER" },
      { email: "member1@gym.local", fullName: "Mia Member", role: "MEMBER" },
      { email: "member2@gym.local", fullName: "Max Member", role: "MEMBER" },
      { email: "member3@gym.local", fullName: "Eve Expired", role: "MEMBER" },
    ] as const;

    await sql.begin(async (tx) => {
      const ids: Record<string, string> = {};
      for (const p of people) {
        const [row] = await tx<{ id: string }[]>`
          insert into users (email, password_hash, full_name, role)
          values (${p.email}, ${passwordHash}, ${p.fullName}, ${p.role})
          returning id`;
        ids[p.email] = row.id;
      }

      const day = 24 * 60 * 60 * 1000;
      const now = Date.now();
      const memberships = [
        { email: "member1@gym.local", status: "ACTIVE", start: now - 30 * day, end: now + 335 * day },
        { email: "member2@gym.local", status: "ACTIVE", start: now - 5 * day, end: now + 25 * day },
        { email: "member3@gym.local", status: "EXPIRED", start: now - 400 * day, end: now - 35 * day },
      ];
      for (const m of memberships) {
        await tx`
          insert into memberships (member_id, plan, status, starts_at, ends_at)
          values (${ids[m.email]}, 'MONTHLY', ${m.status}, ${new Date(m.start)}, ${new Date(m.end)})`;
      }

      const classes = [
        { trainer: "trainer1@gym.local", title: "Morning HIIT", offset: 1, capacity: 10 },
        { trainer: "trainer1@gym.local", title: "Strength Basics", offset: 2, capacity: 8 },
        { trainer: "trainer2@gym.local", title: "Yoga Flow", offset: 1, capacity: 2 },
      ];
      const classIds: string[] = [];
      for (const c of classes) {
        const startsAt = new Date(now + c.offset * day);
        const endsAt = new Date(startsAt.getTime() + 60 * 60 * 1000);
        const [row] = await tx<{ id: string }[]>`
          insert into gym_classes (trainer_id, title, starts_at, ends_at, capacity)
          values (${ids[c.trainer]}, ${c.title}, ${startsAt}, ${endsAt}, ${c.capacity})
          returning id`;
        classIds.push(row.id);
      }

      await tx`insert into bookings (member_id, class_id) values (${ids["member1@gym.local"]}, ${classIds[0]})`;
      await tx`insert into bookings (member_id, class_id) values (${ids["member2@gym.local"]}, ${classIds[2]})`;
    });

    console.log(`Seeded ${people.length} users (${people.map((p) => p.email).join(", ")}).`);
    console.log("Password for all seed users: value of SEED_PASSWORD (or the dev default in db/seed.mts).");
  }
} finally {
  await sql.end();
}
