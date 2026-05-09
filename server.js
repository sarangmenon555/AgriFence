require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3.2';

app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ── Ollama proxy ──
app.post('/api/chat', async (req, res) => {
  try {
    const { messages } = req.body;

    const ollamaRes = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        messages,
        stream: false,
        options: { temperature: 0.3 }
      })
    });

    if (!ollamaRes.ok) {
      const text = await ollamaRes.text();
      return res.status(ollamaRes.status).json({ error: text || 'Ollama error' });
    }

    const data = await ollamaRes.json();
    res.json({ text: data.message?.content || '' });

  } catch (err) {
    console.error('Proxy error:', err.message);
    res.status(500).json({ error: 'Could not reach Ollama. Is it running? Start it with: ollama serve' });
  }
});

// ── Health check ──
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'AgriFence is running' });
});

// ── Catch-all → serve index.html ──
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\nAgriFence running at http://localhost:${PORT}`);
  console.log(`   Ollama model : ${OLLAMA_MODEL}`);
  console.log(`   Ollama URL   : ${OLLAMA_URL}\n`);
});