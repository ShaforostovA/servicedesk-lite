ALTER TABLE sd.knowledge_articles ADD COLUMN archived_at timestamptz;
CREATE INDEX knowledge_articles_active_idx ON sd.knowledge_articles(updated_at DESC) WHERE archived_at IS NULL;
