CREATE TABLE IF NOT EXISTS categories (
  id BIGSERIAL PRIMARY KEY,
  parent_id BIGINT REFERENCES categories(id) ON DELETE SET NULL,
  name VARCHAR(150) NOT NULL,
  slug VARCHAR(180) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS problems (
  id BIGSERIAL PRIMARY KEY,
  category_id BIGINT REFERENCES categories(id) ON DELETE SET NULL,
  title VARCHAR(300) NOT NULL,
  slug VARCHAR(320) NOT NULL,
  summary TEXT,
  language VARCHAR(20) NOT NULL DEFAULT 'en',
  status VARCHAR(20) NOT NULL DEFAULT 'published',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(language, slug)
);

CREATE TABLE IF NOT EXISTS solutions (
  id BIGSERIAL PRIMARY KEY,
  problem_id BIGINT NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  title VARCHAR(300) NOT NULL,
  content TEXT NOT NULL,
  solution_type VARCHAR(30) NOT NULL DEFAULT 'guide',
  position INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tools (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  slug VARCHAR(220) NOT NULL UNIQUE,
  description TEXT,
  tool_url TEXT,
  category_id BIGINT REFERENCES categories(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS keywords (
  id BIGSERIAL PRIMARY KEY,
  keyword VARCHAR(250) NOT NULL,
  language VARCHAR(20) NOT NULL DEFAULT 'en',
  UNIQUE(keyword, language)
);

CREATE TABLE IF NOT EXISTS problem_keywords (
  problem_id BIGINT REFERENCES problems(id) ON DELETE CASCADE,
  keyword_id BIGINT REFERENCES keywords(id) ON DELETE CASCADE,
  PRIMARY KEY(problem_id, keyword_id)
);

CREATE TABLE IF NOT EXISTS related_problems (
  problem_id BIGINT REFERENCES problems(id) ON DELETE CASCADE,
  related_problem_id BIGINT REFERENCES problems(id) ON DELETE CASCADE,
  PRIMARY KEY(problem_id, related_problem_id),
  CHECK(problem_id <> related_problem_id)
);

CREATE INDEX IF NOT EXISTS idx_problems_category ON problems(category_id);
CREATE INDEX IF NOT EXISTS idx_problems_language_status ON problems(language, status);
CREATE INDEX IF NOT EXISTS idx_solutions_problem ON solutions(problem_id);
CREATE INDEX IF NOT EXISTS idx_tools_category ON tools(category_id);
CREATE INDEX IF NOT EXISTS idx_keywords_language ON keywords(language);
