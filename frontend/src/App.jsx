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
    <div className="app-container hoot-style">
      <div className="server-list" aria-label="Servers">
        <button className="server-icon">H</button>
        <button className="server-icon">+</button>
      </div>
      <div className="workspace">
        <aside className="channel-sidebar">
          <header className="workspace-header">
            <span>Hoot Server</span>
            <button className="logout-btn" onClick={onLogout}>Logout</button>
          </header>
          <Sidebar
            channels={channels}
            activeChannel={activeChannel}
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
