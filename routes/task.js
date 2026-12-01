const express = require("express");
const router = express.Router();
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const authMiddleware = require("../middleware/authMiddleware");

/**
 * CREATE TASK
 */
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { title } = req.body || {};

    if (typeof title !== "string" || !title.trim() || title.trim().length > 255) {
      return res.status(400).json({ error: "Title must contain 1 to 255 characters" });
    }

    const task = await prisma.task.create({
      data: {
        title: title.trim(),
        userId: req.user.userId
      }
    });

    res.json(task);
  } catch (err) {
    console.log("CREATE TASK ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/**
 * GET TASKS
 */
router.get("/", authMiddleware, async (req, res) => {
  try {
    const { page: rawPage = "1", limit: rawLimit = "5", sort = "desc", completed } = req.query;

    const page = Number(rawPage);
    const limit = Number(rawLimit);

    if (typeof rawPage !== "string" || !/^[1-9]\d*$/.test(rawPage) || !Number.isSafeInteger(page) || page > 100000) {
      return res.status(400).json({ error: "Invalid page" });
    }

    if (typeof rawLimit !== "string" || !/^[1-9]\d*$/.test(rawLimit) || !Number.isSafeInteger(limit) || limit > 100) {
      return res.status(400).json({ error: "Invalid limit" });
    }

    if (!["asc", "desc"].includes(sort)) {
      return res.status(400).json({ error: "Invalid sort" });
    }

    if (completed !== undefined && !["true", "false"].includes(completed)) {
      return res.status(400).json({ error: "Invalid completed filter" });
    }

    const skip = (page - 1) * limit;

    const whereClause = {
      userId: req.user.userId
    };

    if (completed !== undefined) {
      whereClause.completed = completed === "true";
    }



    const tasks = await prisma.task.findMany({
      where: whereClause,
      skip,
      take: limit,
      orderBy: {
          id: sort === "asc" ? "asc" : "desc"
        }
    });

    const total = await prisma.task.count({ where: whereClause });

    res.json({
      data: tasks,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });

  } catch (err) {
    console.log("GET TASKS ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/**
 * UPDATE TASK
 */
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    const taskId = Number(req.params.id);

    if (!/^[1-9]\d*$/.test(req.params.id) || !Number.isSafeInteger(taskId) || taskId > 2147483647) {
      return res.status(400).json({ error: "Invalid task ID" });
    }
    const { title, completed } = req.body || {};

    if (title === undefined && completed === undefined) {
      return res.status(400).json({ error: "No update fields provided" });
    }

    if (title !== undefined && (typeof title !== "string" || !title.trim() || title.trim().length > 255)) {
      return res.status(400).json({ error: "Invalid title" });
    }

    if (completed !== undefined && typeof completed !== "boolean") {
      return res.status(400).json({ error: "Completed must be a boolean" });
    }

    const updated = await prisma.task.updateMany({
      where: {
        id: taskId,
        userId: req.user.userId
      },
      data: {
        ...(title !== undefined && { title: title.trim() }),
        ...(completed !== undefined && { completed })
      }
    });

    if (updated.count === 0) {
      return res.status(404).json({ error: "Task not found" });
    }

    res.json({ message: "Task updated successfully" });

  } catch (err) {
    console.log("UPDATE ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/**
 * DELETE TASK
 */
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const taskId = Number(req.params.id);

    if (!/^[1-9]\d*$/.test(req.params.id) || !Number.isSafeInteger(taskId) || taskId > 2147483647) {
      return res.status(400).json({ error: "Invalid task ID" });
    }

    const deleted = await prisma.task.deleteMany({
      where: {
        id: taskId,
        userId: req.user.userId
      }
    });

    if (deleted.count === 0) {
      return res.status(404).json({ error: "Task not found" });
    }

    res.json({ message: "Task deleted successfully" });

  } catch (err) {
    console.log("DELETE ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
