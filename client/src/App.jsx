import { useEffect, useState, useCallback } from "react";
import "./App.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function App() {
  const [habits, setHabits] = useState([]);
  const [dates, setDates] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form & Edit states
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Health");
  const [targetDays, setTargetDays] = useState(7);
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");

  // Toast Notification state (Acceptance Criterion: graceful error alerts)
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = "error") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const fetchHabits = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/habits`);
      if (!res.ok) throw new Error(`Server error (${res.status})`);
      const data = await res.json();
      setHabits(data.habits);
      setDates(data.dates);
    } catch (err) {
      showToast(`Connection failed: ${err.message}. Ensure backend is running.`, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchHabits();
  }, [fetchHabits]);

  const handleAddHabit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      const res = await fetch(`${API_BASE}/habits`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          target_days_per_week: Number(targetDays),
        }),
      });
      if (!res.ok) throw new Error("Failed to create habit");
      setTitle("");
      await fetchHabits();
      showToast("Habit added!", "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleToggleDate = async (habitId, logDate) => {
    try {
      const res = await fetch(`${API_BASE}/habits/${habitId}/toggle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ log_date: logDate }),
      });
      if (!res.ok) throw new Error("Failed to sync check-in");
      await fetchHabits();
    } catch (err) {
      showToast(`Sync error: ${err.message}`, "error");
    }
  };

  const handleSaveEdit = async (habitId) => {
    if (!editTitle.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/habits/${habitId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: editTitle }),
      });
      if (!res.ok) throw new Error("Failed to update habit");
      setEditingId(null);
      await fetchHabits();
      showToast("Habit updated!", "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleDelete = async (habitId) => {
    try {
      const res = await fetch(`${API_BASE}/habits/${habitId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete habit");
      await fetchHabits();
      showToast("Habit removed", "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const todayStr = dates[dates.length - 1] || new Date().toISOString().slice(0, 10);

  return (
    <div className="container">
      {toast && (
        <div className={`toast ${toast.type}`} role="alert">
          {toast.message}
        </div>
      )}

      <header className="header">
        <h1>Habit & Daily Goal Tracker</h1>
        <p>Track daily consistency, weekly streaks, and 14-day completion trends.</p>
      </header>

      {/* Add Habit Form */}
      <form className="add-form" onSubmit={handleAddHabit}>
        <input
          type="text"
          placeholder="New habit (e.g., Solve 2 DSA problems)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="Health">Health</option>
          <option value="Coding">Coding</option>
          <option value="Study">Study</option>
          <option value="Productivity">Productivity</option>
        </select>
        <select value={targetDays} onChange={(e) => setTargetDays(e.target.value)}>
          {[1, 2, 3, 4, 5, 6, 7].map((d) => (
            <option key={d} value={d}>
              Target: {d}d/wk
            </option>
          ))}
        </select>
        <button type="submit">+ Add Habit</button>
      </form>

      {/* Habit Cards Grid */}
      {loading ? (
        <p className="status-msg">Loading your habits...</p>
      ) : habits.length === 0 ? (
        <p className="status-msg">No habits yet. Add your first daily goal above!</p>
      ) : (
        <div className="habit-grid">
          {habits.map((habit) => {
            const pct = Math.min(
              100,
              Math.round((habit.weekly_count / habit.target_days_per_week) * 100)
            );
            return (
              <div key={habit.id} className="habit-card">
                <div className="card-top">
                  <label className="checkbox-wrap">
                    <input
                      type="checkbox"
                      checked={habit.completed_today}
                      onChange={() => handleToggleDate(habit.id, todayStr)}
                    />
                    {editingId === habit.id ? (
                      <input
                        className="edit-input"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSaveEdit(habit.id)}
                        autoFocus
                      />
                    ) : (
                      <span className={habit.completed_today ? "done-text" : ""}>
                        {habit.title}
                      </span>
                    )}
                  </label>
                  <span className="badge">{habit.category}</span>
                </div>

                {/* Weekly Streak Bar */}
                <div className="streak-section">
                  <div className="streak-label">
                    <span>Weekly Streak: {habit.weekly_count}/{habit.target_days_per_week} days</span>
                    <span>{pct}%</span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                {/* Card Actions */}
                <div className="card-actions">
                  {editingId === habit.id ? (
                    <button onClick={() => handleSaveEdit(habit.id)}>Save</button>
                  ) : (
                    <button
                      onClick={() => {
                        setEditingId(habit.id);
                        setEditTitle(habit.title);
                      }}
                    >
                      Edit
                    </button>
                  )}
                  <button className="danger" onClick={() => handleDelete(habit.id)}>
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Historical 14-Day Trend Matrix */}
      {habits.length > 0 && (
        <section className="history-section">
          <h2>14-Day Completion History</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Habit</th>
                  {dates.map((d) => (
                    <th key={d}>{d.slice(5)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {habits.map((h) => (
                  <tr key={h.id}>
                    <td className="habit-col">{h.title}</td>
                    {dates.map((d) => {
                      const checked = h.history[d];
                      return (
                        <td key={d}>
                          <button
                            className={`day-cell ${checked ? "checked" : ""}`}
                            title={`${h.title} on ${d}`}
                            onClick={() => handleToggleDate(h.id, d)}
                          >
                            {checked ? "✓" : ""}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}