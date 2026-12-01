const { test } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const authMiddleware = require("../middleware/authMiddleware");

process.env.JWT_SECRET = "unit-test-secret-not-for-production";

function runAuth(authorization) {
  const req = { headers: { authorization } };
  const result = { status: 200, nextCalled: false };

  const res = {
    status(code) {
      result.status = code;
      return this;
    },
    json(body) {
      result.body = body;
      return this;
    }
  };

  authMiddleware(req, res, () => {
    result.nextCalled = true;
  });

  return result;
}

test("Accepts valid JWT", () => {
  const token = jwt.sign(
    { userId: 1 },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );

  assert.equal(runAuth(`Bearer ${token}`).nextCalled, true);
});

test("Rejects missing token", () => {
  assert.equal(runAuth(undefined).status, 401);
});

test("Rejects malformed token", () => {
  assert.equal(runAuth("Bearer invalid").status, 401);
});

test("Rejects incorrect authorization scheme", () => {
  assert.equal(runAuth("Basic invalid").status, 401);
});

test("Rejects expired JWT", () => {
  const token = jwt.sign(
    { userId: 1 },
    process.env.JWT_SECRET,
    { expiresIn: -1 }
  );

  assert.equal(runAuth(`Bearer ${token}`).status, 401);
});

test("Rejects missing user ID", () => {
  const token = jwt.sign(
    {},
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );

  assert.equal(runAuth(`Bearer ${token}`).status, 401);
});

test("Rejects unsupported JWT algorithm", () => {
  const token = jwt.sign(
    { userId: 1 },
    process.env.JWT_SECRET,
    { algorithm: "HS384", expiresIn: "1h" }
  );

  assert.equal(runAuth(`Bearer ${token}`).status, 401);
});

test("Rejects JWT without expiration", () => {
  const token = jwt.sign(
    { userId: 1 },
    process.env.JWT_SECRET
  );

  assert.equal(runAuth(`Bearer ${token}`).status, 401);
});
