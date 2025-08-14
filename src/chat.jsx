
import React, { useEffect, useState } from 'react'
import { io } from 'socket.io-client'

const socket = io(import.meta.env.VITE_SERVER_URL || 'https://live-polling-backend-s4qr.onrender.com', { autoConnect: true })

export default function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [log, setLog] = useState([])
  const [text, setText] = useState('')
  const [from, setFrom] = useState(localStorage.getItem('chatFrom') || '')

  useEffect(() => {
    socket.on('chat_message', (msg) => {
      setLog(prev => [...prev, msg])
    })
    return () => socket.off('chat_message')
  }, [])

  const send = () => {
    if (!text.trim()) return
    const who = from || 'Anon'
    socket.emit('chat_message', { from: who, message: text.trim() })
    setText('')
    localStorage.setItem('chatFrom', who)
  }

  if (!open) {
    return <button className="primary chat-button" onClick={() => setOpen(true)}>Open Chat</button>
  }
  return (
    <div className="chat-popup">
      <div className="flex">
        <strong>Class Chat</strong>
        <button className="danger" onClick={() => setOpen(false)}>Close</button>
      </div>
      <input placeholder="Your name for chat" value={from} onChange={e => setFrom(e.target.value)} />
      <div className="chat-log">
        {log.slice(-100).map(m => (
          <div key={m.id} className="chat-item">
            <div><strong>{m.from}</strong></div>
            <div>{m.message}</div>
            <div className="small">{new Date(m.at).toLocaleTimeString()}</div>
          </div>
        ))}
      </div>
      <div className="row">
        <input placeholder="Type message..." value={text} onChange={e => setText(e.target.value)} onKeyDown={e => (e.key==='Enter'?send():null)} />
        <button className="secondary" onClick={send}>Send</button>
      </div>
    </div>
  )
}
