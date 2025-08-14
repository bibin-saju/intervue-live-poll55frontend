
import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom'
import Teacher from './teacher.jsx'
import Student from './student.jsx'
import ChatWidget from './chat.jsx'
import './styles.css'

function Home() {
  const nav = useNavigate();
  return (
    <div className="container">
      <h1>Live Polling System</h1>
      <div className="card-row">
        <button className="primary" onClick={() => nav('/teacher')}>I am Teacher</button>
        <button className="secondary" onClick={() => nav('/student')}>I am Student</button>
      </div>
      <p className="muted">Built with React + Socket.io</p>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/teacher" element={<Teacher />} />
        <Route path="/student" element={<Student />} />
      </Routes>
      <ChatWidget />
    </BrowserRouter>
  )
}

createRoot(document.getElementById('root')).render(<App />)
