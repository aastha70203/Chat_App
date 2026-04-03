import React, { useState, useEffect } from 'react';
import AuthPage from './pages/AuthPage.jsx';

import io from 'socket.io-client';
import Sidebar from './components/Sidebar.jsx';
import ChatArea from './components/ChatArea.jsx';
import VoiceRoom from './components/VoiceRoom.jsx';

const socket = io('http://localhost:5000');

function ChatApp({ user, onLogout }) {
  const [channels, setChannels] = useState([]);
  const [activeChannel, setActiveChannel] = useState(null);
  const [voiceStates, setVoiceStates] = useState({});
  const [showAddServer, setShowAddServer] = useState(false);
  const [newServerName, setNewServerName] = useState('');

  useEffect(() => {
    socket.on('voice-states', (states) => {
      setVoiceStates(states);
    });
    
    socket.on('connect', () => {
      socket.emit('get-voice-states');
    });
    
    if (socket.connected) {
      socket.emit('get-voice-states');
    }

    return () => {
      socket.off('voice-states');
      socket.off('connect');
    };
  }, []);

  useEffect(() => {
    fetch('http://localhost:5000/api/channels')
      .then(res => res.json())
      .then(data => {
        setChannels(data);
        if (data.length > 0) setActiveChannel(data[0]);
      })
      .catch(console.error);
  }, []);

  const handleCreateChannel = async (name, type) => {
    try {
      const res = await fetch('http://localhost:5000/api/channels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, type })
      });
      if (res.ok) {
        const newChannel = await res.json();
        setChannels(prev => [...prev, newChannel]);
        setActiveChannel(newChannel);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <>
      <div className="app-container hoot-style">
        <div className="server-list" aria-label="Servers">
          <button className="server-icon active">H</button>
          <button className="server-icon server-btn" onClick={() => setShowAddServer(true)}>+</button>
        </div>
        <div className="workspace glass-panel">
        <aside className="channel-sidebar">
          <header className="workspace-header">
            <span>Hoot Server</span>
            <button className="logout-btn" onClick={onLogout}>Logout</button>
          </header>
          <Sidebar
            channels={channels}
            activeChannel={activeChannel}
            voiceStates={voiceStates}
            onSelectChannel={setActiveChannel}
            onCreateChannel={handleCreateChannel}
          />
        </aside>

        <main className="chat-main">
          {activeChannel?.type === 'VOICE' ? (
            <VoiceRoom activeChannel={activeChannel} user={user} socket={socket} />
          ) : (
            <ChatArea activeChannel={activeChannel} user={user} socket={socket} />
          )}
        </main>
      </div>
    </div>

    {showAddServer && (
      <div className="glass-modal-overlay" onClick={() => setShowAddServer(false)}>
        <div className="glass-modal" onClick={e => e.stopPropagation()}>
          <h2>Create a Server</h2>
          <p>Your server is where you and your friends hang out. Make yours and start talking.</p>
          <input 
            autoFocus
            type="text" 
            placeholder="My Awesome Server" 
            value={newServerName}
            onChange={(e) => setNewServerName(e.target.value)}
            className="message-edit-input" 
            style={{ padding: '0.8rem 1rem', fontSize: '1.05rem', textAlign: 'center' }}
          />
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
            <button 
              className="logout-btn" 
              style={{ flex: 1, padding: '0.8rem' }}
              onClick={() => setShowAddServer(false)}
            >
              Cancel
            </button>
            <button 
              className="send-button" 
              style={{ flex: 1 }}
              onClick={() => {
                alert(`Setting up "${newServerName || 'New Server'}"...\nWait! Backend multi-server support is still under construction 🚧. Stay tuned for v2!`);
                setShowAddServer(false);
              }}
            >
              Create
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
}

function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return user ? <ChatApp user={user} onLogout={handleLogout} /> : <AuthPage onLogin={setUser} />;
}

export default App;
