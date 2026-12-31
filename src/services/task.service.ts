import type { DatabaseSync } from "node:sqlite";
import type {
  CreateTaskInput,
  UpdateTaskInput,
} from "../schemas/task.schema.js";

export interface Task {
  id: number;
  title: string;
  description: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

interface TaskRow {
  id: number;
  title: string;
  description: string;
  completed: number;
  created_at: string;
  updated_at: string;
}

function mapRow(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    completed: row.completed === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Data access service for `tasks` backed by `node:sqlite`.
 */
export class TaskService {
  constructor(private readonly db: DatabaseSync) {}

  list(): Task[] {
    const stmt = this.db.prepare(
      "SELECT id, title, description, completed, created_at, updated_at FROM tasks ORDER BY id DESC",
    );
    const rows = stmt.all() as unknown as TaskRow[];
    return rows.map(mapRow);
  }

  getById(id: number): Task | null {
    const stmt = this.db.prepare(
      "SELECT id, title, description, completed, created_at, updated_at FROM tasks WHERE id = ?",
    );
    const row = stmt.get(id) as unknown as TaskRow | undefined;
    return row ? mapRow(row) : null;
  }

  create(input: CreateTaskInput): Task {
    const stmt = this.db.prepare(
      "INSERT INTO tasks (title, description, completed) VALUES (?, ?, ?)",
    );
    const result = stmt.run(
      input.title,
      input.description,
      input.completed ? 1 : 0,
    );
    const created = this.getById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error("Failed to retrieve newly created task");
    }
    return created;
  }

  update(id: number, input: UpdateTaskInput): Task | null {
    const existing = this.getById(id);
    if (!existing) {
      return null;
    }

    const title = input.title ?? existing.title;
    const description = input.description ?? existing.description;
    const completed =
      input.completed !== undefined ? input.completed : existing.completed;

    const stmt = this.db.prepare(
      "UPDATE tasks SET title = ?, description = ?, completed = ?, updated_at = datetime('now') WHERE id = ?",
    );
    stmt.run(title, description, completed ? 1 : 0, id);

    return this.getById(id);
  }

  delete(id: number): boolean {
    const stmt = this.db.prepare("DELETE FROM tasks WHERE id = ?");
    const result = stmt.run(id);
    return Number(result.changes) > 0;
  }
}
