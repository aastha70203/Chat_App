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

    const handleReconnect = () => {
      socket.emit('join-channel', activeChannel.id);
    };
    socket.on('connect', handleReconnect);

    const handleReceiveMessage = (msg) => {
      if (msg.channelId === activeChannel.id) {
        setMessages(prev => [...prev, msg]);
        setTimeout(() => scrollRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
      }
    };

    const handleMessageDeleted = (deletedMessageId) => {
      setMessages(prev => prev.filter(m => m.id !== deletedMessageId));
    };

    const handleMessageEdited = ({ messageId, newContent }) => {
      setMessages(prev => prev.map(m => m.id === messageId ? { ...m, content: newContent } : m));
    };

    const handleMessageReported = () => {
      alert('Message reported securely.');
    };

    socket.on('receive-message', handleReceiveMessage);
    socket.on('message-deleted', handleMessageDeleted);
    socket.on('message-edited', handleMessageEdited);
    socket.on('message-reported', handleMessageReported);

    return () => {
      socket.off('connect', handleReconnect);
      socket.off('receive-message', handleReceiveMessage);
      socket.off('message-deleted', handleMessageDeleted);
      socket.off('message-edited', handleMessageEdited);
      socket.off('message-reported', handleMessageReported);
    };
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
            <Message 
              key={msg.id} 
              message={msg} 
              isOwn={msg.user?.id === user.id} 
              onDelete={() => socket.emit('delete-message', { messageId: msg.id, channelId: activeChannel.id })}
              onReport={() => socket.emit('report-message', { messageId: msg.id, channelId: activeChannel.id })}
              onEdit={(newContent) => socket.emit('edit-message', { messageId: msg.id, newContent, channelId: activeChannel.id })}
            />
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

