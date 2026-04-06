
/*
  stores tasks to the local storage*/

(function () {

  //--- constants & element refs ----
  const STORAGE_KEY = 'todo-app-items-v1'
  const addForm = document.getElementById('addForm')
  const titleInput = document.getElementById('titleInput')
  const dueInput = document.getElementById('dueInput')
  const todoList = document.getElementById('todoList')
  const counts = document.getElementById('counts')
  const searchInput = document.getElementById('search')
  const filterSelect = document.getElementById('filterSelect')
  const sortSelect = document.getElementById('sortSelect')
  const editDialog = document.getElementById('editDialog')
  const editForm = document.getElementById('editForm')
  const editTitleInput = document.getElementById('editTitleInput')
  const editDesc = document.getElementById('editDesc')
  const editDueInput = document.getElementById('editDueInput')
  const cancelEdit = document.getElementById('cancelEdit')

  // --- state ---
  // list of todo items
  let todos = loadTodos()
  let editingId = null

  // --- persistence --- take data from localStorage
  function loadTodos() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return []
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed)) return []
      // ensure items have expected fields
      return parsed.map(t => ({
        id: t.id || cryptoRandomId(),
        title: String(t.title || ''),
        description: String(t.description || ''),
        createdAt: t.createdAt || new Date().toISOString(),
        dueDate: t.dueDate || null,
        completed: Boolean(t.completed)
      }))
    } catch (e) {
      console.error('Failed to load todos', e)
      return []
    }
  }
  // save to localStorage
  function saveTodos() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos))
  }

  //  generate a short unique id
  function cryptoRandomId() {
    // short unique id
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8)
  }

  // format ISO date to local date string
  function formatDateIso(iso) {
    if (!iso) return ''
    try {
      const d = new Date(iso)
      return d.toLocaleDateString()
    } catch (e) { return iso }
  }

  // check if todo matches search query
  function isMatch(todo, q) {
    q = q.trim().toLowerCase()
    if (!q) return true
    return (todo.title || '').toLowerCase().includes(q) || (todo.description || '').toLowerCase().includes(q)
  }

  // --- render ---
  function render() {
    // apply search/filter/sort
    const q = searchInput.value || ''
    const filter = filterSelect.value
    const sort = sortSelect.value

    let list = todos.slice()
    // filter like active/completed/all
    list = list.filter(t => {
      if (filter === 'active') return !t.completed
      if (filter === 'completed') return t.completed
      return true
    })

    // search 
    list = list.filter(t => isMatch(t, q))
    // sort 
    // default created_desc, others: created_asc, due_asc
    if (sort === 'created_desc') list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    else if (sort === 'created_asc') list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    else if (sort === 'due_asc') list.sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return 0
      if (!a.dueDate) return 1
      if (!b.dueDate) return -1
      return new Date(a.dueDate) - new Date(b.dueDate)
    })

    // counts
    // total, active, completed
    const total = todos.length
    const completed = todos.filter(t => t.completed).length
    const active = total - completed
    counts.textContent = `Total: ${total} · Active: ${active} · Completed: ${completed}`

    // render list
    // clear existing
    // create list items
    todoList.innerHTML = ''
    if (list.length === 0) {
      const li = document.createElement('li')
      li.className = 'empty'
      li.textContent = 'No todos found — add one!'
      todoList.appendChild(li)
      return
    }

    for (const t of list) {
      const li = document.createElement('li')
      li.className = 'todo'
      li.setAttribute('role', 'listitem')

      // checkbox to mark complete/incomplete
      const checkbox = document.createElement('input')
      checkbox.type = 'checkbox'
      checkbox.checked = !!t.completed
      checkbox.setAttribute('aria-label', t.completed ? `Mark ${t.title} as incomplete` : `Mark ${t.title} as complete`)
      checkbox.addEventListener('change', () => {
        toggleComplete(t.id)
      })

      // main content 
      // title, description, meta
      const main = document.createElement('div')
      main.className = 'main'
     // main.parentNode.style.backgroundColor = t.completed ? '#9af8a6ff' : '#fc9393ff';
      const titleWrap = document.createElement('div')
      titleWrap.className = 'title'

      const h3 = document.createElement('h3')
      h3.textContent = t.title
      

      const meta = document.createElement('div')
      meta.className = 'muted small'
      meta.textContent = `Created: ${formatDateIso(t.createdAt)}` + (t.dueDate ? ` · Due: ${formatDateIso(t.dueDate)}` : '')

      // assemble main content items 
      titleWrap.appendChild(h3)
      main.appendChild(titleWrap)

      // description, if any
        const p = document.createElement('p')
        p.className = 'description'
        p.textContent = t.description
        main.appendChild(p)
    

      // append meta
      main.appendChild(meta)

      // actions: edit, delete
      const actions = document.createElement('div')
      actions.className = 'actions'

      // edit button
      const editBtn = document.createElement('button')
      editBtn.className = 'icon'
      editBtn.title = 'Edit'
      editBtn.setAttribute('aria-label', 'Edit todo')
      editBtn.innerHTML = 'Edit '
      editBtn.addEventListener('click', () => openEdit(t.id))

      // delete button
      const delBtn = document.createElement('button')
      delBtn.className = 'icon'
      delBtn.title = 'Delete'
      delBtn.setAttribute('aria-label', 'Delete todo')
      delBtn.innerHTML = 'Delete'
      delBtn.addEventListener('click', () => confirmDelete(t.id))

      // assemble actions
      actions.appendChild(editBtn)
      actions.appendChild(delBtn)

      // mark completed
      if (t.completed) li.classList.add('completed')

        // assemble list item
      li.appendChild(checkbox)
      li.appendChild(main)
      li.appendChild(actions)

      // add to list
      todoList.appendChild(li)
    }
  }

  // --- actions ---
  // add new todo
  function addTodo(title, dueDate) {
    const todo = {
      id: cryptoRandomId(),
      title: title.trim(),
      description: '',
      createdAt: new Date().toISOString(),
      dueDate: dueDate || null,
      completed: false
    }
    todos.unshift(todo)
    saveTodos()
    render()
  }

  // toggle complete/incomplete
  function toggleComplete(id) {
    const idx = todos.findIndex(t => t.id === id)
    if (idx === -1) return
    todos[idx].completed = !todos[idx].completed
    saveTodos()
    render()
  }

  // open edit dialog
  function openEdit(id) {
    const t = todos.find(x => x.id === id)
    if (!t) return
    editingId = id
    editTitleInput.value = t.title
    editDesc.value = t.description || ''
    editDueInput.value = t.dueDate || ''
    try { editDialog.showModal() } catch (e) {
      // fallback for <dialog> unsupported
      alert('Edit: ' + t.title)
    }
    editTitleInput.focus()
  }

  // save edits
  function saveEdit() {
    const idx = todos.findIndex(t => t.id === editingId)
    if (idx === -1) return
    todos[idx].title = editTitleInput.value.trim() || todos[idx].title
    todos[idx].description = editDesc.value.trim()
    todos[idx].dueDate = editDueInput.value || null
    saveTodos()
    render()
    editingId = null
  }

  // confirm delete
  function confirmDelete(id) {
    const t = todos.find(x => x.id === id)
    if (!t) return
    if (!confirm(`Delete todo: "${t.title}"? This cannot be undone.`)) return
    todos = todos.filter(x => x.id !== id)
    saveTodos()
    render()
  }

  // --- event handlers ---
  addForm.addEventListener('submit', (e) => {
    e.preventDefault()
    const title = titleInput.value
    const due = dueInput.value || null
    if (!title.trim()) return
    addTodo(title, due)
    addForm.reset()
    titleInput.focus()
  })

  // search/filter/sort
  searchInput.addEventListener('input', () => render())
  filterSelect.addEventListener('change', () => render())
  sortSelect.addEventListener('change', () => render())

  // edit dialog form
  editForm.addEventListener('submit', (e) => {
    e.preventDefault()
    saveEdit()
    editDialog.close()
  })
  // cancel edit
  cancelEdit.addEventListener('click', () => {
    editingId = null
    try { editDialog.close() } catch (e) { }
  })

  // close dialog on ESC handled by browser; ensure editingId cleared when closed
  editDialog.addEventListener('close', () => editingId = null)

  // keyboard accessible: Enter on list item opens edit if focused
  todoList.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const li = e.target.closest('li.todo')
      if (li) {
        const idx = Array.from(todoList.children).indexOf(li)
        const visible = Array.from(todoList.querySelectorAll('li.todo'))
        const item = visible[idx]
        // not perfect mapping but safe
      }
    }
  })

  // initial render
  render()

  // expose for debugging in devtools (optional)
  window.TodoApp = {
    getTodos: () => todos,
    addTodo: (t) => { addTodo(t.title || 'untitled', t.dueDate || null) }
  }
})()
