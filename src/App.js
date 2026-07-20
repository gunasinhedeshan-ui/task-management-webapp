import { useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";

const API_URL = "http://localhost:5000/api/tasks";

const initialForm = {
  title: "",
  description: "",
  priority: "Medium",
  dueDate: "",
  status: "Pending",
};

function App() {
  const [tasks, setTasks] = useState([]);
  const [formData, setFormData] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);

  const [priorityFilter, setPriorityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({
    type: "",
    text: "",
  });

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);

      const query = new URLSearchParams();

      if (priorityFilter !== "All") {
        query.append("priority", priorityFilter);
      }

      if (statusFilter !== "All") {
        query.append("status", statusFilter);
      }

      const url = query.toString()
        ? `${API_URL}?${query.toString()}`
        : API_URL;

      const response = await fetch(url);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to load tasks");
      }

      setTasks(result.data || []);
    } catch (error) {
      showMessage("error", error.message);
    } finally {
      setLoading(false);
    }
  }, [priorityFilter, statusFilter]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const showMessage = (type, text) => {
    setMessage({ type, text });

    setTimeout(() => {
      setMessage({ type: "", text: "" });
    }, 3000);
  };

  const handleInputChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const validateForm = () => {
    if (!formData.title.trim()) {
      showMessage("error", "Task title is required");
      return false;
    }

    if (!formData.description.trim()) {
      showMessage("error", "Task description is required");
      return false;
    }

    if (!formData.dueDate) {
      showMessage("error", "Due date is required");
      return false;
    }

    return true;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!validateForm()) return;

    try {
      setSaving(true);

      const response = await fetch(
        editingId ? `${API_URL}/${editingId}` : API_URL,
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formData),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to save task");
      }

      showMessage(
        "success",
        editingId
          ? "Task updated successfully"
          : "Task created successfully"
      );

      resetForm();
      await fetchTasks();
    } catch (error) {
      showMessage("error", error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (task) => {
    setEditingId(task._id);

    setFormData({
      title: task.title,
      description: task.description,
      priority: task.priority,
      dueDate: task.dueDate
        ? new Date(task.dueDate).toISOString().split("T")[0]
        : "",
      status: task.status,
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleDelete = async (taskId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this task?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`${API_URL}/${taskId}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to delete task");
      }

      showMessage("success", "Task deleted successfully");

      if (editingId === taskId) {
        resetForm();
      }

      await fetchTasks();
    } catch (error) {
      showMessage("error", error.message);
    }
  };

  const handleStatusChange = async (taskId, status) => {
    try {
      const response = await fetch(`${API_URL}/${taskId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to update status");
      }

      showMessage("success", "Task status updated");
      await fetchTasks();
    } catch (error) {
      showMessage("error", error.message);
    }
  };

  const resetForm = () => {
    setFormData(initialForm);
    setEditingId(null);
  };

  const visibleTasks = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    if (!keyword) return tasks;

    return tasks.filter(
      (task) =>
        task.title.toLowerCase().includes(keyword) ||
        task.description.toLowerCase().includes(keyword)
    );
  }, [tasks, search]);

  const statistics = useMemo(
    () => ({
      total: tasks.length,
      pending: tasks.filter((task) => task.status === "Pending").length,
      inProgress: tasks.filter((task) => task.status === "In Progress")
        .length,
      completed: tasks.filter((task) => task.status === "Completed").length,
    }),
    [tasks]
  );

  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="app">
      <header className="header">
        <div className="header-content">
          <div className="brand">
            <div className="brand-icon">✓</div>

            <div>
              <h1>TaskFlow</h1>
              <p>Daily Task Management</p>
            </div>
          </div>

          <div className="current-date">
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </div>
        </div>
      </header>

      <main className="container">
        {message.text && (
          <div className={`message ${message.type}`}>
            {message.text}
          </div>
        )}

        <section className="welcome">
          <div>
            <span className="eyebrow">MY WORKSPACE</span>
            <h2>Manage your daily tasks</h2>
            <p>
              Create, organize and complete your work from one place.
            </p>
          </div>
        </section>

        <section className="statistics">
          <StatCard
            label="Total Tasks"
            value={statistics.total}
            color="blue"
          />

          <StatCard
            label="Pending"
            value={statistics.pending}
            color="orange"
          />

          <StatCard
            label="In Progress"
            value={statistics.inProgress}
            color="purple"
          />

          <StatCard
            label="Completed"
            value={statistics.completed}
            color="green"
          />
        </section>

        <section className="content-grid">
          <div className="panel form-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">
                  {editingId ? "EDIT TASK" : "NEW TASK"}
                </span>

                <h3>{editingId ? "Update task" : "Create a task"}</h3>
              </div>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="title">Task title *</label>

                <input
                  id="title"
                  name="title"
                  type="text"
                  placeholder="Enter task title"
                  value={formData.title}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="description">Description *</label>

                <textarea
                  id="description"
                  name="description"
                  rows="4"
                  placeholder="Enter task description"
                  value={formData.description}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="priority">Priority *</label>

                  <select
                    id="priority"
                    name="priority"
                    value={formData.priority}
                    onChange={handleInputChange}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="status">Status *</label>

                  <select
                    id="status"
                    name="status"
                    value={formData.status}
                    onChange={handleInputChange}
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="dueDate">Due date *</label>

                <input
                  id="dueDate"
                  name="dueDate"
                  type="date"
                  min={editingId ? undefined : today}
                  value={formData.dueDate}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-actions">
                <button
                  className="primary-button"
                  type="submit"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Task"
                    : "Add Task"}
                </button>

                {editingId && (
                  <button
                    className="secondary-button"
                    type="button"
                    onClick={resetForm}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="tasks-section">
            <div className="panel filters-panel">
              <div className="filters">
                <div className="search-box">
                  <input
                    type="search"
                    placeholder="Search tasks..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </div>

                <select
                  value={priorityFilter}
                  onChange={(event) =>
                    setPriorityFilter(event.target.value)
                  }
                  aria-label="Filter by priority"
                >
                  <option value="All">All priorities</option>
                  <option value="Low">Low priority</option>
                  <option value="Medium">Medium priority</option>
                  <option value="High">High priority</option>
                </select>

                <select
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value)
                  }
                  aria-label="Filter by status"
                >
                  <option value="All">All statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>

            <div className="task-list-heading">
              <div>
                <span className="eyebrow">TASK LIST</span>
                <h3>Your tasks</h3>
              </div>

              <span className="task-count">
                {visibleTasks.length} task
                {visibleTasks.length === 1 ? "" : "s"}
              </span>
            </div>

            {loading ? (
              <div className="panel empty-state">
                <div className="loader"></div>
                <p>Loading tasks...</p>
              </div>
            ) : visibleTasks.length === 0 ? (
              <div className="panel empty-state">
                <div className="empty-icon">✓</div>
                <h3>No tasks found</h3>
                <p>Create a new task or change your filters.</p>
              </div>
            ) : (
              <div className="task-list">
                {visibleTasks.map((task) => (
                  <TaskCard
                    key={task._id}
                    task={task}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    onStatusChange={handleStatusChange}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      <footer>
        <p>TaskFlow © 2026 · Task Management Application</p>
      </footer>
    </div>
  );
}

function StatCard({ label, value, color }) {
  return (
    <article className={`stat-card ${color}`}>
      <div className="stat-indicator"></div>

      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </article>
  );
}

function TaskCard({ task, onEdit, onDelete, onStatusChange }) {
  const formattedDate = new Date(task.dueDate).toLocaleDateString(
    "en-US",
    {
      year: "numeric",
      month: "short",
      day: "numeric",
    }
  );

  return (
    <article
      className={`task-card ${
        task.status === "Completed" ? "task-completed" : ""
      }`}
    >
      <div className="task-card-top">
        <div className="task-title-area">
          <span
            className={`priority-badge ${task.priority.toLowerCase()}`}
          >
            {task.priority} priority
          </span>

          <h3>{task.title}</h3>
        </div>

        <div className="task-buttons">
          <button
            className="edit-button"
            type="button"
            onClick={() => onEdit(task)}
          >
            Edit
          </button>

          <button
            className="delete-button"
            type="button"
            onClick={() => onDelete(task._id)}
          >
            Delete
          </button>
        </div>
      </div>

      <p className="task-description">{task.description}</p>

      <div className="task-card-bottom">
        <div className="due-date">
          <span>Due date</span>
          <strong>{formattedDate}</strong>
        </div>

        <select
          className={`status-select ${task.status
            .toLowerCase()
            .replace(" ", "-")}`}
          value={task.status}
          onChange={(event) =>
            onStatusChange(task._id, event.target.value)
          }
          aria-label={`Change status for ${task.title}`}
        >
          <option value="Pending">Pending</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
        </select>
      </div>
    </article>
  );
}

export default App;