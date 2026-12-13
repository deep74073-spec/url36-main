INSERT INTO problems (category_id, title, slug, summary, language, status)
SELECT id, 'Wi-Fi Not Connecting', 'wifi-not-connecting',
'Practical steps to troubleshoot a Wi-Fi connection that is not working.',
'en', 'published'
FROM categories
WHERE slug = 'internet-networks'
ON CONFLICT (language, slug) DO NOTHING;

INSERT INTO solutions (problem_id, title, content, solution_type)
SELECT id,
'Basic Wi-Fi Troubleshooting',
'1. Turn Wi-Fi off and on again. 2. Restart your router. 3. Check whether other devices can connect. 4. Forget the network and reconnect using the correct password. 5. Contact your internet provider if the connection still fails.',
'guide'
FROM problems
WHERE slug = 'wifi-not-connecting' AND language = 'en'
AND NOT EXISTS (
  SELECT 1 FROM solutions
  WHERE problem_id = problems.id
  AND title = 'Basic Wi-Fi Troubleshooting'
);

INSERT INTO keywords (keyword, language) VALUES
('wifi', 'en'),
('wi-fi not working', 'en'),
('internet connection problem', 'en'),
('wifi connection', 'en')
ON CONFLICT (keyword, language) DO NOTHING;

INSERT INTO problem_keywords (problem_id, keyword_id)
SELECT p.id, k.id
FROM problems p
CROSS JOIN keywords k
WHERE p.slug = 'wifi-not-connecting'
AND p.language = 'en'
AND k.language = 'en'
AND k.keyword IN (
  'wifi',
  'wi-fi not working',
  'internet connection problem',
  'wifi connection'
)
ON CONFLICT DO NOTHING;
