require("dotenv").config();

const requiredEnv = ["DATABASE_URL", "JWT_SECRET"];

for (const key of requiredEnv) {
  if (!process.env[key]?.trim()) {
    console.error(`Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

if (Buffer.byteLength(process.env.JWT_SECRET, "utf8") < 32) {
  console.error("JWT_SECRET must be at least 32 bytes");
  process.exit(1);
}

const express = require("express");
const app = express();

if (process.env.RENDER === "true") {
  app.set("trust proxy", 3);
}

const cors = require("cors");
app.use(cors({ origin: (process.env.ALLOWED_ORIGINS || "http://localhost:3000,http://localhost:5173").split(",").map(s => s.trim()) }));
app.use(express.json());

const authRoutes = require("./routes/auth");
const { rateLimit } = require("express-rate-limit");

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many requests. Try again later." }
});

app.use("/auth", authLimiter, authRoutes);

const taskRoutes = require("./routes/task");
app.use("/tasks", taskRoutes);

const authMiddleware = require("./middleware/authMiddleware");

app.get("/dashboard", authMiddleware, (req, res) => {
  res.json({
    message: "Welcome to dashboard",
    user: req.user
  });
});
app.get("/test", (req, res) => {
  res.json({ ok: true });
});




const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
