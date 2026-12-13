CREATE TABLE IF NOT EXISTS affiliate_products (
  id BIGSERIAL PRIMARY KEY,
  title VARCHAR(300) NOT NULL,
  description TEXT,
  amazon_url TEXT NOT NULL,
  image_url TEXT,
  product_type VARCHAR(50) NOT NULL DEFAULT 'physical',
  language VARCHAR(20) NOT NULL DEFAULT 'en',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS problem_products (
  problem_id BIGINT NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  product_id BIGINT NOT NULL REFERENCES affiliate_products(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (problem_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_problem_products_product
ON problem_products(product_id);
