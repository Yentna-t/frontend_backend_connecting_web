const express = require("express");
const path = require("path");
const sqlite3 = require("sqlite3").verbose();

const app = express();
const PORT = process.env.PORT || 3000;
const dbPath = path.join(__dirname, "database.sqlite");

const db = new sqlite3.Database(dbPath, (error) => {
  if (error) {
    console.error("Could not connect to SQLite:", error.message);
    process.exit(1);
  }
});

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS lessons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
});

app.use(express.json());
app.use((req, res, next) => {
  const start = Date.now();

  if (["POST", "PUT", "PATCH"].includes(req.method)) {
    console.log("Request body:", req.body);
  }

  res.on("finish", () => {
    const duration = Date.now() - start;
    console.log(
      "[" +
        new Date().toISOString() +
        "] " +
        req.method +
        " " +
        req.originalUrl +
        " -> " +
        res.statusCode +
        " " +
        duration +
        "ms",
    );
  });

  next();
});
app.use(express.static(path.join(__dirname, "public")));

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function onRun(error) {
      if (error) {
        reject(error);
        return;
      }

      resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (error, rows) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(rows);
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (error, row) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(row);
    });
  });
}

function validateLesson(body) {
  const title = String(body.title || "").trim();
  const category = String(body.category || "").trim();
  const description = String(body.description || "").trim();
  const status = String(body.status || "draft").trim();
  const allowedStatuses = ["draft", "published", "archived"];

  if (!title || !category || !description) {
    return {
      error: "กรุณากรอกชื่อบทเรียน หมวดหมู่ และรายละเอียดให้ครบ",
    };
  }

  if (!allowedStatuses.includes(status)) {
    return {
      error: "สถานะต้องเป็น draft, published หรือ archived เท่านั้น",
    };
  }

  return {
    value: {
      title,
      category,
      description,
      status,
    },
  };
}

app.get("/api/health", (req, res) => {
  res.json({ ok: true, database: "sqlite" });
});

app.get("/api/lessons", async (req, res) => {
  try {
    const search = String(req.query.search || "").trim();
    const category = String(req.query.category || "").trim();
    const params = [];
    const where = [];

    if (search) {
      where.push("(title LIKE ? OR description LIKE ?)");
      params.push(`%${search}%`, `%${search}%`);
    }

    if (category) {
      where.push("category = ?");
      params.push(category);
    }

    const sql = `
      SELECT *
      FROM lessons
      ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
      ORDER BY updated_at DESC, id DESC
    `;

    const lessons = await all(sql, params);
    res.json(lessons);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/lessons/:id", async (req, res) => {
  try {
    const lesson = await get("SELECT * FROM lessons WHERE id = ?", [req.params.id]);

    if (!lesson) {
      res.status(404).json({ error: "ไม่พบบทเรียนนี้" });
      return;
    }

    res.json(lesson);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/lessons", async (req, res) => {
  try {
    const validation = validateLesson(req.body);

    if (validation.error) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const { title, category, description, status } = validation.value;
    const result = await run(
      `
        INSERT INTO lessons (title, category, description, status)
        VALUES (?, ?, ?, ?)
      `,
      [title, category, description, status],
    );

    const lesson = await get("SELECT * FROM lessons WHERE id = ?", [result.id]);
    res.status(201).json(lesson);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put("/api/lessons/:id", async (req, res) => {
  try {
    const validation = validateLesson(req.body);

    if (validation.error) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const { title, category, description, status } = validation.value;
    const result = await run(
      `
        UPDATE lessons
        SET title = ?, category = ?, description = ?, status = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `,
      [title, category, description, status, req.params.id],
    );

    if (!result.changes) {
      res.status(404).json({ error: "ไม่พบบทเรียนนี้" });
      return;
    }

    const lesson = await get("SELECT * FROM lessons WHERE id = ?", [req.params.id]);
    res.json(lesson);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/lessons/:id", async (req, res) => {
  try {
    const result = await run("DELETE FROM lessons WHERE id = ?", [req.params.id]);

    if (!result.changes) {
      res.status(404).json({ error: "ไม่พบบทเรียนนี้" });
      return;
    }

    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

process.on("SIGINT", () => {
  db.close();
  process.exit(0);
});
