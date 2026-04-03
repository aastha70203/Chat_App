import React, { useState, useEffect, useRef } from 'react';

export default function Message({ message, isOwn, onDelete, onReport, onEdit }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!isMenuOpen) return;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMenuOpen]);

  const senderName = message.user?.username || 'Unknown';
  const className = isOwn ? 'message-row own' : 'message-row';

  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (editContent.trim() && editContent !== message.content) {
      onEdit(editContent.trim());
    }
    setIsEditing(false);
    setIsMenuOpen(false);
  };

  return (
    <div className={className}>
      <div className="message-meta">
        <span className="sender-name">{senderName}</span>
        <span className="message-time">{new Date(message.createdAt || message.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
      </div>
      
      <div className={`message-bubble ${isOwn ? 'own' : ''}`}>
        {isEditing ? (
          <form onSubmit={handleEditSubmit} className="message-edit-form">
            <input 
              autoFocus 
              type="text" 
              value={editContent} 
              onChange={(e) => setEditContent(e.target.value)} 
              className="message-edit-input"
            />
            <div className="message-edit-actions">
              <button type="button" onClick={() => setIsEditing(false)}>Cancel</button>
              <button type="submit">Save</button>
            </div>
          </form>
        ) : (
          message.content
        )}
      </div>

      <div 
        className={`message-actions-container ${isMenuOpen ? 'menu-open' : ''}`}
        ref={containerRef}
      >
        <button 
          className="msg-dots-btn" 
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        >
          •••
        </button>
        {isMenuOpen && (
          <div className="msg-dropdown">
            {isOwn ? (
              <>
                <button onClick={() => { setIsEditing(true); setIsMenuOpen(false); }}>Edit</button>
                <button onClick={() => { onDelete(); setIsMenuOpen(false); }} className="danger">Delete</button>
                <button onClick={() => { onDelete(); setIsMenuOpen(false); }} className="danger">Unsend</button>
              </>
            ) : (
              <>
                <button onClick={() => { onDelete(); setIsMenuOpen(false); }} className="danger">Delete</button>
                <button onClick={() => { onReport(); setIsMenuOpen(false); }} className="warning">Report</button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

