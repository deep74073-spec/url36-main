INSERT INTO problems (category_id, title, slug, summary, language, status)
SELECT id,
'Anniversary Gift Ideas',
'anniversary-gift-ideas',
'Discover thoughtful anniversary gift ideas for your partner, including personalized, practical, romantic and budget-friendly options.',
'en', 'published'
FROM categories
WHERE slug = 'shopping-products'
ON CONFLICT (language, slug) DO NOTHING;

INSERT INTO solutions (problem_id, title, content, solution_type)
SELECT id,
'How to Choose the Right Anniversary Gift',
'1. Think about your partner’s interests, hobbies and everyday needs. 2. Choose a gift that matches your budget rather than spending more than you can afford. 3. Consider personalized gifts such as a photo album, custom artwork, engraved keepsake or a handwritten letter. 4. For practical gifts, consider books, accessories, clothing or something related to a favorite hobby. 5. For shared experiences, consider a special dinner, a day trip or an activity you can enjoy together. 6. Add a personal message explaining why the gift is meaningful. 7. Check delivery dates, return policies, product quality and sizing before ordering.',
'guide'
FROM problems
WHERE slug = 'anniversary-gift-ideas' AND language = 'en'
AND NOT EXISTS (
  SELECT 1 FROM solutions
  WHERE problem_id = problems.id
  AND title = 'How to Choose the Right Anniversary Gift'
);

INSERT INTO keywords (keyword, language) VALUES
('anniversary gift ideas', 'en'),
('anniversary gifts', 'en'),
('romantic anniversary gifts', 'en'),
('personalized anniversary gifts', 'en'),
('gift ideas for partner', 'en'),
('anniversary present', 'en'),
('gifts for husband', 'en'),
('gifts for wife', 'en')
ON CONFLICT (keyword, language) DO NOTHING;

INSERT INTO problem_keywords (problem_id, keyword_id)
SELECT p.id, k.id
FROM problems p
CROSS JOIN keywords k
WHERE p.slug = 'anniversary-gift-ideas'
AND p.language = 'en'
AND k.language = 'en'
AND k.keyword IN (
  'anniversary gift ideas',
  'anniversary gifts',
  'romantic anniversary gifts',
  'personalized anniversary gifts',
  'gift ideas for partner',
  'anniversary present',
  'gifts for husband',
  'gifts for wife'
)
ON CONFLICT DO NOTHING;
