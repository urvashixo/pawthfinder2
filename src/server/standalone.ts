// Load environment variables
import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import path from 'path';
import { createApp } from './app';

// Create Express app
const app = createApp();

// Serve static files from webroot
app.use(express.static(path.join(__dirname, '../../webroot')));

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🐾 Pawthfinder server running on port ${PORT}`);
  console.log(`🎮 Game available at: http://localhost:${PORT}/game.html`);
  console.log(`🔧 API available at: http://localhost:${PORT}/api`);
});