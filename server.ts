import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { YoutubeTranscript } from 'youtube-transcript';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json());

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// API to analyze video
app.post('/api/analyze', async (req, res) => {
  const { url } = req.body;
  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }

  try {
    // Extract video ID
    const videoId = url.split('v=')[1]?.split('&')[0] || url.split('be/')[1]?.split('?')[0];
    if (!videoId) {
      return res.status(400).json({ error: 'Invalid YouTube URL' });
    }

    // Get transcript
    console.log(`Getting transcript for ${videoId}...`);
    const transcriptLines = await YoutubeTranscript.fetchTranscript(videoId);
    const fullTranscript = transcriptLines.map(line => line.text).join(' ');

    // Extract 5 claims using Gemini
    console.log('Extracting claims with Gemini...');
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `
      Analyze the following transcript of a video and identify the 5 most relevant factual claims or affirmations.
      Each claim should be a clear, standalone statement of fact.
      Return the results in a JSON format: { "claims": [ { "claim": "string" } ] }
      
      Transcript:
      ${fullTranscript.slice(0, 30000)} // Truncate if too long
    `;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    const jsonString = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
    const { claims } = JSON.parse(jsonString);

    res.json({ claims });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to analyze video. Transcripts might be disabled for this video.' });
  }
});

// API to verify a claim
app.post('/api/verify', async (req, res) => {
  const { claim } = req.body;
  const SERPER_API_KEY = process.env.SERPER_API_KEY;

  if (!SERPER_API_KEY) {
    // Fallback: Inform user to provide key
    return res.json({
      status: 'Indeterminado',
      explanation: 'Serper.dev API key is missing in .env. Please provide it to enable real-time search verification.',
      source: '#'
    });
  }

  try {
    console.log(`Verifying claim: ${claim}`);
    
    // Search using Serper
    const searchResponse = await axios.post('https://google.serper.dev/search', {
      q: claim,
      gl: 'br', // Use Brazil for Portuguese queries
      hl: 'pt-br'
    }, {
      headers: {
        'X-API-KEY': SERPER_API_KEY,
        'Content-Type': 'application/json'
      }
    });

    const searchData = searchResponse.data;
    const snippets = searchData.organic?.slice(0, 3).map((item: any) => `${item.title}: ${item.snippet}`).join('\n') || '';
    const firstSource = searchData.organic?.[0]?.link || '#';

    // Verify veracity using Gemini with search results
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const verifyPrompt = `
      Analyze the following factual claim and the provided search results snippets.
      Determine the veracity of the claim.
      
      Claim: "${claim}"
      
      Search Snippets:
      ${snippets}
      
      Return a JSON format:
      {
        "status": "Verdade" | "Falso" | "Indeterminado",
        "explanation": "Short explanation in Portuguese",
        "source": "URL link"
      }
      
      Use the most reliable source from the snippets for the link.
    `;

    const result = await model.generateContent(verifyPrompt);
    const responseText = result.response.text();
    const jsonString = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
    const verification = JSON.parse(jsonString);
    
    if (verification.source === 'URL link') verification.source = firstSource;

    res.json(verification);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to verify claim' });
  }
});

// Vite middleware for development
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer();
