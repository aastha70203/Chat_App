import React, { useState, useEffect, useRef } from 'react';

// STUN servers for WebRTC
const configuration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
};

export default function VoiceRoom({ activeChannel, user, socket }) {
  const [peers, setPeers] = useState([]); // [{ socketId, username, stream }]
  const [localStream, setLocalStream] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  
  const localStreamRef = useRef(null);
  const peersRef = useRef({}); // Mapping socketId -> RTCPeerConnection

  // Automatically connect when we mount or switch to a new channel
  useEffect(() => {
    setIsConnected(true);
  }, [activeChannel?.id]);

  useEffect(() => {
    if (!activeChannel || activeChannel.type !== 'VOICE') return;
    if (!isConnected) return;

    let stream = null;

    const initVoice = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        setLocalStream(stream);
        localStreamRef.current = stream;

        // Tell server we joined
        socket.emit('join-voice', { channelId: activeChannel.id, userId: user.id, username: user.username });
      } catch (err) {
        console.error('Error accessing microphone:', err);
        alert('Microphone access is required for voice channels.');
      }
    };

    initVoice();

    // SOCKET LISTENERS

    // 1. When we join, server gives us list of existing users
    const handleVoiceUsers = (existingUsers) => {
      existingUsers.forEach(u => {
        const pc = createPeerConnection(u.socketId, u.username, true);
        peersRef.current[u.socketId] = pc;
      });
    };

    // 2. When a new user joins, server tells us
    const handleUserJoinedVoice = (newUser) => {
      const pc = createPeerConnection(newUser.socketId, newUser.username, false);
      peersRef.current[newUser.socketId] = pc;
      setPeers(prev => {
        if (prev.find(p => p.socketId === newUser.socketId)) return prev;
        return [...prev, { socketId: newUser.socketId, username: newUser.username, stream: null }];
      });
    };

    // 3. Receive signals (Offer, Answer, ICE Candidates)
    const handleVoiceSignal = async (data) => {
      const { sender, signal } = data;
      const pc = peersRef.current[sender];
      if (!pc) return;

      if (signal.type === 'offer') {
        await pc.setRemoteDescription(new RTCSessionDescription(signal));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('voice-signal', { target: sender, signal: pc.localDescription });
      } else if (signal.type === 'answer') {
        await pc.setRemoteDescription(new RTCSessionDescription(signal));
      } else if (signal.candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(signal));
      }
    };

    // 4. When a user leaves
    const handleUserLeftVoice = (socketId) => {
      if (peersRef.current[socketId]) {
        peersRef.current[socketId].close();
        delete peersRef.current[socketId];
      }
      setPeers(prev => prev.filter(p => p.socketId !== socketId));
    };

    socket.on('voice-users', handleVoiceUsers);
    socket.on('user-joined-voice', handleUserJoinedVoice);
    socket.on('voice-signal', handleVoiceSignal);
    socket.on('user-left-voice', handleUserLeftVoice);

    return () => {
      socket.off('voice-users', handleVoiceUsers);
      socket.off('user-joined-voice', handleUserJoinedVoice);
      socket.off('voice-signal', handleVoiceSignal);
      socket.off('user-left-voice', handleUserLeftVoice);
      
      socket.emit('leave-voice');
      
      // Cleanup WebRTC and stopping tracks
      Object.values(peersRef.current).forEach(pc => pc.close());
      peersRef.current = {};
      
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
      }
      setLocalStream(null);
      setPeers([]);
    };
  }, [activeChannel, socket, user, isConnected]);

  const createPeerConnection = (targetSocketId, targetUsername, isInitiator) => {
    const pc = new RTCPeerConnection(configuration);

    // Add local tracks to the connection
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => {
        pc.addTrack(track, localStreamRef.current);
      });
    }

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('voice-signal', { target: targetSocketId, signal: event.candidate });
      }
    };

    pc.ontrack = (event) => {
      setPeers(prev => {
        const existing = prev.find(p => p.socketId === targetSocketId);
        if (existing) {
          return prev.map(p => p.socketId === targetSocketId ? { ...p, stream: event.streams[0] } : p);
        }
        return [...prev, { socketId: targetSocketId, username: targetUsername, stream: event.streams[0] }];
      });
    };

    if (isInitiator) {
      pc.createOffer().then(offer => {
        return pc.setLocalDescription(offer);
      }).then(() => {
        socket.emit('voice-signal', { target: targetSocketId, signal: pc.localDescription });
      }).catch(console.error);
    }

    return pc;
  };

  return (
    <div className="voice-room">
      <div className="voice-header" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem' }}>
        <h2 style={{ marginBottom: 0 }}>
          <span className="voice-icon">🔊</span> {activeChannel.name}
        </h2>
        {isConnected ? (
          <button onClick={() => setIsConnected(false)} className="logout-btn" style={{ padding: '0.4rem 1rem' }}>
            Disconnect
          </button>
        ) : (
          <button onClick={() => setIsConnected(true)} className="send-button" style={{ padding: '0.4rem 1rem' }}>
            Connect
          </button>
        )}
      </div>

      {!isConnected ? (
        <div className="voice-empty" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <h3>You are disconnected</h3>
          <p>Click Connect to start talking and listening.</p>
        </div>
      ) : (
        <div className="voice-grid">
          <div className="voice-member">
            <div className="voice-avatar local-avatar">{user.username.charAt(0).toUpperCase()}</div>
            <p className="voice-name">{user.username} (You)</p>
            {localStream && <span className="voice-status">Mic Active</span>}
          </div>

          {peers.map(peer => (
            <div key={peer.socketId} className="voice-member">
              <div className="voice-avatar">{peer.username?.charAt(0).toUpperCase() || '?'}</div>
              <p className="voice-name">{peer.username || 'Connecting...'}</p>
              <AudioPlayer key={peer.socketId} stream={peer.stream} />
            </div>
          ))}

          {peers.length === 0 && (
            <div className="voice-empty">
              <p>You are the only one here.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Separate component to handle stream attachment safely
function AudioPlayer({ stream }) {
  const audioRef = useRef(null);
  useEffect(() => {
    if (audioRef.current && stream) {
      audioRef.current.srcObject = stream;
    }
  }, [stream]);
  return <audio ref={audioRef} autoPlay playsInline />;
}
