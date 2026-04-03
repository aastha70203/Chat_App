import React, { useState } from 'react';

export default function Sidebar({ channels, activeChannel, voiceStates, onSelectChannel, onCreateChannel }) {
  const [showChannelModal, setShowChannelModal] = useState(false);
  const [channelType, setChannelType] = useState('TEXT');
  const [channelName, setChannelName] = useState('');

  const textChannels = channels.filter(c => c.type !== 'VOICE');
  const voiceChannels = channels.filter(c => c.type === 'VOICE');

  const openCreateModal = (type) => {
    setChannelType(type);
    setChannelName('');
    setShowChannelModal(true);
  };

  const handleCreateSubmit = () => {
    if (channelName.trim()) {
      onCreateChannel(channelName.trim(), channelType);
      setShowChannelModal(false);
    }
  };

  return (
    <>
      <section className="sidebar">
        <div className="channel-header">
          <span>Text Channels</span>
          <button className="add-channel" onClick={() => openCreateModal('TEXT')}>+</button>
        </div>

        <div className="channel-group">
          {textChannels.map(channel => (
            <button
              key={channel.id}
              onClick={() => onSelectChannel(channel)}
              className={`channel-item ${activeChannel?.id === channel.id ? 'active' : ''}`}
            >
              <span className="channel-icon">#</span> {channel.name}
            </button>
          ))}
          {textChannels.length === 0 && <p className="empty-state">No text channels</p>}
        </div>

        <div className="channel-header">
          <span>Voice Channels</span>
          <button className="add-channel" onClick={() => openCreateModal('VOICE')}>+</button>
        </div>

        <div className="channel-group voice-group">
          {voiceChannels.map(channel => (
            <div key={channel.id}>
              <button
                onClick={() => onSelectChannel(channel)}
                className={`channel-item ${activeChannel?.id === channel.id ? 'active' : ''}`}
                style={{ width: '100%', marginBottom: '4px' }}
              >
                <span className="channel-icon">🔊</span> {channel.name}
              </button>
              {voiceStates?.[channel.id] && voiceStates[channel.id].length > 0 && (
                <div className="voice-users-list" style={{ paddingLeft: '1.5rem', marginBottom: '8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {voiceStates[channel.id].map((u, i) => (
                    <div key={`${u.userId}-${i}`} style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      <div style={{ width: '20px', height: '20px', borderRadius: '50%', background: 'rgba(255,42,133,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ff2a85', fontSize: '10px', fontWeight: 'bold' }}>
                        {u.username.charAt(0).toUpperCase()}
                      </div>
                      {u.username}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
          {voiceChannels.length === 0 && <p className="empty-state">No voice channels</p>}
        </div>
      </section>

      {showChannelModal && (
        <div className="glass-modal-overlay" onClick={() => setShowChannelModal(false)}>
          <div className="glass-modal" onClick={e => e.stopPropagation()}>
            <h2>Create {channelType === 'TEXT' ? 'Text' : 'Voice'} Channel</h2>
            <p>Give your new channel a name to get started.</p>
            <input 
              autoFocus
              type="text" 
              placeholder="e.g., general" 
              value={channelName}
              onChange={(e) => setChannelName(e.target.value)}
              className="message-edit-input" 
              style={{ padding: '0.8rem 1rem', fontSize: '1.05rem', textAlign: 'center' }}
              onKeyDown={e => {
                if (e.key === 'Enter') handleCreateSubmit();
              }}
            />
            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
              <button 
                className="logout-btn" 
                style={{ flex: 1, padding: '0.8rem' }}
                onClick={() => setShowChannelModal(false)}
              >
                Cancel
              </button>
              <button 
                className="send-button" 
                style={{ flex: 1 }}
                onClick={handleCreateSubmit}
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
