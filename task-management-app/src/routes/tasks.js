const express = require("express");
const pool = require("../db");
const authenticate = require("../middleware/auth");

const router = express.Router();
router.use(authenticate);

const allowedStatuses = ["todo", "in_progress", "done"];
const allowedPriorities = ["low", "medium", "high"];

router.get("/", async (req, res, next) => {
  try {
    const [tasks] = await pool.execute(
      `SELECT id, title, description, status, priority, due_date, created_at, updated_at
       FROM tasks WHERE user_id = ? ORDER BY
       CASE status WHEN 'todo' THEN 1 WHEN 'in_progress' THEN 2 ELSE 3 END,
       due_date IS NULL, due_date ASC, created_at DESC`,
      [req.user.id]
    );
    res.json(tasks);
  } catch (error) { next(error); }
});

router.post("/", async (req, res, next) => {
  try {
    const { title, description = "", status = "todo", priority = "medium", due_date = null } = req.body;
    if (!title || !title.trim()) return res.status(400).json({ message: "Task title is required." });
    if (!allowedStatuses.includes(status) || !allowedPriorities.includes(priority)) {
      return res.status(400).json({ message: "Invalid status or priority." });
    }
    const [result] = await pool.execute(
      "INSERT INTO tasks (user_id, title, description, status, priority, due_date) VALUES (?, ?, ?, ?, ?, ?)",
      [req.user.id, title.trim(), description, status, priority, due_date || null]
    );
    const [rows] = await pool.execute(
      "SELECT id, title, description, status, priority, due_date, created_at, updated_at FROM tasks WHERE id = ? AND user_id = ?",
      [result.insertId, req.user.id]
    );
    res.status(201).json(rows[0]);
  } catch (error) { next(error); }
});

router.put("/:id", async (req, res, next) => {
  try {
    const { title, description = "", status = "todo", priority = "medium", due_date = null } = req.body;
    if (!title || !title.trim()) return res.status(400).json({ message: "Task title is required." });
    if (!allowedStatuses.includes(status) || !allowedPriorities.includes(priority)) {
      return res.status(400).json({ message: "Invalid status or priority." });
    }
    const [result] = await pool.execute(
      `UPDATE tasks SET title = ?, description = ?, status = ?, priority = ?, due_date = ?
       WHERE id = ? AND user_id = ?`,
      [title.trim(), description, status, priority, due_date || null, req.params.id, req.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: "Task not found." });
    const [rows] = await pool.execute(
      "SELECT id, title, description, status, priority, due_date, created_at, updated_at FROM tasks WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    res.json(rows[0]);
  } catch (error) { next(error); }
});

router.patch("/:id/status", async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!allowedStatuses.includes(status)) return res.status(400).json({ message: "Invalid task status." });
    const [result] = await pool.execute(
      "UPDATE tasks SET status = ? WHERE id = ? AND user_id = ?",
      [status, req.params.id, req.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: "Task not found." });
    res.json({ message: "Task status updated." });
  } catch (error) { next(error); }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const [result] = await pool.execute("DELETE FROM tasks WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
    if (!result.affectedRows) return res.status(404).json({ message: "Task not found." });
    res.json({ message: "Task deleted." });
  } catch (error) { next(error); }
});

module.exports = router;
