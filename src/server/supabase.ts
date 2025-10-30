// Add fetch polyfill for Node.js compatibility
const fetch = require('node-fetch');
if (!globalThis.fetch) {
  globalThis.fetch = fetch;
}

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseKey);

// Database types based on your schema
export interface WordLadder {
  id: string;
  start_word: string;
  end_word: string;
  missing_words: string[];
  difficulty: number;
  created_at: string;
}

export interface Synonyms {
  word: string;
  synonyms: string[];
}

export interface Hints {
  word: string;
  hint1?: string;
  hint2?: string;
  hint3?: string;
  created_at: string;
}