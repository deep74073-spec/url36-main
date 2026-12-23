import express from 'express';
import helmet from 'helmet';
import multer from 'multer';
import cors from 'cors';
import dotenv from 'dotenv';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const required = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'ADMIN_ACCESS_CODE'];
const missing = required.filter(key => !process.env[key]);

if (missing.length) {
  console.error('Missing environment variables:', missing.join(', '));
  process.exit(1);
}

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const BUCKET = process.env.SUPABASE_BUCKET || 'memes';

app.use(helmet({ contentSecurityPolicy: false }));

const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Not allowed by CORS'));
  }
}));

app.use(express.json({ limit: '100kb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    cb(
      allowed.includes(file.mimetype)
        ? null
        : new Error('Only JPG, PNG, WEBP and GIF images are allowed'),
      allowed.includes(file.mimetype)
    );
  }
});

function checkAdmin(req, res, next) {
  const supplied = Buffer.from(req.get('x-admin-code') || '');
  const expected = Buffer.from(process.env.ADMIN_ACCESS_CODE);

  if (
    supplied.length !== expected.length ||
    !crypto.timingSafeEqual(supplied, expected)
  ) {
    return res.status(401).json({ error: 'गलत Admin Access Code' });
  }

  next();
}

function makeSlug(value) {
  return value.toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 70) || 'meme';
}

function splitList(value) {
  return [...new Set(
    String(value || '')
      .split(',')
      .map(item => item.trim())
      .filter(Boolean)
      .slice(0, 30)
  )];
}

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.get('/api/memes', async (req, res) => {
  const { data, error } = await supabase
    .from('memes')
    .select('id,title,caption,image_url,slug,likes,keywords,tags,created_at')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Memes load error:', error.message);
    return res.status(500).json({ error: 'Memes load नहीं हो पाए' });
  }

  res.json(data || []);
});

app.post(
  '/api/admin/memes',
  checkAdmin,
  upload.single('image'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'Meme image जरूरी है।' });
      }

      const originalName = path.parse(req.file.originalname).name;
      const title = String(req.body.title || originalName || 'New Meme').trim();
      const caption = String(req.body.caption || '').trim();
      const keywords = splitList(req.body.keywords);
      const tags = splitList(req.body.tags);

      const ext = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
        'image/gif': 'gif'
      }[req.file.mimetype];

      const filePath = `${Date.now()}-${crypto.randomUUID()}.${ext}`;

      const { error: storageError } = await supabase.storage
        .from(BUCKET)
        .upload(filePath, req.file.buffer, {
          contentType: req.file.mimetype,
          upsert: false
        });

      if (storageError) throw storageError;

      const { data: publicData } = supabase.storage
        .from(BUCKET)
        .getPublicUrl(filePath);

      const autoKeywords = splitList(
        `${title},${caption}`.replace(/[.!?।]/g, ',')
      );

      const allKeywords = [...new Set([...keywords, ...autoKeywords])].slice(0, 50);
      const slug = `${makeSlug(title)}-${Date.now().toString(36)}`;

      const { data, error } = await supabase
        .from('memes')
        .insert({
          title,
          caption,
          image_url: publicData.publicUrl,
          storage_path: filePath,
          slug,
          keywords: allKeywords,
          tags
        })
        .select()
        .single();

      if (error) {
        await supabase.storage.from(BUCKET).remove([filePath]);
        throw error;
      }

      res.status(201).json(data);
    } catch (error) {
      console.error('Meme upload error:', error.message);
      res.status(500).json({ error: 'Upload नहीं हो पाया। Server settings जाँचें।' });
    }
  }
);

app.delete('/api/admin/memes/:id', checkAdmin, async (req, res) => {
  const { data: meme, error: findError } = await supabase
    .from('memes')
    .select('id,storage_path')
    .eq('id', req.params.id)
    .single();

  if (findError || !meme) {
    return res.status(404).json({ error: 'Meme नहीं मिला' });
  }

  const { error: deleteError } = await supabase
    .from('memes')
    .delete()
    .eq('id', meme.id);

  if (deleteError) {
    return res.status(500).json({ error: 'Meme delete नहीं हुआ' });
  }

  if (meme.storage_path) {
    await supabase.storage.from(BUCKET).remove([meme.storage_path]);
  }

  res.json({ ok: true });
});

app.use(express.static(path.join(__dirname, '../dist')));

app.get('/{*splat}', (req, res) => {
  res.sendFile(path.join(__dirname, '../dist/index.html'));
});

app.use((err, req, res, next) => {
  console.error('Server error:', err.message);
  res.status(400).json({ error: err.message || 'Request गलत है' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`URL36 Meme Website running on port ${PORT}`);
});
