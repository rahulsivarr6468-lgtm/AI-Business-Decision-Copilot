import React, { useState, useRef, useEffect } from 'react'
import { chatWithCopilot, fastCopilotQuery } from '../../services/api'

const DEFAULT_SUGGESTED = [
  'What is my current total revenue?',
  'What is my overall profit margin?',
  'Which product performs best by volume?',
  'What will my revenue run-rate be next month?',
  'What strategic actions should I prioritize?',
]

function Message({ msg }) {
  const isUser = msg.role === 'user'
  const isFast = msg.mode === 'fast'

  return (
    <div style={{
      display: 'flex',
      justifyContent: isUser ? 'flex-end' : 'flex-start',
      marginBottom: 16
    }}>
      {!isUser && (
        <div style={{
          width: 30,
          height: 30,
          borderRadius: 'var(--radius-sm)',
          background: isFast ? 'var(--accent-subtle)' : 'var(--bg-subtle)',
          border: `1px solid ${isFast ? 'var(--accent-border)' : 'var(--border-default)'}`,
          color: isFast ? 'var(--accent-text)' : 'var(--chart-violet)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: 10,
          flexShrink: 0,
          alignSelf: 'flex-start',
          marginTop: 2,
        }}>
          {isFast ? (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
          ) : (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a8 8 0 0 0-8 8c0 3.3 2 6.1 5 7.4V20a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2v-2.6c3-1.3 5-4.1 5-7.4a8 8 0 0 0-8-8z" />
            </svg>
          )}
        </div>
      )}

      <div style={{ maxWidth: '82%' }}>
        {!isUser && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, marginLeft: 2 }}>
            <span className="badge badge-neutral" style={{ fontSize: '10px' }}>
              {isFast ? 'Local ML Engine' : 'Gemini AI Enterprise'}
            </span>
            {msg.latency && (
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                {msg.latency} ms
              </span>
            )}
          </div>
        )}

        <div style={{
          padding: '12px 16px',
          borderRadius: isUser ? '12px 12px 2px 12px' : '2px 12px 12px 12px',
          background: isUser ? 'var(--accent-primary)' : 'var(--bg-surface)',
          color: isUser ? '#ffffff' : 'var(--text-primary)',
          fontSize: '13.5px',
          lineHeight: 1.6,
          border: isUser ? 'none' : '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-sm)',
          whiteSpace: 'pre-wrap',
        }}>
          {msg.content}
        </div>
      </div>
    </div>
  )
}

export default function CopilotChat({
  datasetId = null,
  title = 'Decision Copilot',
  subtitle = null,
  minHeight = 440,
  maxHeight = null,
  suggestedQueries = DEFAULT_SUGGESTED,
  placeholder = 'Ask questions about revenue, profit, unit volume, or forecasts...',
}) {
  const [mode, setMode] = useState('fast') // 'fast' | 'smart'
  const [messages, setMessages] = useState([{
    role: 'assistant',
    mode: 'fast',
    content: "Decision Copilot initialized. Select Fast Mode for instant local queries and model inferences, or Smart Mode for contextual business reasoning.",
  }])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const endRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const effectiveDatasetId = datasetId || 'sample_sales'

  const send = async (query) => {
    if (!query.trim() || loading) return
    const userMsg = { role: 'user', content: query }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    const startTime = performance.now()
    try {
      if (mode === 'fast') {
        const res = await fastCopilotQuery(query, effectiveDatasetId)
        const elapsed = Math.round(performance.now() - startTime)
        setMessages(prev => [...prev, {
          role: 'assistant',
          mode: 'fast',
          latency: res.data.response_time_ms || elapsed,
          content: res.data.answer,
        }])
      } else {
        const res = await chatWithCopilot(query, effectiveDatasetId)
        const elapsed = Math.round(performance.now() - startTime)
        setMessages(prev => [...prev, {
          role: 'assistant',
          mode: 'smart',
          latency: elapsed,
          content: res.data.answer,
        }])
      }
    } catch (e) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        mode,
        content: `Error: ${e.response?.data?.detail || e.message || 'Could not connect to query engine.'}`,
      }])
    }
    setLoading(false)
  }

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: maxHeight ? maxHeight : '100%',
      minHeight: minHeight,
      background: 'var(--bg-card)',
      borderRadius: 'var(--radius-lg)',
      border: '1px solid var(--border-subtle)',
      overflow: 'hidden',
    }}>
      {/* Header with Segmented Mode Switcher */}
      <div style={{
        padding: '14px 20px',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12
      }}>
        <div>
          <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)' }}>
            {title}
          </div>
          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
            {subtitle ? subtitle : (mode === 'fast' ? 'Local Analytics & Trained ML Engine (Sub-second response)' : 'Gemini AI Grounded Reasoning Model')}
          </div>
        </div>

        {/* Segmented Mode Control */}
        <div style={{
          display: 'inline-flex',
          background: 'var(--bg-surface)',
          padding: 2,
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-default)',
        }}>
          <button
            onClick={() => setMode('fast')}
            style={{
              padding: '5px 12px',
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              cursor: 'pointer',
              background: mode === 'fast' ? 'var(--bg-active)' : 'transparent',
              color: mode === 'fast' ? 'var(--text-primary)' : 'var(--text-muted)',
              fontWeight: 600,
              fontSize: '12px',
              transition: 'all 0.15s ease',
            }}
          >
            Fast Mode
          </button>
          <button
            onClick={() => setMode('smart')}
            style={{
              padding: '5px 12px',
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              cursor: 'pointer',
              background: mode === 'smart' ? 'var(--bg-active)' : 'transparent',
              color: mode === 'smart' ? 'var(--text-primary)' : 'var(--text-muted)',
              fontWeight: 600,
              fontSize: '12px',
              transition: 'all 0.15s ease',
            }}
          >
            Smart Mode (Gemini)
          </button>
        </div>
      </div>

      {/* Messages List */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column' }}>
        {messages.map((m, i) => <Message key={i} msg={m} />)}
        {loading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', color: 'var(--text-muted)', fontSize: '12.5px' }}>
            <span>{mode === 'fast' ? 'Querying local index and calculating metrics...' : 'Evaluating business context with Gemini AI...'}</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Suggested Prompt Chips */}
      {messages.length <= 2 && (
        <div style={{ padding: '0 20px 12px', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {suggestedQueries.map(q => (
            <button
              key={q}
              onClick={() => send(q)}
              className="btn btn-outline btn-sm"
              style={{ borderRadius: '20px', fontSize: '11.5px', padding: '4px 12px' }}
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Input Row */}
      <div style={{
        padding: '14px 18px',
        borderTop: '1px solid var(--border-subtle)',
        display: 'flex',
        gap: 10,
        background: 'var(--bg-surface)'
      }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && send(input)}
          placeholder={placeholder}
          className="input-text"
          style={{ flex: 1 }}
        />
        <button
          onClick={() => send(input)}
          disabled={loading || !input.trim()}
          className="btn btn-primary"
        >
          Send
        </button>
      </div>
    </div>
  )
}
