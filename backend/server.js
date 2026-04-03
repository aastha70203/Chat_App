import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import authRoutes from './routes/auth.js';
import channelRoutes from './routes/channels.js';

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

export const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/channels', channelRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Hoot Backend is running' });
});

// Keep track of voice room participants
const voiceRooms = {};

const broadcastVoiceStates = () => {
  const state = {};
  for (const [chId, usersObj] of Object.entries(voiceRooms)) {
    state[chId] = Object.values(usersObj).map(u => ({ userId: u.userId, username: u.username }));
  }
  io.emit('voice-states', state);
};

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  socket.on('get-voice-states', () => {
    const state = {};
    for (const [chId, usersObj] of Object.entries(voiceRooms)) {
      state[chId] = Object.values(usersObj).map(u => ({ userId: u.userId, username: u.username }));
    }
    socket.emit('voice-states', state);
  });

  socket.on('join-channel', (channelId) => {
    socket.join(channelId);
    console.log(`Socket ${socket.id} joined channel ${channelId}`);
  });

  socket.on('send-message', async (data) => {
    try {
      const savedMessage = await prisma.message.create({
        data: {
          content: data.content,
          channelId: data.channelId,
          userId: data.userId || null
        },
        include: {
          user: { select: { id: true, username: true } }
        }
      });
      io.to(data.channelId).emit('receive-message', savedMessage);
    } catch (err) {
      console.error('Error saving message via socket:', err);
    }
  });

  socket.on('delete-message', async ({ messageId, channelId }) => {
    try {
      await prisma.message.delete({
        where: { id: messageId }
      });
      io.to(channelId).emit('message-deleted', messageId);
    } catch (err) {
      console.error('Error deleting message:', err);
    }
  });

  socket.on('edit-message', async ({ messageId, newContent, channelId }) => {
    try {
      if (!newContent || newContent.trim() === '') return;
      await prisma.message.update({
        where: { id: messageId },
        data: { content: newContent }
      });
      io.to(channelId).emit('message-edited', { messageId, newContent });
    } catch (err) {
      console.error('Error editing message:', err);
    }
  });

  socket.on('report-message', ({ messageId, channelId }) => {
    console.log(`[REPORT] Message ${messageId} reported in channel ${channelId}`);
    // In a real app, save this to DB.
    socket.emit('message-reported', messageId); // acknowledge back to user
  });

  // --- Voice Channel WebRTC Signaling ---
  socket.on('join-voice', ({ channelId, userId, username }) => {
    socket.join(`voice-${channelId}`);
    
    if (!voiceRooms[channelId]) {
      voiceRooms[channelId] = {};
    }
    voiceRooms[channelId][socket.id] = { socketId: socket.id, userId, username };

    // Tell the new user about existing users
    const otherUsers = Object.values(voiceRooms[channelId]).filter(u => u.socketId !== socket.id);
    socket.emit('voice-users', otherUsers);

    // Tell existing users about the new user
    socket.to(`voice-${channelId}`).emit('user-joined-voice', { socketId: socket.id, userId, username });
    
    socket.voiceChannelId = channelId;
    broadcastVoiceStates();
  });

  socket.on('voice-signal', (data) => {
    // Relying signal to specific user
    io.to(data.target).emit('voice-signal', {
      sender: socket.id,
      signal: data.signal
    });
  });

  socket.on('leave-voice', () => {
    const channelId = socket.voiceChannelId;
    if (channelId && voiceRooms[channelId]) {
      delete voiceRooms[channelId][socket.id];
      socket.to(`voice-${channelId}`).emit('user-left-voice', socket.id);
      socket.leave(`voice-${channelId}`);
      socket.voiceChannelId = null;
      broadcastVoiceStates();
    }
  });

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
    const channelId = socket.voiceChannelId;
    if (channelId && voiceRooms[channelId]) {
      delete voiceRooms[channelId][socket.id];
      socket.to(`voice-${channelId}`).emit('user-left-voice', socket.id);
      broadcastVoiceStates();
    }
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
