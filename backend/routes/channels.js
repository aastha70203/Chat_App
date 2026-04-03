import express from 'express';
import { prisma } from '../server.js';

const router = express.Router();

// Get all channels
router.get('/', async (req, res) => {
  try {
    const channels = await prisma.channel.findMany({
      orderBy: { createdAt: 'asc' }
    });
    res.json(channels);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch channels' });
  }
});

// Create a new channel
router.post('/', async (req, res) => {
  try {
    const { name, type } = req.body;
    if (!name) return res.status(400).json({ error: 'Channel name is required' });

    const existing = await prisma.channel.findUnique({ where: { name } });
    if (existing) return res.status(400).json({ error: 'Channel already exists' });

    // Ensure type is 'TEXT' or 'VOICE', default to 'TEXT'
    const channelType = type === 'VOICE' ? 'VOICE' : 'TEXT';

    const channel = await prisma.channel.create({ data: { name, type: channelType } });
    res.status(201).json(channel);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create channel' });
  }
});

// Get messages for a channel
router.get('/:id/messages', async (req, res) => {
  try {
    const { id } = req.params;
    const messages = await prisma.message.findMany({
      where: { channelId: id },
      include: { user: { select: { id: true, username: true } } },
      orderBy: { createdAt: 'asc' }
    });
    res.json(messages);
  } catch (err) {
    console.error('Fetch messages error:', err);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

export default router;
