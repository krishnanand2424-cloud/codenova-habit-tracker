# Habit & Daily Goal Tracker

A full-stack habit tracking web app built for **Task 1** of the **CodeNova Full Stack Development Internship (Batch 02)**. The goal of this project is to track daily habits, monitor weekly completion targets, and view consistency over a 14-day window without page reloads.

---

## What It Does

- **Add, Edit & Delete Habits:** Create habits under categories like `Health`, `Coding`, `Study`, or `Productivity` and set a weekly target (`1` to `7` days/week).
- **Instant Check-Ins:** Tick off daily habits and watch the weekly streak progress bar update immediately without refreshing the page.
- **14-Day History Grid:** A compact two-week matrix where you can view past progress or toggle check-ins for earlier dates.
- **Error Alerts:** Shows a toast message if the backend server is unreachable or an API request fails.

---

## Tech Stack

- **Frontend:** React (Vite), JavaScript, CSS
- **Backend:** Python, FastAPI, Uvicorn
- **Database:** SQLite

---

## Project Structure

```text
codenova-habit-tracker/
├── client/                 # React frontend
│   ├── index.html
│   ├── package.json
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       └── App.css
├── server/                 # FastAPI backend
│   ├── main.py
│   ├── database.py
│   ├── schema.sql
│   └── requirements.txt
├── screenshots/
│   ├── dashboard.png
│   └── error-toast.png
|   ├── habit-type.png
|   ├── weeklyTarget.png
├── .gitignore
└── README.md
```

---

## Database Schema

The SQLite database uses two tables (`server/schema.sql`):

```sql
CREATE TABLE IF NOT EXISTS habits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT DEFAULT 'General',
    target_days_per_week INTEGER DEFAULT 7,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS habit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    habit_id INTEGER NOT NULL,
    log_date TEXT NOT NULL,
    completed INTEGER DEFAULT 1,
    UNIQUE(habit_id, log_date),
    FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
);
```

---

## API Routes

| Method | Route | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/habits` | Get all habits along with weekly counts and 14-day logs |
| `POST` | `/api/habits` | Add a new habit |
| `PUT` | `/api/habits/{habit_id}` | Update habit title, category, or weekly target |
| `DELETE` | `/api/habits/{habit_id}` | Remove a habit and its logs |
| `POST` | `/api/habits/{habit_id}/toggle` | Mark or unmark a habit for a specific date (`YYYY-MM-DD`) |

---

## How to Run Locally

### 1. Clone the repo
```bash
git clone https://github.com/krishnanand2424-cloud/codenova-habit-tracker.git
cd codenova-habit-tracker
```

### 2. Run the Backend
```bash
cd server
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```
Backend runs on `http://127.0.0.1:8000`.

### 3. Run the Frontend
Open a second terminal:
```bash
cd client
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

---

## Screenshots

### Dashboard & 14-Day History
![Dashboard](screenshots/dashboard.png)

### Backend Connection Error Alert
![Error Toast](screenshots/error-toast.png)