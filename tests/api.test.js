require("dotenv").config();
const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const BASE = "http://localhost:5000";
const testUsers = [];

async function request(path, method = "GET", body, token) {
  return fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` })
    },
    ...(body !== undefined && { body: JSON.stringify(body) })
  });
}

async function createUser() {
  const email = `test-${randomUUID()}@example.com`;
  const password = randomUUID();

  const register = await request("/auth/register", "POST", { email, password });
  assert.equal(register.status, 200);

  const { userId } = await register.json();
  testUsers.push({ id: userId, email });

  const login = await request("/auth/login", "POST", { email, password });
  assert.equal(login.status, 200);

  const { token } = await login.json();
  assert.ok(token);
  return token;
}

after(async () => {
  try {
    for (const user of testUsers) {
      const existing = await prisma.user.findFirst({ where: user });
      if (!existing) continue;

      await prisma.$transaction([
        prisma.task.deleteMany({ where: { userId: user.id } }),
        prisma.user.deleteMany({ where: user })
      ]);
    }
  } finally {
    await prisma.$disconnect();
  }
});

test("API health check", async () => {
  const res = await request("/test");
  assert.equal(res.status, 200);
  assert.equal((await res.json()).ok, true);
});

test("Rejects unauthenticated task access", async () => {
  assert.equal((await request("/tasks")).status, 401);
});

test("Rejects invalid authentication token", async () => {
  assert.equal((await request("/tasks", "GET", undefined, "invalid")).status, 401);
});

test("Authenticated CRUD and filtered pagination", async () => {
  const token = await createUser();

  const created = await request("/tasks", "POST", { title: "Automated test task" }, token);
  assert.equal(created.status, 200);
  const task = await created.json();

  const list = await request("/tasks", "GET", undefined, token);
  assert.equal(list.status, 200);
  assert.equal((await list.json()).pagination.total, 1);

  const update = await request(`/tasks/${task.id}`, "PUT", { completed: true }, token);
  assert.equal(update.status, 200);

  const filtered = await request("/tasks?completed=true", "GET", undefined, token);
  assert.equal(filtered.status, 200);
  assert.equal((await filtered.json()).pagination.total, 1);

  const deleted = await request(`/tasks/${task.id}`, "DELETE", undefined, token);
  assert.equal(deleted.status, 200);

  const final = await request("/tasks", "GET", undefined, token);
  assert.equal(final.status, 200);
  assert.equal((await final.json()).pagination.total, 0);
});

test("Prevents cross-user task access", async () => {
  const owner = await createUser();
  const outsider = await createUser();

  const created = await request("/tasks", "POST", { title: "Private task" }, owner);
  assert.equal(created.status, 200);
  const task = await created.json();

  const list = await request("/tasks", "GET", undefined, outsider);
  assert.equal(list.status, 200);
  assert.equal((await list.json()).pagination.total, 0);

  const update = await request(`/tasks/${task.id}`, "PUT", { completed: true }, outsider);
  assert.equal(update.status, 404);

  const deleted = await request(`/tasks/${task.id}`, "DELETE", undefined, outsider);
  assert.equal(deleted.status, 404);

  const original = await request("/tasks", "GET", undefined, owner);
  assert.equal(original.status, 200);
  assert.equal((await original.json()).data[0].completed, false);
});

test("Rejects invalid registration inputs", async () => {
  const cases = [
    { email: "invalid-email", password: "Password123" },
    { email: "test@example.com", password: "short" },
    { email: "test@example.com", password: "a".repeat(73) },
    { email: 123, password: "Password123" },
    { email: "test@example.com", password: 12345678 },
    {}
  ];

  for (const body of cases) {
    const res = await request("/auth/register", "POST", body);
    assert.equal(res.status, 400);
  }
});
