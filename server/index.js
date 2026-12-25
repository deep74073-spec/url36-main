import express from 'express';
import helmet from 'helmet';
import multer from 'multer';
import cors from 'cors';
import dotenv from 'dotenv';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(__dirname, '../dist');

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
const SITE_URL = 'https://url36.com';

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

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
}

function cleanSeoText(value = '') {
  return String(value)
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/^\s*\d{8,}\s*[-–:|]?\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isUsefulSeoText(value) {
  const text = cleanSeoText(value);
  return Boolean(
    text &&
    !/^\d{8,}$/.test(text) &&
    !/मजेदार हिंदी Meme और हँसी का तड़का/i.test(text)
  );
}

function makeSeoTitle(meme) {
  const candidates = [
    meme.caption,
    meme.title,
    ...(Array.isArray(meme.keywords) ? meme.keywords : []),
    ...(Array.isArray(meme.tags) ? meme.tags : [])
  ];

  const useful = candidates.find(isUsefulSeoText);
  return useful ? cleanSeoText(useful).slice(0, 90) : 'Funny Hindi Animal Meme';
}

function makeDescription(meme) {
  const candidates = [
    meme.caption,
    meme.title,
    ...(Array.isArray(meme.keywords) ? meme.keywords : []),
    ...(Array.isArray(meme.tags) ? meme.tags : [])
  ];

  const useful = candidates.find(isUsefulSeoText);
  const detail = useful
    ? cleanSeoText(useful)
    : 'मजेदार हिंदी Animal Memes और Funny Comedy का आनंद लें';

  return `${detail} | URL36 पर और मजेदार Memes देखें।`.slice(0, 160);
}

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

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

/* Google sitemap: automatically includes uploaded memes */
app.get('/sitemap.xml', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('memes')
      .select('slug,id,created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;

    const urls = [
      `<url><loc>${SITE_URL}/</loc></url>`,
      ...(data || []).map(meme => {
        const slug = meme.slug || meme.id;
        const lastmod = meme.created_at
          ? `<lastmod>${new Date(meme.created_at).toISOString()}</lastmod>`
          : '';

        return `<url><loc>${SITE_URL}/meme/${encodeURIComponent(slug)}</loc>${lastmod}</url>`;
      })
    ];

    res.type('application/xml');
    res.set('Cache-Control', 'public, max-age=300');
    res.send(
      '<?xml version="1.0" encoding="UTF-8"?>' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      urls.join('') +
      '</urlset>'
    );
  } catch (error) {
    console.error('Sitemap error:', error.message);
    res.status(500).type('text').send('Sitemap temporarily unavailable');
  }
});

/* Search engine crawler instructions */
app.get('/robots.txt', (req, res) => {
  res.type('text/plain');
  res.send(
    'User-agent: *\n' +
    'Allow: /\n' +
    'Disallow: /api/\n' +
    'Sitemap: https://url36.com/sitemap.xml\n'
  );
});

