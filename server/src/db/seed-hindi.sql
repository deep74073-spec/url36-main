INSERT INTO problems (category_id, title, slug, summary, language, status)
SELECT id, 'Wi-Fi कनेक्ट नहीं हो रहा', 'wifi-connect-nahi-ho-raha',
'जब Wi-Fi कनेक्ट न हो या इंटरनेट काम न करे, तब अपनाने योग्य आसान उपाय।',
'hi', 'published'
FROM categories
WHERE slug = 'internet-networks'
ON CONFLICT (language, slug) DO NOTHING;

INSERT INTO solutions (problem_id, title, content, solution_type)
SELECT id,
'Wi-Fi ठीक करने के आसान तरीके',
'1. मोबाइल या कंप्यूटर का Wi-Fi बंद करके दोबारा चालू करें। 2. राउटर को बंद करके 30 सेकंड बाद चालू करें। 3. दूसरे डिवाइस पर इंटरनेट जाँचें। 4. Wi-Fi नेटवर्क को Forget करके सही पासवर्ड से दोबारा कनेक्ट करें। 5. समस्या बनी रहे तो अपने इंटरनेट सेवा प्रदाता से संपर्क करें।',
'guide'
FROM problems
WHERE slug = 'wifi-connect-nahi-ho-raha' AND language = 'hi'
AND NOT EXISTS (
  SELECT 1 FROM solutions
  WHERE problem_id = problems.id
  AND title = 'Wi-Fi ठीक करने के आसान तरीके'
);

INSERT INTO keywords (keyword, language) VALUES
('wifi', 'hi'),
('वाई-फाई काम नहीं कर रहा', 'hi'),
('इंटरनेट कनेक्शन समस्या', 'hi'),
('वाई-फाई कनेक्शन', 'hi')
ON CONFLICT (keyword, language) DO NOTHING;

INSERT INTO problem_keywords (problem_id, keyword_id)
SELECT p.id, k.id
FROM problems p
CROSS JOIN keywords k
WHERE p.slug = 'wifi-connect-nahi-ho-raha'
AND p.language = 'hi'
AND k.language = 'hi'
AND k.keyword IN (
  'wifi',
  'वाई-फाई काम नहीं कर रहा',
  'इंटरनेट कनेक्शन समस्या',
  'वाई-फाई कनेक्शन'
)
ON CONFLICT DO NOTHING;

INSERT INTO problems (category_id, title, slug, summary, language, status)
SELECT id, 'इंटरनेट की स्पीड धीमी है', 'internet-slow-kaise-thik-kare',
'इंटरनेट धीमा चलने पर उसकी स्पीड बेहतर करने के आसान उपाय।',
'hi', 'published'
FROM categories
WHERE slug = 'internet-networks'
ON CONFLICT (language, slug) DO NOTHING;

INSERT INTO solutions (problem_id, title, content, solution_type)
SELECT id,
'इंटरनेट की स्पीड बढ़ाने के तरीके',
'1. राउटर को बंद करके 30 सेकंड बाद चालू करें। 2. राउटर के पास जाकर इंटरनेट चलाकर देखें। 3. एक साथ चल रहे अनावश्यक डाउनलोड और वीडियो बंद करें। 4. मोबाइल में Airplane Mode चालू करके बंद करें। 5. दूसरे डिवाइस पर स्पीड जाँचें। 6. समस्या बनी रहे तो इंटरनेट सेवा प्रदाता से संपर्क करें।',
'guide'
FROM problems
WHERE slug = 'internet-slow-kaise-thik-kare' AND language = 'hi'
AND NOT EXISTS (
  SELECT 1 FROM solutions
  WHERE problem_id = problems.id
  AND title = 'इंटरनेट की स्पीड बढ़ाने के तरीके'
);

INSERT INTO keywords (keyword, language) VALUES
('internet slow', 'hi'),
('इंटरनेट धीमा', 'hi'),
('इंटरनेट की स्पीड कम', 'hi'),
('slow internet', 'hi')
ON CONFLICT (keyword, language) DO NOTHING;

INSERT INTO problem_keywords (problem_id, keyword_id)
SELECT p.id, k.id
FROM problems p
CROSS JOIN keywords k
WHERE p.slug = 'internet-slow-kaise-thik-kare'
AND p.language = 'hi'
AND k.language = 'hi'
AND k.keyword IN (
  'internet slow',
  'इंटरनेट धीमा',
  'इंटरनेट की स्पीड कम',
  'slow internet'
)
ON CONFLICT DO NOTHING;
