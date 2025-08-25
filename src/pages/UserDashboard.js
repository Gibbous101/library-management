"use client"

// src/pages/UserDashboard.js
import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { db, auth } from "../firebase"
import { collection, onSnapshot, doc, updateDoc, addDoc, getDocs, query, where, Timestamp } from "firebase/firestore"
import { onAuthStateChanged, signOut } from "firebase/auth"
import "../styles/Dashboard.css"

const UserDashboard = () => {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)

  const [books, setBooks] = useState([])
  const [history, setHistory] = useState([])
  const [showHistory, setShowHistory] = useState(false)

  const [search, setSearch] = useState("")
  const [availFilter, setAvailFilter] = useState("all") // all | available | borrowed
  const [genreFilter, setGenreFilter] = useState("all")

  // Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      if (!u) {
        navigate("/")
      } else {
        setUser(u)
      }
    })
    return unsub
  }, [navigate])

  // Books realtime
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "books"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      setBooks(list)
    })
    return unsub
  }, [])

  // Fetch my history
  const loadHistory = async (uid) => {
    if (!uid) return
    const q = query(collection(db, "borrows"), where("userId", "==", uid))
    const snap = await getDocs(q)
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
    // newest first
    list.sort((a, b) => (b.borrowDate?.toMillis?.() || 0) - (a.borrowDate?.toMillis?.() || 0))
    setHistory(list)
  }

  useEffect(() => {
    if (user?.uid) loadHistory(user.uid)
  }, [user])

  // Derived genres from existing books
  const genres = useMemo(() => {
    const set = new Set()
    books.forEach((b) => b.genre && set.add(b.genre))
    return ["all", ...Array.from(set)]
  }, [books])

  // Search & Filter
  const filteredBooks = useMemo(() => {
    const term = search.trim().toLowerCase()
    return books.filter((b) => {
      const matchesText = !term || b.title?.toLowerCase().includes(term) || b.author?.toLowerCase().includes(term)
      const matchesAvail = availFilter === "all" || b.status === availFilter
      const matchesGenre = genreFilter === "all" || (b.genre || "").toLowerCase() === genreFilter.toLowerCase()
      return matchesText && matchesAvail && matchesGenre
    })
  }, [books, search, availFilter, genreFilter])

  // Borrow (7-day due date)
  const handleBorrow = async (book) => {
    if (!user) return
    if (book.status !== "available") return

    const now = Timestamp.now()
    const due = Timestamp.fromDate(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000))

    const borrowRef = await addDoc(collection(db, "borrows"), {
      userId: user.uid,
      userEmail: user.email,
      bookId: book.id,
      title: book.title,
      author: book.author,
      borrowDate: now,
      dueDate: due,
      returned: false,
      returnDate: null,
    })

    await updateDoc(doc(db, "books", book.id), {
      status: "borrowed",
      borrowerId: user.uid,
      borrowerEmail: user.email,
      currentBorrowId: borrowRef.id,
      dueDate: due,
    })

    await loadHistory(user.uid)
  }

  // Return
  const handleReturn = async (book) => {
    if (!user) return
    if (book.status !== "borrowed" || book.borrowerId !== user.uid) return

    const borrowId = book.currentBorrowId
    if (borrowId) {
      await updateDoc(doc(db, "borrows", borrowId), {
        returned: true,
        returnDate: Timestamp.now(),
      })
    }
    await updateDoc(doc(db, "books", book.id), {
      status: "available",
      borrowerId: null,
      borrowerEmail: null,
      currentBorrowId: null,
      dueDate: null,
    })

    await loadHistory(user.uid)
  }

  const handleLogout = async () => {
    await signOut(auth)
    navigate("/")
  }

  return (
    <div className="dashboard-container">
      <div className="topbar">
        <h2>📖 User Dashboard</h2>
        <button className="link-btn" onClick={handleLogout}>
          Logout
        </button>
      </div>

      {/* Search & Filters */}
      <div className="filters">
        <input
          type="text"
          placeholder="Search by title or author..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={availFilter} onChange={(e) => setAvailFilter(e.target.value)}>
          <option value="all">All</option>
          <option value="available">Available</option>
          <option value="borrowed">Borrowed</option>
        </select>
        <select value={genreFilter} onChange={(e) => setGenreFilter(e.target.value)}>
          {genres.map((g) => (
            <option key={g} value={g}>
              {g[0].toUpperCase() + g.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <h3>Books</h3>
      <ul className="book-list">
        {filteredBooks.map((b) => (
          <li key={b.id}>
            <div className="book-line">
              <div>
                <strong>{b.title}</strong> by {b.author}
                {b.genre ? (
                  <>
                    {" "}
                    • <em>{b.genre}</em>
                  </>
                ) : null}
                {" — "}
                <span className={`tag ${b.status}`}>{b.status}</span>
                {b.dueDate && b.status === "borrowed" ? (
                  <>
                    {" • Due: "}
                    <span className="mono">{b.dueDate.toDate ? b.dueDate.toDate().toLocaleDateString() : ""}</span>
                  </>
                ) : null}
              </div>

              {b.status === "available" && <button onClick={() => handleBorrow(b)}>Borrow</button>}

              {b.status === "borrowed" && b.borrowerId === user?.uid && (
                <button onClick={() => handleReturn(b)}>Return</button>
              )}

              {b.status === "borrowed" && b.borrowerId !== user?.uid && <span className="tag pill">Borrowed</span>}
            </div>
          </li>
        ))}
      </ul>

      <div className="history-section">
        <button className="secondary" onClick={() => setShowHistory((s) => !s)}>
          {showHistory ? "Hide" : "Show"} My Borrow History
        </button>

        {showHistory && (
          <ul className="history-list">
            {history.map((h) => (
              <li key={h.id}>
                <div>
                  <strong>{h.title}</strong> by {h.author}
                  {" — Borrowed: "}
                  <span className="mono">{h.borrowDate?.toDate ? h.borrowDate.toDate().toLocaleDateString() : ""}</span>
                  {" • Due: "}
                  <span className="mono">{h.dueDate?.toDate ? h.dueDate.toDate().toLocaleDateString() : ""}</span>
                  {h.returned && (
                    <>
                      {" • Returned: "}
                      <span className="mono">
                        {h.returnDate?.toDate ? h.returnDate.toDate().toLocaleDateString() : ""}
                      </span>
                    </>
                  )}
                  {!h.returned && <span className="tag danger">Not returned</span>}
                </div>
              </li>
            ))}
            {history.length === 0 && <p>No history yet.</p>}
          </ul>
        )}
      </div>
    </div>
  )
}

export default UserDashboard
