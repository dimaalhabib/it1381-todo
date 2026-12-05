import { useEffect, useState } from 'react'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
} from 'firebase/firestore'
import './App.css'
import {
  loginUser,
  logoutUser,
  signUpUser,
  subscribeToAuth,
} from './auth'
import { db } from './firebase'

const PRESET_CATEGORIES = ['Meetings', 'Projects', 'Freelance']

function getDateValue(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function AuthView({ onAuthSuccess }) {
  const [mode, setMode] = useState('login') // 'login' | 'signup'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function switchMode(nextMode) {
    setMode(nextMode)
    setError('')
    setPassword('')
    setConfirmPassword('')
  }

  async function handleAuthSubmit(e) {
    e.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Please enter both email and password.')
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    if (mode === 'signup' && password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    try {
      setSubmitting(true)
      const session =
        mode === 'signup'
          ? await signUpUser({ name, email, password })
          : await loginUser({ email, password })
      onAuthSuccess(session)
    } catch (err) {
      setError(err.message || 'Authentication failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="app">
      <header className="topbar">
        <h1>TaskFlow</h1>
        <span>My Workspace</span>
      </header>

      <section className="auth-wrapper">
        <div className="auth-card task-form">
          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => switchMode('login')}
            >
              Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              className={`auth-tab ${mode === 'signup' ? 'active' : ''}`}
              onClick={() => switchMode('signup')}
            >
              Sign Up
            </button>
          </div>

          <h2>
            {mode === 'login' ? 'Welcome Back' : 'Create Your Account'}
          </h2>
          <p className="auth-subtitle">
            {mode === 'login'
              ? 'Sign in to access your tasks across sessions.'
              : 'Register a new account.'}
          </p>

          {error && <div className="auth-error">{error}</div>}

          <form onSubmit={handleAuthSubmit}>
            {mode === 'signup' && (
              <>
                <label>Full Name</label>
                <input
                  type="text"
                  placeholder="Enter your name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                />
              </>
            )}

            <label>Email Address</label>
            <input
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />

            <label>Password</label>
            <input
              type="password"
              placeholder="Password (min. 6 chars)"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />

            {mode === 'signup' && (
              <>
                <label>Confirm Password</label>
                <input
                  type="password"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  required
                />
              </>
            )}

            <button type="submit" disabled={submitting}>
              {submitting
                ? 'PLEASE WAIT...'
                : mode === 'login'
                  ? 'LOGIN'
                  : 'CREATE ACCOUNT'}
            </button>
          </form>
        </div>
      </section>
    </main>
  )
}

function TodoDashboard({ user, onLogout }) {
  const today = new Date()

  const [tasks, setTasks] = useState([])
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Projects')
  const [priority, setPriority] = useState('Medium')
  const [searchQuery, setSearchQuery] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  const [priorityFilter, setPriorityFilter] = useState('All')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [dateFilter, setDateFilter] = useState('')

  const [appliedFilters, setAppliedFilters] = useState({
    priority: 'All',
    category: 'All',
    date: ''
  })
  const [customCategory, setCustomCategory] = useState('')
  const [taskDate, setTaskDate] = useState(getDateValue(today))
  const [taskTime, setTaskTime] = useState('10:00')
  const [selectedDay, setSelectedDay] = useState(getDateValue(today))
  const [editingId, setEditingId] = useState(null)
  const [conflictWarning, setConflictWarning] = useState(null)
  const [deleteWarning, setDeleteWarning] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    if (!user?.userId) return

    const q = query(
      collection(db, 'tasks'),
      where('userId', '==', user.userId)
    )

    const unsubscribe = onSnapshot(q, snapshot => {
      const loadedTasks = snapshot.docs.map(item => ({
        id: item.id,
        ...item.data(),
      }))
      setTasks(loadedTasks)
    })

    return () => unsubscribe()
  }, [user?.userId])

  const calendarDate = new Date(selectedDay + 'T00:00:00')

  const weekStart = new Date(calendarDate)

  weekStart.setDate(
    calendarDate.getDate() - ((calendarDate.getDay() + 6) % 7)
  )

  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart)
    date.setDate(weekStart.getDate() + index)

    return {
      name: date.toLocaleDateString('en-US', { weekday: 'short' }),
      number: date.getDate(),
      fullDate: getDateValue(date),
    }
  })
  function changeWeek(direction) {
    const newDate = new Date(selectedDay + 'T00:00:00')

    newDate.setDate(newDate.getDate() + direction * 7)

    setSelectedDay(getDateValue(newDate))
    setDateFilter('')

    setAppliedFilters(prev => ({
      ...prev,
      date: ''
    }))
  }

  function goToToday() {
    setSelectedDay(getDateValue(new Date()))
    setDateFilter('')

    setAppliedFilters(prev => ({
      ...prev,
      date: ''
    }))
  }
  function resetForm() {
    setTitle('')
    setDescription('')
    setCategory('Projects')
    setPriority('Medium')
    setCustomCategory('')
    setTaskDate(getDateValue(today))
    setTaskTime('10:00')
    setEditingId(null)
  }

  async function handleSubmit(e) {
    e.preventDefault()

    if (!title.trim() || !user?.userId) return

    const finalCategory =
      category === 'Custom'
        ? customCategory.trim() || 'Custom'
        : category

    const taskPayload = {
      userId: user.userId,
      title,
      description,
      category: finalCategory,
      priority,
      date: taskDate,
      time: taskTime,
    }

    const conflictingTasks = tasks.filter(task =>
      task.id !== editingId &&
      task.date === taskDate &&
      task.time === taskTime &&
      !task.completed
    )

    if (conflictingTasks.length > 0) {
      setConflictWarning({
        taskPayload,
        conflictingTasks,
        editingId
      })
      return
    }

    await saveTask(taskPayload, editingId)
  }

  async function saveTask(taskPayload, taskId) {
    if (taskId !== null) {
      await updateDoc(doc(db, 'tasks', taskId), taskPayload)
      setSelectedDay(taskPayload.date)
      setDateFilter('')
      setAppliedFilters(prev => ({
        ...prev,
        date: ''
      }))
    } else {
      await addDoc(collection(db, 'tasks'), {
        ...taskPayload,
        completed: false,
      })
    }

    setConflictWarning(null)
    resetForm()
  }

  function startEdit(task) {
    setEditingId(task.id)
    setTitle(task.title)
    setDescription(task.description)
    setPriority(task.priority || 'Medium')
    setTaskDate(task.date)
    setTaskTime(task.time)

    if (PRESET_CATEGORIES.includes(task.category)) {
      setCategory(task.category)
      setCustomCategory('')
    } else {
      setCategory('Custom')
      setCustomCategory(task.category)
    }

    document
      .querySelector('.task-form')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function deleteTask(id) {
    const targetTask = tasks.find(task => task.id === id)

    if (!targetTask) return

    setDeleteWarning(targetTask)
  }

  async function confirmDelete() {
    if (!deleteWarning || isDeleting) return

    setIsDeleting(true)

    try {
      await deleteDoc(doc(db, 'tasks', deleteWarning.id))

      if (editingId === deleteWarning.id) {
        resetForm()
      }

      setDeleteWarning(null)
    } catch (error) {
      console.error('Error deleting task:', error)
      alert('Unable to delete task. Please try again.')
    } finally {
      setIsDeleting(false)
    }
  }

  async function toggleTask(id) {
    const targetTask = tasks.find(task => task.id === id)
    if (!targetTask) return

    await updateDoc(doc(db, 'tasks', id), {
      completed: !targetTask.completed,
    })
  }

  const selectedTasks = tasks
    .filter(task => task.date === selectedDay)
    .sort((a, b) => a.time.localeCompare(b.time))
  const filteredTasks = tasks.filter(task => {
    const query = searchQuery.trim().toLowerCase()

    const matchesSearch =
      (task.title || '').toLowerCase().includes(query) ||
      (task.description || '').toLowerCase().includes(query)

    const matchesPriority =
      appliedFilters.priority === 'All' ||
      (task.priority || 'Medium') === appliedFilters.priority

    const matchesCategory =
      appliedFilters.category === 'All' ||
      task.category === appliedFilters.category

    const matchesDate =
      task.date === (appliedFilters.date || selectedDay)

    return (
      matchesSearch &&
      matchesPriority &&
      matchesCategory &&
      matchesDate
    )
  }).sort((a, b) => a.time.localeCompare(b.time))
  const completedTasks = selectedTasks.filter(task => task.completed).length
  const remainingTasks = selectedTasks.length - completedTasks

  function getCategoryClass(name) {
    const lower = name.toLowerCase()
    return PRESET_CATEGORIES.map(c => c.toLowerCase()).includes(lower)
      ? lower
      : 'custom'
  }

  return (
    <main className="app">
      <header className="topbar">
        <h1>TaskFlow</h1>
        <div className="topbar-user">
          <span>{user.name}</span>
          <button type="button" className="logout-btn" onClick={onLogout}>
            Logout
          </button>
        </div>
      </header>

      <section className="welcome">
        <p>Welcome back, {user.name}!</p>
        <h2>Manage your tasks</h2>
        <span>Stay organized and get things done.</span>
      </section>

      <section className="summary">
        <div>
          <span>Selected Day Tasks</span>
          <h2>{selectedTasks.length}</h2>
        </div>

        <div>
          <span>Completed</span>
          <h2>{completedTasks}</h2>
        </div>

        <div>
          <span>Remaining</span>
          <h2>{remainingTasks}</h2>
        </div>
      </section>

      <section className="calendar">
        <div className="calendar-heading">
          <div>
            <p>YOUR SCHEDULE</p>
            <h2>Weekly Calendar</h2>
          </div>

          <div className="calendar-navigation">

            <button
              type="button"
              className="calendar-arrow"
              onClick={() => changeWeek(-1)}
              aria-label="Previous week"
              title="Previous week"
            >
              ❮
            </button>

            <span className="calendar-month">
              {calendarDate.toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric',
              })}
            </span>

            <button
              type="button"
              className="calendar-arrow"
              onClick={() => changeWeek(1)}
              aria-label="Next week"
              title="Next week"
            >
              ❯
            </button>

            <button
              type="button"
              className="calendar-today"
              onClick={goToToday}
            >
              Today
            </button>

          </div>
        </div>

        <div className="days">
          {days.map(day => (
            <button
              key={day.fullDate}
              className={`day ${selectedDay === day.fullDate ? 'active' : ''}`}
              onClick={() => {
                setSelectedDay(day.fullDate)
                setDateFilter('')
                setAppliedFilters(prev => ({
                  ...prev,
                  date: ''
                }))
              }}
            >
              <span>{day.name}</span>
              <strong>{day.number}</strong>
            </button>
          ))}
        </div>
      </section>

      <section className="dashboard">
        <div className={`task-form ${editingId !== null ? 'editing' : ''}`}>
          <h2>{editingId !== null ? 'Edit Task' : 'Create New Task'}</h2>
          {deleteWarning && (
            <div className="conflict-overlay">

              <div className="conflict-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="delete-title">

                <div className="delete-warning-icon">🗑️</div>

                <h3 id="delete-title">Delete Task?</h3>

                <p>Are you sure you want to delete this task?</p>

                <div className="delete-task-preview">
                  <strong>{deleteWarning.title}</strong>

                  <span>
                    📅 {deleteWarning.date} | 🕒 {deleteWarning.time}
                  </span>
                </div>

                <p>This action cannot be undone.</p>

                <div className="conflict-actions">

                  <button
                    type="button"
                    className="conflict-cancel"
                    disabled={isDeleting}
                    onClick={() => setDeleteWarning(null)}
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    className="delete-confirm-btn"
                    disabled={isDeleting}
                    onClick={confirmDelete}
                  >
                    {isDeleting ? 'Deleting...' : 'Delete Task'}
                  </button>

                </div>
              </div>
            </div>
          )}
          {conflictWarning && (
            <div className="conflict-overlay">
              <div className="conflict-modal"
                role="dialog"
                aria-modal="true">

                <div className="conflict-icon">⚠️</div>

                <h3>Scheduling Conflict</h3>

                <p>
                  You already have tasks scheduled for the same
                  date and time.
                </p>

                <div className="conflict-tasks">
                  {conflictWarning.conflictingTasks.map(task => (
                    <div className="conflict-task" key={task.id}>
                      <strong>{task.title}</strong>
                      <span>📅 {task.date} | 🕒 {task.time}</span>
                    </div>
                  ))}
                </div>

                <p>Do you want to continue anyway?</p>

                <div className="conflict-actions">

                  <button
                    type="button"
                    className="conflict-cancel"
                    onClick={() => setConflictWarning(null)}
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    className="conflict-confirm"
                    onClick={async () => {
                      await saveTask(
                        conflictWarning.taskPayload,
                        conflictWarning.editingId
                      )
                    }}
                  >
                    {conflictWarning.editingId !== null
                      ? 'Save Anyway'
                      : 'Add Anyway'}
                  </button>

                </div>
              </div>
            </div>
          )}
          <form onSubmit={handleSubmit}>
            <label>Task Name</label>
            <input
              type="text"
              placeholder="Enter task name"
              value={title}
              onChange={e => setTitle(e.target.value)}
              required
            />

            <label>Description</label>
            <textarea
              placeholder="Enter task description"
              value={description}
              onChange={e => setDescription(e.target.value)}
            />

            <label>Category</label>
            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
            >
              <option value="Meetings">Meetings</option>
              <option value="Projects">Projects</option>
              <option value="Freelance">Freelance</option>
              <option value="Custom">Custom</option>
            </select>

            {category === 'Custom' && (
              <input
                type="text"
                placeholder="Enter your category"
                value={customCategory}
                onChange={e => setCustomCategory(e.target.value)}
              />
            )}
            <label>Priority</label>
            <select
              value={priority}
              onChange={e => setPriority(e.target.value)}
            >
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <div className="date-time">
              <div>
                <label>Date</label>
                <input
                  type="date"
                  lang="en-US"
                  value={taskDate}
                  onChange={e => setTaskDate(e.target.value)}
                  required
                />
              </div>

              <div>
                <label>Time</label>
                <input
                  type="time"
                  lang="en-US"
                  dir="ltr"
                  value={taskTime}
                  onChange={e => setTaskTime(e.target.value)}
                  required
                />
              </div>
            </div>

            <button type="submit">
              {editingId !== null ? 'SAVE CHANGES' : 'CREATE TASK'}
            </button>

            {editingId !== null && (
              <button
                type="button"
                className="cancel-btn"
                onClick={resetForm}
              >
                CANCEL
              </button>
            )}
          </form>
        </div>

        <div className="task-list">
          <h2>Selected Day's Tasks</h2>
          <div className="search-filter-bar">
            <input
              type="search"
              className="task-search"
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />

            <button
              type="button"
              className="filter-btn"
              onClick={() => setShowFilters(!showFilters)}
            >
              Filter {showFilters ? '▴' : '▾'}
            </button>
          </div>
          <div className="active-filters">

            {appliedFilters.priority !== 'All' && (
              <span className={`filter-chip ${appliedFilters.priority.toLowerCase()}`}>
                {appliedFilters.priority}

                <button
                  type="button"
                  onClick={() => {
                    setPriorityFilter('All')
                    setAppliedFilters(prev => ({
                      ...prev,
                      priority: 'All'
                    }))
                  }}
                >
                  ×
                </button>
              </span>
            )}

            {appliedFilters.category !== 'All' && (
              <span className="filter-chip">
                {appliedFilters.category}

                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('All')
                    setAppliedFilters(prev => ({
                      ...prev,
                      category: 'All'
                    }))
                  }}
                >
                  ×
                </button>
              </span>
            )}

            {appliedFilters.date && (
              <span className="filter-chip">
                📅 {appliedFilters.date}

                <button
                  type="button"
                  onClick={() => {
                    setDateFilter('')
                    setAppliedFilters(prev => ({
                      ...prev,
                      date: ''
                    }))
                  }}
                >
                  ×
                </button>
              </span>
            )}

          </div>
          {showFilters && (
            <div className="filter-panel">

              <h3>Filter Tasks</h3>

              <label>Priority</label>
              <select
                value={priorityFilter}
                onChange={e => setPriorityFilter(e.target.value)}
              >
                <option value="All">⚪ All Priorities</option>
                <option value="High">🔴 High</option>
                <option value="Medium">🟠 Medium</option>
                <option value="Low">🟢 Low</option>
              </select>

              <label>Date</label>
              <input
                type="date"
                value={dateFilter}
                onChange={e => setDateFilter(e.target.value)}
              />

              <label>Category</label>
              <select
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value)}
              >
                <option value="All">All Categories</option>

                {[...new Set(tasks.map(task => task.category))]
                  .filter(Boolean)
                  .map(cat => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
              </select>

              <div className="filter-actions">
                <button
                  type="button"
                  className="reset-filter-btn"
                  onClick={() => {
                    setPriorityFilter('All')
                    setCategoryFilter('All')
                    setDateFilter('')
                    setAppliedFilters({
                      priority: 'All',
                      category: 'All',
                      date: ''
                    })
                  }}
                >
                  Reset
                </button>

                <button
                  type="button"
                  className="apply-filter-btn"
                  onClick={() => {
                    setAppliedFilters({
                      priority: priorityFilter,
                      category: categoryFilter,
                      date: dateFilter
                    })
                    if (dateFilter) {
                      setSelectedDay(dateFilter)
                    }
                    setShowFilters(false)
                  }}
                >
                  Apply Filters
                </button>
              </div>

            </div>
          )}
          {filteredTasks.length === 0 ? (
            <p className="empty">
              {searchQuery.trim() ||
                appliedFilters.priority !== 'All' ||
                appliedFilters.category !== 'All' ||
                appliedFilters.date
                ? 'No matching tasks found.'
                : 'No tasks yet. Create your first task!'}
            </p>
          ) : (
            filteredTasks.map(task => (
              <div
                className={`task-card ${task.completed ? 'completed' : ''} ${editingId === task.id ? 'being-edited' : ''
                  }`}
                key={task.id}
              >
                <div className="task-card-top">
                  <h3>{task.title}</h3>

                  <button
                    type="button"
                    className="complete-btn"
                    onClick={() => toggleTask(task.id)}
                    title={
                      task.completed
                        ? 'Not mark task as not complete'
                        : 'Mark task as complete'
                    }
                    aria-label={
                      task.completed
                        ? 'Not mark task as not complete'
                        : 'Mark task as complete'
                    }
                  >
                    {task.completed ? '✓' : '○'}
                  </button>
                </div>

                {task.description && <p>{task.description}</p>}

                <span
                  className={`category-tag ${getCategoryClass(task.category)}`}
                >
                  {task.category}
                </span>
                <span className={`priority-tag ${(task.priority || 'Medium').toLowerCase()}`}>
                  {task.priority || 'Medium'}
                </span>

                <div className="task-details">
                  <span>
                    📅{' '}
                    {new Date(task.date + 'T00:00:00').toLocaleDateString(
                      'en-US',
                      { month: 'short', day: 'numeric', year: 'numeric' }
                    )}
                  </span>

                  <span>
                    🕒{' '}
                    {new Date('2000-01-01T' + task.time).toLocaleTimeString(
                      'en-US',
                      { hour: 'numeric', minute: '2-digit' }
                    )}
                  </span>
                </div>

                <div className="task-actions">
                  <button
                    type="button"
                    className="edit-btn"
                    onClick={() => startEdit(task)}
                  >
                    ✏️ Edit
                  </button>

                  <button
                    type="button"
                    className="delete-btn"
                    onClick={() => deleteTask(task.id)}
                  >
                    🗑️ Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </main>
  )
}

function App() {
  const [user, setUser] = useState(null)

  useEffect(() => {
    const unsubscribe = subscribeToAuth(currentUser => {
      setUser(currentUser)
    })
    return () => unsubscribe()
  }, [])

  async function handleLogout() {
    await logoutUser()
    setUser(null)
  }

  if (!user) {
    return <AuthView onAuthSuccess={session => setUser(session)} />
  }

  return <TodoDashboard user={user} onLogout={handleLogout} />
}

export default App