"use client"

// src/pages/Login.js
import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { signInWithEmailAndPassword } from "firebase/auth"
import { auth } from "../firebase"
import "../styles/Login.css"

const Login = () => {
  const navigate = useNavigate()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")

  const handleLogin = async (e) => {
    e.preventDefault()
    setError("")

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password)
      const user = userCredential.user

      // Redirect based on email
      if (user.email === "admin@lib.com") {
        navigate("/admin")
      } else {
        navigate("/user")
      }
    } catch (err) {
      setError("Invalid email or password. Try again.")
    }
  }

  return (
    <div className="login-container">
      <div className="login-box">
        <h2 className="login-title">📚 Library Login</h2>
        <form onSubmit={handleLogin} className="login-form">
          <input
            type="email"
            placeholder="Enter email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          
          {error && <p className="error-text">{error}</p>}

          <button type="submit">Login</button>
          <p className="switch-text">
          Don’t have an account? <span onClick={() => navigate("/")}>Sign up</span>
          </p>
        </form>
      </div>
    </div>
  )
}

export default Login
