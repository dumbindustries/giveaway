const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize SQLite database
const db = new sqlite3.Database('./giveaway.db', (err) => {
  if (err) {
    console.error('Error opening database:', err);
  } else {
    console.log('Database connected');
    
    // Create tables if they don't exist
    db.run(`CREATE TABLE IF NOT EXISTS entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL,
      email TEXT NOT NULL,
      timestamp TEXT NOT NULL
    )`);
    
    db.run(`CREATE TABLE IF NOT EXISTS winners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entry_id INTEGER NOT NULL,
      username TEXT NOT NULL,
      email TEXT NOT NULL,
      won_at TEXT NOT NULL,
      FOREIGN KEY (entry_id) REFERENCES entries (id)
    )`);
  }
});

// API Routes

// Submit an entry
app.post('/api/entries', (req, res) => {
  const { username, email } = req.body;
  
  if (!username || !email) {
    return res.status(400).json({ error: 'Username and email are required' });
  }
  
  const timestamp = new Date().toISOString();
  
  db.run(
    'INSERT INTO entries (username, email, timestamp) VALUES (?, ?, ?)',
    [username, email, timestamp],
    function(err) {
      if (err) {
        console.error('Error inserting entry:', err);
        return res.status(500).json({ error: 'Failed to save entry' });
      }
      
      res.json({
        id: this.lastID,
        username,
        email,
        timestamp
      });
    }
  );
});

// Get all entries
app.get('/api/entries', (req, res) => {
  db.all('SELECT * FROM entries ORDER BY timestamp DESC', [], (err, rows) => {
    if (err) {
      console.error('Error fetching entries:', err);
      return res.status(500).json({ error: 'Failed to fetch entries' });
    }
    res.json(rows);
  });
});

// Get all winners
app.get('/api/winners', (req, res) => {
  db.all('SELECT * FROM winners ORDER BY won_at DESC', [], (err, rows) => {
    if (err) {
      console.error('Error fetching winners:', err);
      return res.status(500).json({ error: 'Failed to fetch winners' });
    }
    res.json(rows);
  });
});

// Add a winner
app.post('/api/winners', (req, res) => {
  const { entry_id, username, email } = req.body;
  
  if (!entry_id || !username || !email) {
    return res.status(400).json({ error: 'Entry ID, username, and email are required' });
  }
  
  const won_at = new Date().toISOString();
  
  db.run(
    'INSERT INTO winners (entry_id, username, email, won_at) VALUES (?, ?, ?, ?)',
    [entry_id, username, email, won_at],
    function(err) {
      if (err) {
        console.error('Error inserting winner:', err);
        return res.status(500).json({ error: 'Failed to save winner' });
      }
      
      res.json({
        id: this.lastID,
        entry_id,
        username,
        email,
        won_at
      });
    }
  );
});

// Clear all entries and winners
app.delete('/api/entries', (req, res) => {
  db.serialize(() => {
    db.run('DELETE FROM winners', (err) => {
      if (err) {
        console.error('Error clearing winners:', err);
        return res.status(500).json({ error: 'Failed to clear winners' });
      }
    });
    
    db.run('DELETE FROM entries', (err) => {
      if (err) {
        console.error('Error clearing entries:', err);
        return res.status(500).json({ error: 'Failed to clear entries' });
      }
      
      res.json({ message: 'All entries and winners cleared' });
    });
  });
});

// Reset winners only
app.delete('/api/winners', (req, res) => {
  db.run('DELETE FROM winners', (err) => {
    if (err) {
      console.error('Error clearing winners:', err);
      return res.status(500).json({ error: 'Failed to clear winners' });
    }
    
    res.json({ message: 'Winners cleared' });
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Access at: http://localhost:${PORT}`);
});
