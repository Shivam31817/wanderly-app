import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api';
import { inr } from '../utils';

const START = { role: 'assistant', content: 'Hi! Tell me what kind of trip you want, like "peaceful beach under ₹5000 a day".' };

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([START]);
  const [suggestions, setSuggestions] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef(null);

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, open]);

  const send = async (e) => {
    e.preventDefault();
    const content = text.trim();
    if (!content || busy) return;
    const next = [...messages, { role: 'user', content }];
    setMessages(next);
    setText('');
    setBusy(true);
    try {
      // The first greeting is UI-only, so only send real turns
      const { data } = await api.post('/ai/chat', { messages: next.slice(1) });
      setMessages([...next, { role: 'assistant', content: data.reply }]);
      setSuggestions(data.suggestions || []);
    } catch (err) {
      setMessages([...next, { role: 'assistant', content: errorMessage(err) }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {open && (
        <section className="chat" aria-label="Travel assistant">
          <header className="chat-head">
            <strong>Travel assistant</strong>
            <button onClick={() => setOpen(false)} aria-label="Close chat">✕</button>
          </header>
          <div className="chat-body">
            {messages.map((m, i) => (
              <p key={i} className={`bubble ${m.role}`}>{m.content}</p>
            ))}
            {busy && <p className="bubble assistant">Thinking…</p>}
            {suggestions.length > 0 && !busy && (
              <div className="chat-suggest">
                {suggestions.map((s) => (
                  <Link key={s._id} to={`/destinations/${s._id}`} onClick={() => setOpen(false)}>
                    <strong>{s.name}</strong> <small>{inr(s.pricePerDay)}/day</small>
                  </Link>
                ))}
              </div>
            )}
            <div ref={end} />
          </div>
          <form className="chat-form" onSubmit={send}>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about places, budget, season…" aria-label="Message" />
            <button className="btn btn-primary" disabled={busy}>Send</button>
          </form>
        </section>
      )}
      <button className="chat-fab" onClick={() => setOpen(!open)} aria-label="Open travel assistant">{open ? 'Close' : 'Ask AI'}</button>
    </>
  );
}
