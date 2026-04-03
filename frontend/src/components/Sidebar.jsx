import React from 'react';

export default function Sidebar({ channels, activeChannel, onSelectChannel, onCreateChannel }) {
  const textChannels = channels.filter(c => c.type !== 'VOICE');
  const voiceChannels = channels.filter(c => c.type === 'VOICE');

  const handleCreate = (type) => {
    const name = prompt(`Enter new ${type.toLowerCase()} channel name:`);
    if (name) onCreateChannel(name, type);
  };

  return (
    <section className="sidebar">
      <div className="channel-header">
        <span>Text Channels</span>
        <button className="add-channel" onClick={() => handleCreate('TEXT')}>+</button>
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
        <button className="add-channel" onClick={() => handleCreate('VOICE')}>+</button>
      </div>

      <div className="channel-group voice-group">
        {voiceChannels.map(channel => (
          <button
            key={channel.id}
            onClick={() => onSelectChannel(channel)}
            className={`channel-item ${activeChannel?.id === channel.id ? 'active' : ''}`}
          >
            <span className="channel-icon">🔊</span> {channel.name}
          </button>
        ))}
        {voiceChannels.length === 0 && <p className="empty-state">No voice channels</p>}
      </div>
    </section>
  );
}
