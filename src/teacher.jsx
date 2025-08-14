
import React, { useEffect, useState } from 'react'
import { io } from 'socket.io-client'

const socket = io(import.meta.env.VITE_SERVER_URL || 'https://live-polling-backend-s4qr.onrender.com', { autoConnect: true })

export default function Teacher() {
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState(['Yes', 'No'])
  const [duration, setDuration] = useState(60)
  const [activePoll, setActivePoll] = useState(null)
  const [eligible, setEligible] = useState(0)
  const [answered, setAnswered] = useState(0)
  const [past, setPast] = useState([])
  const [students, setStudents] = useState([])

  useEffect(() => {
    socket.emit('register', { role: 'teacher' })
    fetch((import.meta.env.VITE_SERVER_URL || 'https://live-polling-backend-s4qr.onrender.com') + '/past-polls')
      .then(r => r.json()).then(d => setPast(d.pastPolls || []))

    socket.on('poll_started', (p) => {
      setActivePoll(p)
      setAnswered(p.answered || 0)
      setEligible(p.totalEligible || 0)
    })
    socket.on('answer_count', ({ answered, totalEligible }) => {
      setAnswered(answered); setEligible(totalEligible)
    })
    socket.on('poll_results', (res) => {
      setActivePoll(null)
      setPast(prev => [...prev, {
        id: res.id, question: res.question, options: res.options, results: res.results,
        startedAt: res.startedAt, endedAt: res.endedAt
      }])
    })
    socket.on('roster', ({ students }) => setStudents(students))

    return () => {
      socket.off('poll_started'); socket.off('answer_count'); socket.off('poll_results'); socket.off('roster')
    }
  }, [])

  const startPoll = () => {
    socket.emit('create_poll', { question, options, durationSec: Number(duration) }, (resp) => {
      if (!resp?.ok) alert(resp.error || 'Failed to create poll')
    })
  }

  const endPoll = () => socket.emit('end_poll')

  const addOption = () => setOptions(o => [...o, ''])
  const updateOption = (i, v) => setOptions(o => o.map((x, idx) => idx === i ? v : x))
  const removeOption = (i) => setOptions(o => o.filter((_, idx) => idx !== i))

  const Remaining = () => {
    const [now, setNow] = useState(Date.now())
    useEffect(() => {
      const t = setInterval(() => setNow(Date.now()), 100)
      return () => clearInterval(t)
    }, [])
    if (!activePoll) return null
    const ms = Math.max(0, (activePoll.deadline || 0) - now)
    const s = Math.ceil(ms / 1000)
    return <span className="badge">Time left: {s}s</span>
  }

  return (
    <div className="container">
      <h1>Teacher Dashboard</h1>
      {!activePoll ? (
        <div>
          <h3>Create a Poll</h3>
          <div className="list">
            <input placeholder="Question" value={question} onChange={e => setQuestion(e.target.value)} />
            {options.map((opt, i) => (
              <div className="option" key={i}>
                <input value={opt} placeholder={`Option ${i+1}`} onChange={e => updateOption(i, e.target.value)} />
                <button className="danger" onClick={() => removeOption(i)}>Remove</button>
              </div>
            ))}
            <div className="row">
              <button className="secondary" onClick={addOption}>Add Option</button>
              <input type="number" value={duration} onChange={e => setDuration(e.target.value)} />
              <span className="badge">seconds</span>
              <button className="primary" onClick={startPoll}>Start Poll</button>
            </div>
          </div>
          <div className="footer">
            <div><span className="badge">Students online: {students.length}</span></div>
            <div className="small">You can only start a new poll after everyone answers.</div>
          </div>
          <hr />
        <h3>Students Online</h3>
       <div className="list">
        {students.length === 0 && <div className="muted">No students connected</div>}
       {students.map((s, idx) => (
        <div key={idx} className="option">
        <span>{s.name}</span>
        <button className="danger" onClick={() => {
        socket.emit('remove_student', { name: s.name }, (resp) => {
          if (!resp.ok) alert('Failed to remove student');
        });
      }}>Remove</button>
       </div>
       ))}
       </div>
          <hr />
          <h3>Past Polls</h3>
          {past.length === 0 && <div className="muted">No past polls yet.</div>}
          <div className="list">
            {past.map(p => (
              <div key={p.id} className="option">
                <div style={{flex:1}}>
                  <div><strong>{p.question}</strong></div>
                  {p.options.map((o, idx) => (
                    <div key={idx} className="small">{o} — {p.results[idx]} votes</div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div>
          <h3>Live Poll</h3>
          <div className="option"><strong>{activePoll.question}</strong> <Remaining /></div>
          <div className="small">Answered: {answered}/{eligible}</div>
          <button className="danger" onClick={endPoll}>End Now</button>
        </div>
      )}
    </div>
  )
}