/* Server-rendered HTML for every individual meme */
app.get('/meme/:slug', async (req, res, next) => {
  try {
    const slug = req.params.slug;

    let { data: meme, error } = await supabase
      .from('memes')
      .select('id,title,caption,image_url,slug,keywords,tags,created_at')
      .eq('slug', slug)
      .maybeSingle();

    if (error) throw error;

    // Older memes may not have a slug.
    if (!meme && /^\d+$/.test(slug)) {
      const result = await supabase
        .from('memes')
        .select('id,title,caption,image_url,slug,keywords,tags,created_at')
        .eq('id', Number(slug))
        .maybeSingle();

      if (result.error) throw result.error;
      meme = result.data;
    }

    if (!meme) {
      return res.status(404).send(
        '<!doctype html><html lang="hi"><head><meta charset="UTF-8">' +
        '<title>Meme नहीं मिला | URL36</title></head>' +
        '<body><h1>यह Meme नहीं मिला</h1><a href="/">URL36 Home</a></body></html>'
      );
    }

    const seoMemeTitle = makeSeoTitle(meme);
    const title = `${seoMemeTitle} | Funny Hindi Meme | URL36`;
    const description = makeDescription(meme);
    const url = `${SITE_URL}/meme/${encodeURIComponent(meme.slug || meme.id)}`;
    const image = meme.image_url || '';
    const safeTitle = escapeHtml(title);
    const safeDescription = escapeHtml(description);
    const safeUrl = escapeHtml(url);
    const safeImage = escapeHtml(image);
    const safeMemeTitle = escapeHtml(seoMemeTitle);
    const safeCaption = escapeHtml(description);

    const structuredData = {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: title,
      description,
      url,
      primaryImageOfPage: {
        '@type': 'ImageObject',
        contentUrl: image
      }
    };

    const template = await fs.readFile(path.join(DIST, 'index.html'), 'utf8');

    const seoHead = `
      <title>${safeTitle}</title>
      <meta name="description" content="${safeDescription}">
      <meta name="robots" content="index, follow, max-image-preview:large">
      <link rel="canonical" href="${safeUrl}">
      <meta property="og:type" content="website">
      <meta property="og:title" content="${safeTitle}">
      <meta property="og:description" content="${safeDescription}">
      <meta property="og:url" content="${safeUrl}">
      <meta property="og:image" content="${safeImage}">
      <meta name="twitter:card" content="summary_large_image">
      <meta name="twitter:title" content="${safeTitle}">
      <meta name="twitter:description" content="${safeDescription}">
      <meta name="twitter:image" content="${safeImage}">
      <script type="application/ld+json">${JSON.stringify(structuredData).replace(/</g, '\\u003c')}</script>
    `;

    const html = template
      .replace(/<title>[\s\S]*?<\/title>/i, '')
      .replace(/<meta name="description"[^>]*>/i, '')
      .replace(/<link rel="canonical"[^>]*>/i, '')
      .replace(/<meta property="og:[^"]+"[^>]*>/gi, '')
      .replace(/<meta name="twitter:[^"]+"[^>]*>/gi, '')
      .replace('</head>', `${seoHead}</head>`)
      .replace(
        '<div id="root"></div>',
        `<div id="root">
          <main>
            <article>
              <h1>${safeMemeTitle}</h1>
              <p>${safeCaption}</p>
              <img src="${safeImage}" alt="${safeMemeTitle}" style="max-width:100%;height:auto">
              <p><a href="/">और Memes देखें - URL36</a></p>
            </article>
          </main>
        </div>`
      );

    res.set('Cache-Control', 'public, max-age=60');
    res.status(200).type('html').send(html);
  } catch (error) {
    console.error('Meme SEO page error:', error.message);
    next(error);
  }
});

app.post(
  '/api/admin/memes',
  checkAdmin,
  upload.single('image'),
  async (req, res) => {
    let uploadPhase = 'validate image';
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'Meme image जरूरी है।' });
      }

      const originalName = path.parse(req.file.originalname).name;
      const title = String(req.body.title || originalName || 'New Meme').trim();

      const caption = String(
        req.body.caption || `😂 ${title} - मजेदार हिंदी Meme और हँसी का तड़का!`
      ).trim();

      const autoKeywords = splitList(
        `${title},${caption}`.replace(/[.!?।😂-]/g, ',')
      );

      const allKeywords = [
        ...new Set([...autoKeywords, ...splitList(req.body.keywords)])
      ].slice(0, 50);

      const tags = splitList(req.body.tags).slice(0, 20);

      const ext = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
        'image/gif': 'gif'
      }[req.file.mimetype];

      const filePath = `${Date.now()}-${crypto.randomUUID()}.${ext}`;

      uploadPhase = 'Supabase Storage upload';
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

      const slug = `${makeSlug(title)}-${Date.now().toString(36)}`;

      uploadPhase = 'Supabase Database insert';

      const memeRecord = {
        title,
        caption,
        image_url: publicData.publicUrl,
        storage_path: filePath,
        slug,
        keywords: allKeywords,
        tags
      };

      console.log('Meme insert payload check:', {
        isObject: typeof memeRecord === 'object',
        jsonValid: Boolean(JSON.parse(JSON.stringify(memeRecord))),
        fields: Object.keys(memeRecord),
        titleLength: title.length,
        keywordsCount: allKeywords.length,
        tagsCount: tags.length
      });

      const { data, error } = await supabase
        .from('memes')
        .insert(memeRecord)
        .select()
        .single();

      if (error) {
        await supabase.storage.from(BUCKET).remove([filePath]);
        throw error;
      }

      res.status(201).json(data);
    } catch (error) {
      console.error('Meme upload error phase:', uploadPhase);
      console.error('Meme upload error details:', {
        name: error.name,
        message: error.message,
        status: error.status,
        code: error.code,
        details: error.details,
        hint: error.hint
      });
      res.status(500).json({
        error: 'Upload नहीं हो पाया। Server settings जाँचें।'
      });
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

app.use(express.static(DIST));

app.get('/{*splat}', (req, res) => {
  res.sendFile(path.join(DIST, 'index.html'));
});

app.use((err, req, res, next) => {
  console.error('Server error:', err.message);
  res.status(400).json({ error: err.message || 'Request गलत है' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`URL36 Meme Website running on port ${PORT}`);
});
