
import React, { useEffect, useState } from 'react'
import { io } from 'socket.io-client'

const socket = io(import.meta.env.VITE_SERVER_URL || 'https://live-polling-backend-s4qr.onrender.com', { autoConnect: true })

export default function Student() {
  const [name, setName] = useState(sessionStorage.getItem('studentName') || '')
  const [editingName, setEditingName] = useState(!name)
  const [active, setActive] = useState(null)
  const [selected, setSelected] = useState(null)
  const [results, setResults] = useState(null)
  const [answered, setAnswered] = useState(false)
  const [eligibleInfo, setEligibleInfo] = useState({ answered:0, total:0 })

  useEffect(() => {
    if (!editingName) {
      socket.emit('register', { role: 'student', name })
    }
    socket.on('poll_started', (p) => {
      setActive(p); setResults(null); setAnswered(false); setSelected(null)
      setEligibleInfo({ answered: p.answered || 0, total: p.totalEligible || 0 })
    })
    socket.on('answer_count', ({ answered, totalEligible }) => {
      setEligibleInfo({ answered, total: totalEligible })
    })
    socket.on('poll_results', (res) => {
      setActive(null); setResults(res)
    })
    socket.on('removed', () => {
      alert('You were removed by the teacher.'); window.location.href = '/'
    })
    return () => { socket.off('poll_started'); socket.off('poll_results'); socket.off('answer_count'); socket.off('removed') }
  }, [editingName, name])

  const saveName = () => {
    if (name.trim().length === 0) return
    sessionStorage.setItem('studentName', name.trim())
    setEditingName(false)
    socket.emit('register', { role: 'student', name: name.trim() })
  }

  const Remaining = () => {
    const [now, setNow] = useState(Date.now())
    useEffect(() => {
      const t = setInterval(() => setNow(Date.now()), 100)
      return () => clearInterval(t)
    }, [])
    if (!active) return null
    const ms = Math.max(0, (active.deadline || 0) - now)
    const s = Math.ceil(ms / 1000)
    return <span className="badge">Time left: {s}s</span>
  }

  const submit = () => {
    if (!active) return
    socket.emit('submit_answer', { pollId: active.id, optionIndex: selected }, (resp) => {
      if (!resp?.ok) {
        alert(resp.error || 'Failed to submit')
      } else {
        setAnswered(true)
      }
    })
  }

  return (
    <div className="container">
      <h1>Student</h1>
      {editingName ? (
        <div className="list">
          <input placeholder="Enter your name" value={name} onChange={e => setName(e.target.value)} />
          <button className="primary" onClick={saveName}>Continue</button>
          <div className="small">Name is unique per browser tab.</div>
        </div>
      ) : active ? (
        <div>
          <div className="option"><strong>{active.question}</strong> <Remaining /></div>
          <div className="answer-list">
            {active.options.map((o, idx) => (
              <label key={idx} className="option">
                <input type="radio" name="opt" onChange={() => setSelected(idx)} checked={selected===idx} />
                {o}
              </label>
            ))}
          </div>
          <div className="footer">
            <div className="small">Answered: {eligibleInfo.answered}/{eligibleInfo.total}</div>
            <button className="primary" disabled={selected===null || answered} onClick={submit}>{answered ? 'Submitted' : 'Submit'}</button>
          </div>
        </div>
      ) : results ? (
        <div>
          <h3>Results</h3>
          <div><strong>{results.question}</strong></div>
          {results.options.map((o, idx) => {
            const total = results.results.reduce((a,b)=>a+b,0) || 1
            const pct = Math.round((results.results[idx] / total) * 100)
            return (
              <div key={idx} style={{margin:'8px 0'}}>
                <div className="flex"><span>{o}</span><span className="badge">{pct}% ({results.results[idx]})</span></div>
                <div className="progress"><div style={{width: pct + '%'}} /></div>
              </div>
            )
          })}
          <div className="footer">
            <div className="small">Poll ended. Waiting for next question…</div>
          </div>
        </div>
      ) : (
        <div className="muted">Waiting for teacher to start a poll…</div>
      )}
    </div>
  )
}
