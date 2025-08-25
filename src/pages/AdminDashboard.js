// src/pages/AdminDashboard.js
import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { db, auth } from "../firebase"
import { collection, addDoc, onSnapshot, doc, deleteDoc, updateDoc } from "firebase/firestore"
import { signOut } from "firebase/auth"
import "../styles/Dashboard.css"

const AdminDashboard = () => {
  const navigate = useNavigate()
  const [books, setBooks] = useState([])
  const [title, setTitle] = useState("")
  const [author, setAuthor] = useState("")
  const [genre, setGenre] = useState("")
  const [editingId, setEditingId] = useState(null)
  const [filter, setFilter] = useState("all")
  const [search, setSearch] = useState("")

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "books"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      setBooks(list)
    })
    return unsub
  }, [])

  const stats = useMemo(() => {
    const available = books.filter((b) => b.status === "available").length
    const borrowed = books.filter((b) => b.status === "borrowed").length
    return { total: books.length, available, borrowed }
  }, [books])

  const resetForm = () => {
    setTitle("")
    setAuthor("")
    setGenre("")
    setEditingId(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!title.trim() || !author.trim()) return

    if (editingId) {
      await updateDoc(doc(db, "books", editingId), { title, author, genre })
    } else {
      await addDoc(collection(db, "books"), {
        title,
        author,
        genre: genre || "",
        status: "available",
        borrowerId: null,
        borrowerEmail: null,
        currentBorrowId: null,
        dueDate: null,
      })
    }
    resetForm()
  }

  const handleEdit = (book) => {
    setEditingId(book.id)
    setTitle(book.title)
    setAuthor(book.author)
    setGenre(book.genre || "")
  }

  const handleDelete = async (id) => {
    await deleteDoc(doc(db, "books", id))
  }

  const handleLogout = async () => {
    await signOut(auth)
    navigate("/")
  }

  // ✅ Apply filters + search
  const filteredBooks = books.filter((b) => {
    const matchesFilter =
      filter === "all"
        ? true
        : filter === "available"
        ? b.status === "available"
        : b.status === "borrowed"

    const matchesSearch =
      b.title.toLowerCase().includes(search.toLowerCase()) ||
      b.author.toLowerCase().includes(search.toLowerCase()) ||
      (b.genre && b.genre.toLowerCase().includes(search.toLowerCase()))

    return matchesFilter && matchesSearch
  })

  return (
    <div className="dashboard-container">
      <div className="topbar">
        <h2>📚 Admin Dashboard</h2>
        <button className="link-btn" onClick={handleLogout}>Logout</button>
      </div>

      <div className="stats">
        <span>Total: {stats.total}</span>
        <span>Available: {stats.available}</span>
        <span>Borrowed: {stats.borrowed}</span>
      </div>

      {/* ✅ New Controls */}
      <div className="controls">
        <input
          type="text"
          placeholder="Search books..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">All</option>
          <option value="available">Available</option>
          <option value="borrowed">Borrowed</option>
        </select>
      </div>

      <form onSubmit={handleSubmit} className="book-form">
        <input type="text" placeholder="Book Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
        <input type="text" placeholder="Author Name" value={author} onChange={(e) => setAuthor(e.target.value)} required />
        <input type="text" placeholder="Genre (e.g., Fiction)" value={genre} onChange={(e) => setGenre(e.target.value)} />
        <button type="submit">{editingId ? "Save" : "Add Book"}</button>
        {editingId && <button type="button" className="secondary" onClick={resetForm}>Cancel</button>}
      </form>

      <h3>Library Books</h3>
      <ul className="book-list">
        {filteredBooks.map((b) => (
          <li key={b.id}>
            <div className="book-line">
              <div>
                <strong>{b.title}</strong> by {b.author}
                {b.genre ? <> • <em>{b.genre}</em></> : null}
                {" — "}
                <span className={`tag ${b.status}`}>{b.status}</span>
                {b.borrowerEmail && <> • Borrower: <span className="mono">{b.borrowerEmail}</span></>}
                {b.dueDate && <> • Due: <span className="mono">{b.dueDate.toDate ? b.dueDate.toDate().toLocaleDateString() : ""}</span></>}
              </div>
              <div className="row-actions">
                <button onClick={() => handleEdit(b)}>Edit</button>
                <button className="danger" onClick={() => handleDelete(b.id)}>Delete</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default AdminDashboard
