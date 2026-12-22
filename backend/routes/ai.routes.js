import express from 'express';
import { query, dbType } from '../database/db.js';
import { verifyToken, optionalAuth } from '../middleware/auth.js';
import { GoogleGenAI } from '@google/genai';

const router = express.Router();

// Helper to generate intelligent AI learning responses based on mode

async function generateAIResponse(mode, message) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY belum diatur di file .env');
  }

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
  });

  const modeInstructions = {
    grammar: 'Kamu adalah tutor grammar bahasa Inggris. Periksa kalimat pengguna, berikan koreksi, jelaskan kesalahan, dan berikan contoh yang benar.',
    vocab: 'Kamu adalah tutor vocabulary bahasa Inggris. Jelaskan arti kata, sinonim, contoh kalimat, dan cara penggunaannya.',
    translator: 'Kamu adalah penerjemah bahasa Inggris dan Indonesia. Terjemahkan secara natural dan jelaskan kosakata penting.',
    speaking: 'Kamu adalah pelatih speaking bahasa Inggris. Bantu pengguna berlatih percakapan, susun jawaban dengan metode PREP, dan berikan tips pengucapan.',
    general: 'Kamu adalah Mashira, asisten belajar bahasa Inggris di Mahir Speaking. Jawab pertanyaan dengan ramah, jelas, dan bantu pengguna meningkatkan kemampuan bahasa Inggris.'
  };

  const instruction =
    modeInstructions[mode] || modeInstructions.general;


let response;
let attempts = 0;
const maxAttempts = 3;

while (attempts < maxAttempts) {
  try {
    response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: message,
      config: {
        systemInstruction: instruction
      }
    });

    break;
  } catch (error) {
    attempts++;

    if (error.status === 503 && attempts < maxAttempts) {
      console.log(
        `Gemini sedang sibuk. Mencoba kembali (${attempts}/${maxAttempts - 1})...`
      );

      await new Promise(resolve =>
        setTimeout(resolve, attempts * 2000)
      );
    } else {
      throw error;
    }
  }
}

const answer = response.text;



  if (!answer || !answer.trim()) {
    throw new Error('Gemini tidak memberikan jawaban.');
  }

  return answer.trim();
}


// Send Message to AI Chat
router.post('/chat', optionalAuth, async (req, res) => {
  try {
    const userId = req.user?.id || null;
    const { message, mode } = req.body;

    if (!message) {
      return res.status(400).json({ success: false, message: 'Message cannot be empty.' });
    }


// Check user's package and usage limits
let userPkg = null;
let dailyLimit = 10;

if (userId) {
  const userResult = await query(
    `SELECT u.id, u.package_id, p.ai_daily_limit, p.name as package_name
     FROM users u
     JOIN packages p ON u.package_id = p.id
     WHERE u.id = ?`,
    [userId]
  );

  userPkg = userResult[0];
  dailyLimit = userPkg ? userPkg.ai_daily_limit : 10;
}


   


// Check today's message count for logged-in users
if (userId && dailyLimit !== -1) {
  const todayCountResult = dbType === 'postgres'
    ? await query(
        `SELECT COUNT(*) as count FROM ai_chats
         WHERE user_id = ? AND role = 'user'
         AND created_at::date = CURRENT_DATE`,
        [userId]
      )
    : await query(
        `SELECT COUNT(*) as count FROM ai_chats
         WHERE user_id = ? AND role = 'user'
         AND DATE(created_at) = DATE('now')`,
        [userId]
      );

  const todayCount = Number(todayCountResult[0]?.count || 0);

  if (todayCount >= dailyLimit) {
    return res.status(429).json({
      success: false,
      isLimitReached: true,
      message: `Daily AI Chat limit reached (${dailyLimit}/${dailyLimit} messages for ${userPkg.package_name} Plan). Please upgrade to Premium for UNLIMITED AI Speaking practice!`,
      package_name: userPkg.package_name
    });
  }
}


 // Save user message only if logged in
if (userId) {
  await query(
    `INSERT INTO ai_chats (user_id, role, mode, content) VALUES (?, 'user', ?, ?)`,
    [userId, mode || 'general', message]
  );
}

    // Generate AI response
    const aiContent = await generateAIResponse(mode || 'general', message);

// Save assistant message only if logged in
let botResult = null;

if (userId) {
  botResult = await query(
    `INSERT INTO ai_chats (user_id, role, mode, content) VALUES (?, 'assistant', ?, ?)`,
    [userId, mode || 'general', aiContent]
  );
}

    return res.json({
      success: true,
      userMessage: { role: 'user', content: message, mode },
      aiMessage: {
      id: botResult?.lastID || null,
      role: 'assistant',
      content: aiContent,
      mode
  }
    });
  } catch (err) {
    console.error('AI Chat Error:', err);
    return res.status(500).json({ success: false, message: 'AI Chat service error.' });
  }
});

// Get AI Chat History for user
router.get('/history', verifyToken, async (req, res) => {
  try {
    const history = await query(
      `SELECT id, role, mode, content, created_at FROM ai_chats WHERE user_id = ? ORDER BY id ASC`,
      [req.user.id]
    );
    return res.json({ success: true, history });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to fetch AI chat history.' });
  }
});

// Clear AI Chat History
router.delete('/history', verifyToken, async (req, res) => {
  try {
    await query(`DELETE FROM ai_chats WHERE user_id = ?`, [req.user.id]);
    return res.json({ success: true, message: 'Chat history cleared successfully.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to clear history.' });
  }
});

export default router;
