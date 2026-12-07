from datetime import date, timedelta
from typing import Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from database import get_connection, init_db

app = FastAPI(title="CodeNova Habit & Daily Goal Tracker API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup():
    init_db()


class HabitCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=100)
    category: str = Field(default="General", max_length=50)
    target_days_per_week: int = Field(default=7, ge=1, le=7)


class HabitUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=100)
    category: Optional[str] = Field(None, max_length=50)
    target_days_per_week: Optional[int] = Field(None, ge=1, le=7)


class ToggleCheckin(BaseModel):
    log_date: str  # YYYY-MM-DD


def get_last_n_days(n: int = 14):
    today = date.today()
    return [(today - timedelta(days=i)).isoformat() for i in range(n - 1, -1, -1)]


@app.get("/api/habits")
def list_habits():
    days_14 = get_last_n_days(14)
    days_7 = set(days_14[-7:])
    today_str = date.today().isoformat()

    with get_connection() as conn:
        habits = conn.execute("SELECT * FROM habits ORDER BY id DESC").fetchall()
        logs = conn.execute(
            "SELECT habit_id, log_date FROM habit_logs WHERE log_date >= ?",
            (days_14[0],),
        ).fetchall()

    log_map = {}
    for row in logs:
        log_map.setdefault(row["habit_id"], set()).add(row["log_date"])

    result = []
    for h in habits:
        completed_dates = log_map.get(h["id"], set())
        weekly_count = len(completed_dates.intersection(days_7))
        result.append({
            "id": h["id"],
            "title": h["title"],
            "category": h["category"],
            "target_days_per_week": h["target_days_per_week"],
            "created_at": h["created_at"],
            "completed_today": today_str in completed_dates,
            "weekly_count": weekly_count,
            "history": {d: (d in completed_dates) for d in days_14},
        })

    return {"dates": days_14, "habits": result}


@app.post("/api/habits", status_code=201)
def create_habit(payload: HabitCreate):
    today_str = date.today().isoformat()
    with get_connection() as conn:
        cursor = conn.execute(
            "INSERT INTO habits (title, category, target_days_per_week, created_at) VALUES (?, ?, ?, ?)",
            (payload.title.strip(), payload.category.strip(), payload.target_days_per_week, today_str),
        )
        conn.commit()
        return {"id": cursor.lastrowid, "message": "Habit created"}


@app.put("/api/habits/{habit_id}")
def update_habit(habit_id: int, payload: HabitUpdate):
    with get_connection() as conn:
        existing = conn.execute("SELECT * FROM habits WHERE id = ?", (habit_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Habit not found")

        title = payload.title.strip() if payload.title is not None else existing["title"]
        category = payload.category.strip() if payload.category is not None else existing["category"]
        target = payload.target_days_per_week if payload.target_days_per_week is not None else existing["target_days_per_week"]

        conn.execute(
            "UPDATE habits SET title = ?, category = ?, target_days_per_week = ? WHERE id = ?",
            (title, category, target, habit_id),
        )
        conn.commit()
        return {"message": "Habit updated"}


@app.delete("/api/habits/{habit_id}")
def delete_habit(habit_id: int):
    with get_connection() as conn:
        cursor = conn.execute("DELETE FROM habits WHERE id = ?", (habit_id,))
        conn.commit()
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Habit not found")
        return {"message": "Habit deleted"}


@app.post("/api/habits/{habit_id}/toggle")
def toggle_checkin(habit_id: int, payload: ToggleCheckin):
    with get_connection() as conn:
        habit = conn.execute("SELECT id FROM habits WHERE id = ?", (habit_id,)).fetchone()
        if not habit:
            raise HTTPException(status_code=404, detail="Habit not found")

        existing = conn.execute(
            "SELECT id FROM habit_logs WHERE habit_id = ? AND log_date = ?",
            (habit_id, payload.log_date),
        ).fetchone()

        if existing:
            conn.execute("DELETE FROM habit_logs WHERE id = ?", (existing["id"],))
            status = False
        else:
            conn.execute(
                "INSERT INTO habit_logs (habit_id, log_date, completed) VALUES (?, ?, 1)",
                (habit_id, payload.log_date),
            )
            status = True

        conn.commit()
        return {"habit_id": habit_id, "log_date": payload.log_date, "completed": status}