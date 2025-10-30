-- Create tables for Pawthfinder game
-- Run this in your Supabase SQL editor

-- Create word_ladders table
CREATE TABLE IF NOT EXISTS word_ladders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  start_word TEXT NOT NULL,
  end_word TEXT NOT NULL,
  missing_words JSONB NOT NULL DEFAULT '[]'::jsonb,
  difficulty INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create synonyms table
CREATE TABLE IF NOT EXISTS synonyms (
  word TEXT PRIMARY KEY,
  synonyms JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create hints table
CREATE TABLE IF NOT EXISTS hints (
  word TEXT PRIMARY KEY,
  hint1 TEXT,
  hint2 TEXT,
  hint3 TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_word_ladders_difficulty ON word_ladders(difficulty);
CREATE INDEX IF NOT EXISTS idx_word_ladders_start_word ON word_ladders(start_word);
CREATE INDEX IF NOT EXISTS idx_word_ladders_end_word ON word_ladders(end_word);
CREATE INDEX IF NOT EXISTS idx_synonyms_word ON synonyms(word);
CREATE INDEX IF NOT EXISTS idx_hints_word ON hints(word);

-- Enable Row Level Security (RLS)
ALTER TABLE word_ladders ENABLE ROW LEVEL SECURITY;
ALTER TABLE synonyms ENABLE ROW LEVEL SECURITY;
ALTER TABLE hints ENABLE ROW LEVEL SECURITY;

-- Create policies for public read access
CREATE POLICY "Allow public read access" ON word_ladders FOR SELECT USING (true);
CREATE POLICY "Allow public read access" ON synonyms FOR SELECT USING (true);
CREATE POLICY "Allow public read access" ON hints FOR SELECT USING (true);

-- Optional: Allow public insert for development (remove in production)
CREATE POLICY "Allow public insert" ON word_ladders FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public insert" ON synonyms FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public insert" ON hints FOR INSERT WITH CHECK (true);