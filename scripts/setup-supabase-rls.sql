-- Disable RLS temporarily to allow data insertion
-- You can run this in your Supabase SQL editor

-- Disable RLS on all tables
ALTER TABLE word_ladders DISABLE ROW LEVEL SECURITY;
ALTER TABLE synonyms DISABLE ROW LEVEL SECURITY;
ALTER TABLE hints DISABLE ROW LEVEL SECURITY;

-- Or alternatively, create policies that allow public read access
-- (uncomment these if you prefer to keep RLS enabled)

-- CREATE POLICY "Allow public read access" ON word_ladders FOR SELECT USING (true);
-- CREATE POLICY "Allow public read access" ON synonyms FOR SELECT USING (true);
-- CREATE POLICY "Allow public read access" ON hints FOR SELECT USING (true);

-- For development, you might also want insert/update policies:
-- CREATE POLICY "Allow public insert" ON word_ladders FOR INSERT WITH CHECK (true);
-- CREATE POLICY "Allow public insert" ON synonyms FOR INSERT WITH CHECK (true);
-- CREATE POLICY "Allow public insert" ON hints FOR INSERT WITH CHECK (true);