import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'
import './App.css'

type HealthResponse = {
  status: string
  timestamp: string
  taskCount: number
}

type Task = {
  id: number
  title: string
  description: string | null
  completed: boolean
  createdAt: string
}

function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchDashboard = async () => {
    setError(null)

    try {
      const [healthResponse, tasksResponse] = await Promise.all([
        fetch('/api/health'),
        fetch('/api/tasks'),
      ])

      if (!healthResponse.ok || !tasksResponse.ok) {
        throw new Error('Backend is not reachable.')
      }

      const [healthData, tasksData] = (await Promise.all([
        healthResponse.json(),
        tasksResponse.json(),
      ])) as [HealthResponse, Task[]]

      setHealth(healthData)
      setTasks(tasksData)
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unexpected network error.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void fetchDashboard()
  }, [])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!title.trim()) {
      setError('Please enter a task title.')
      return
    }

    setIsSaving(true)
    setError(null)

    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title,
          description,
        }),
      })

      if (!response.ok) {
        const payload = (await response.json()) as { message?: string }
        throw new Error(payload.message ?? 'Unable to create task.')
      }

      setTitle('')
      setDescription('')
      await fetchDashboard()
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unexpected network error.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  const toggleTask = async (taskId: number) => {
    setError(null)

    try {
      const response = await fetch(`/api/tasks/${taskId}/toggle`, {
        method: 'PATCH',
      })

      if (!response.ok) {
        throw new Error('Unable to update task.')
      }

      await fetchDashboard()
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unexpected network error.',
      )
    }
  }

  return (
    <main className="app-shell">
      <section className="hero-panel">
        <div className="hero-copy">
          <span className="eyebrow">React + Prisma + Docker</span>
          <h1>Task board wired to a real PostgreSQL database.</h1>
          <p className="lede">
            The frontend talks to an Express API, Prisma manages the data layer,
            and Docker Compose ships the full stack together.
          </p>
        </div>

        <div className="stats-grid">
          <article className="stat-card">
            <span className="stat-label">API status</span>
            <strong>{health?.status ?? 'checking'}</strong>
          </article>
          <article className="stat-card">
            <span className="stat-label">Stored tasks</span>
            <strong>{health?.taskCount ?? 0}</strong>
          </article>
          <article className="stat-card">
            <span className="stat-label">Last sync</span>
            <strong>
              {health ? new Date(health.timestamp).toLocaleTimeString() : '--:--'}
            </strong>
          </article>
        </div>
      </section>

      <section className="content-grid">
        <article className="panel">
          <div className="panel-header">
            <div>
              <span className="panel-kicker">Create</span>
              <h2>Add a task</h2>
            </div>
          </div>

          <form className="task-form" onSubmit={handleSubmit}>
            <label>
              <span>Title</span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Ship Dockerized Prisma demo"
              />
            </label>

            <label>
              <span>Description</span>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={4}
                placeholder="Optional details for the team"
              />
            </label>

            <button type="submit" disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Create task'}
            </button>
          </form>

          {error ? <p className="feedback error">{error}</p> : null}
        </article>

        <article className="panel">
          <div className="panel-header">
            <div>
              <span className="panel-kicker">Database</span>
              <h2>Current tasks</h2>
            </div>
            <button type="button" className="ghost-button" onClick={() => void fetchDashboard()}>
              Refresh
            </button>
          </div>

          {isLoading ? (
            <p className="feedback">Loading tasks from PostgreSQL...</p>
          ) : tasks.length === 0 ? (
            <p className="feedback">No tasks yet. Add one from the form.</p>
          ) : (
            <ul className="task-list">
              {tasks.map((task) => (
                <li key={task.id} className={task.completed ? 'task-item done' : 'task-item'}>
                  <div>
                    <h3>{task.title}</h3>
                    <p>{task.description || 'No description provided.'}</p>
                  </div>
                  <button type="button" onClick={() => void toggleTask(task.id)}>
                    {task.completed ? 'Mark active' : 'Mark done'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>
    </main>
  )
}

export default App
