import { Router } from 'express';
import { pool } from '../db/pool.js';

const router = Router();
const AMAZON_TAG = process.env.AMAZON_ASSOCIATE_TAG || 'shivazon09-21';

function addAffiliateTag(rawUrl) {
  try {
    const url = new URL(rawUrl);
    const allowedHosts = [
      'amazon.in',
      'www.amazon.in',
      'amazon.com',
      'www.amazon.com'
    ];

    if (!allowedHosts.includes(url.hostname.toLowerCase())) {
      return null;
    }

    url.searchParams.set('tag', AMAZON_TAG);
    return url.toString();
  } catch {
    return null;
  }
}


function buildAutomaticAmazonSearch(problem) {
  const text = typeof problem === 'string'
    ? problem
    : `${problem.title || ''} ${problem.summary || ''} ${problem.category || ''}`;

  const productRules = [
    { pattern: /wi.?fi|router|internet|network|इंटरनेट|नेटवर्क|वाई.?फाई|वाइ.?फाइ|राउटर/i, query: 'WiFi router range extender network adapter' },
    { pattern: /anniversary|gift|present|birthday|wedding/i, query: `${text} gifts` },
    { pattern: /laptop|computer|pc|keyboard|mouse|monitor/i, query: 'computer laptop accessories' },
    { pattern: /phone|mobile|smartphone|android|iphone/i, query: 'mobile phone accessories' },
    { pattern: /printer|printing|ink cartridge/i, query: 'printer ink cartridge accessories' },
    { pattern: /charging|charger|battery|power bank/i, query: 'mobile charger battery power bank' },
    { pattern: /headphone|earphone|speaker|microphone|audio/i, query: 'headphones speakers audio accessories' },
    { pattern: /camera|photography|lens|tripod/i, query: 'camera photography accessories' },
    { pattern: /cable|usb|adapter|connector/i, query: 'USB cable adapter accessories' },
    { pattern: /storage|hard drive|ssd|memory card|pendrive/i, query: 'SSD hard drive memory card' }
  ];

  const match = productRules.find(rule => rule.pattern.test(text));
  const searchQuery = (match ? match.query : text.trim()).slice(0, 150);

  const url = new URL('https://www.amazon.in/s');
  url.searchParams.set('k', searchQuery);
  url.searchParams.set('tag', AMAZON_TAG);

  return {
    search_query: searchQuery,
    affiliate_url: url.toString(),
    marketplace: 'Amazon India'
  };
}

router.get('/', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const lang = String(req.query.lang || '').trim().slice(0, 20);

    if (!q) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a problem to search.'
      });
    }

    if (q.length > 200) {
      return res.status(400).json({
        success: false,
        message: 'Search query must be 200 characters or less.'
      });
    }

    const searchTerm = `%${q}%`;

    const result = await pool.query(
      `SELECT
         p.id,
         p.title,
         p.slug,
         p.summary,
         p.language,
         c.name AS category,
         COALESCE(
           (
             SELECT json_agg(
               json_build_object(
                 'title', s.title,
                 'content', s.content,
                 'type', s.solution_type
               )
               ORDER BY s.position
             )
             FROM solutions s
             WHERE s.problem_id = p.id
           ),
           '[]'::json
         ) AS solutions,
         COALESCE(
           (
             SELECT json_agg(
               json_build_object(
                 'id', ap.id,
                 'title', ap.title,
                 'description', ap.description,
                 'url', ap.amazon_url,
                 'image', ap.image_url,
                 'type', ap.product_type
               )
               ORDER BY pp.position
             )
             FROM problem_products pp
             JOIN affiliate_products ap ON ap.id = pp.product_id
             WHERE pp.problem_id = p.id
               AND ap.is_active = TRUE
           ),
           '[]'::json
         ) AS products
       FROM problems p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.status = 'published'
         AND ($2 = '' OR p.language = $2)
         AND (
           p.title ILIKE $1
           OR p.summary ILIKE $1
           OR EXISTS (
             SELECT 1
             FROM problem_keywords pk
             JOIN keywords k ON k.id = pk.keyword_id
             WHERE pk.problem_id = p.id
               AND k.keyword ILIKE $1
           )
         )
       ORDER BY p.title ASC
       LIMIT 30`,
      [searchTerm, lang]
    );

    const results = result.rows.map(problem => ({
      ...problem,
      products: (problem.products || [])
        .map(product => ({
          ...product,
          affiliate_url: addAffiliateTag(product.url)
        }))
        .filter(product => product.affiliate_url !== null),
      automatic_product_search: buildAutomaticAmazonSearch(problem)
    }));

    res.json({
      success: true,
      query: q,
      language: lang || 'all',
      total: results.length,
      automatic_product_search: buildAutomaticAmazonSearch(q),
      results
    });
  } catch (error) {
    next(error);
  }
});

export default router;
