import React from 'react';

export default function Message({ message, isOwn }) {
  const senderName = message.user?.username || 'Unknown';
  const className = isOwn ? 'message-row own' : 'message-row';

  return (
    <div className={className}>
      <div className="message-meta">
        <span className="sender-name">{senderName}</span>
        <span className="message-time">{new Date(message.createdAt || message.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
      </div>
      <div className={`message-bubble ${isOwn ? 'own' : ''}`}>
        {message.content}
      </div>
    </div>
  );
}

