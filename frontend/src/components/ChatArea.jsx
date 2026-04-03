import React, { useState, useEffect, useRef } from 'react';
import Message from './Message.jsx';

export default function ChatArea({ activeChannel, user, socket }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (!activeChannel) return;

    setLoading(true);
    fetch(`http://localhost:5000/api/channels/${activeChannel.id}/messages`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setMessages(data);
        } else {
          console.error('Failed to load messages:', data);
          setMessages([]);
        }
        setLoading(false);
        setTimeout(() => scrollRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
      })
      .catch(console.error);
  }, [activeChannel]);

  useEffect(() => {
    if (!socket || !activeChannel) return;

    socket.emit('join-channel', activeChannel.id);

    const handleReceiveMessage = (msg) => {
      if (msg.channelId === activeChannel.id) {
        setMessages(prev => [...prev, msg]);
        setTimeout(() => scrollRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
      }
    };

    socket.on('receive-message', handleReceiveMessage);
    return () => socket.off('receive-message', handleReceiveMessage);
  }, [socket, activeChannel]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!input.trim() || !socket || !activeChannel) return;

    socket.emit('send-message', {
      channelId: activeChannel.id,
      content: input.trim(),
      userId: user.id
    });
    setInput('');
  };

  if (!activeChannel) return <div className="empty-chat">Select a channel to start chatting</div>;

  return (
    <section className="chat-area">
      <header className="chat-header">
        <div className="channel-info">
          <span className="channel-hash">#</span>
          <h3>{activeChannel.name}</h3>
        </div>
        <p className="channel-status">{activeChannel.type === 'VOICE' ? 'Voice Channel' : 'Text Channel'}</p>
      </header>

      <div className="chat-messages">
        {loading
          ? <p className="loading-state">Loading messages...</p>
          : messages.map(msg => (
            <Message key={msg.id} message={msg} isOwn={msg.user?.id === user.id} />
          ))}
        <div ref={scrollRef} />
      </div>

      <footer className="chat-input-area">
        <form onSubmit={sendMessage} className="chat-input-form">
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder={`Message #${activeChannel.name}`}
            className="chat-input"
          />
          <button type="submit" className="send-button">Send</button>
        </form>
      </footer>
    </section>
  );
}

