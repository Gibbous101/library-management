// src/pages/Signup.js
import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { createUserWithEmailAndPassword } from "firebase/auth"
import { auth } from "../firebase"
import "../styles/Login.css"

const Signup = () => {
  const navigate = useNavigate()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")

  const handleSignup = async (e) => {
    e.preventDefault()
    setError("")

    try {
      await createUserWithEmailAndPassword(auth, email, password)
      navigate("/user") // redirect new users to user dashboard
    } catch (err) {
      setError("Failed to create account. Try again.")
    }
  }

  return (
    <div className="login-container">
      <div className="login-box">
        <h2 className="login-title">📝 Sign Up</h2>
        <form onSubmit={handleSignup} className="login-form">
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

          <button type="submit">Sign Up</button>
          <p className="switch-text">
           Have an account? <span onClick={() => navigate("/login")}>Login</span>
          </p>
        </form>
      </div>
    </div>
  )
}

export default Signup
