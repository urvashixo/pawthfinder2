import { supabase, WordLadder, Synonyms, Hints } from '../supabase';
import { Ladder } from '../../shared/types';

export class SupabaseService {
  
  // Get a random word ladder based on difficulty
  async getRandomLadder(difficulty?: number): Promise<Ladder | null> {
    try {
      let query = supabase
        .from('word_ladders')
        .select('*');
      
      if (difficulty) {
        query = query.eq('difficulty', difficulty);
      }
      
      const { data, error } = await query;
      
      if (error) {
        console.error('Error fetching ladder:', error);
        return null;
      }
      
      if (!data || data.length === 0) {
        return null;
      }
      
      // Get a random ladder from the results
      const randomIndex = Math.floor(Math.random() * data.length);
      const ladder = data[randomIndex];
      
      return this.convertToLadder(ladder);
    } catch (error) {
      console.error('Error in getRandomLadder:', error);
      return null;
    }
  }
  
  // Get a specific ladder by ID
  async getLadderById(id: string): Promise<Ladder | null> {
    try {
      const { data, error } = await supabase
        .from('word_ladders')
        .select('*')
        .eq('id', id)
        .single();
      
      if (error) {
        console.error('Error fetching ladder by ID:', error);
        return null;
      }
      
      return data ? this.convertToLadder(data) : null;
    } catch (error) {
      console.error('Error in getLadderById:', error);
      return null;
    }
  }
  
  // Get synonyms for a word
  async getSynonyms(word: string): Promise<string[]> {
    try {
      const { data, error } = await supabase
        .from('synonyms')
        .select('synonyms')
        .eq('word', word.toLowerCase())
        .single();
      
      if (error || !data) {
        return [];
      }
      
      return data.synonyms || [];
    } catch (error) {
      console.error('Error fetching synonyms:', error);
      return [];
    }
  }
  
  // Get hints for a word
  async getHints(word: string): Promise<{ hint1?: string; hint2?: string; hint3?: string }> {
    try {
      const { data, error } = await supabase
        .from('hints')
        .select('hint1, hint2, hint3')
        .eq('word', word.toLowerCase())
        .single();
      
      if (error || !data) {
        return {};
      }
      
      return {
        hint1: data.hint1 || undefined,
        hint2: data.hint2 || undefined,
        hint3: data.hint3 || undefined
      };
    } catch (error) {
      console.error('Error fetching hints:', error);
      return {};
    }
  }
  
  // Get all ladders with optional filtering
  async getAllLadders(difficulty?: number, limit: number = 50): Promise<Ladder[]> {
    try {
      let query = supabase
        .from('word_ladders')
        .select('*')
        .limit(limit);
      
      if (difficulty) {
        query = query.eq('difficulty', difficulty);
      }
      
      const { data, error } = await query;
      
      if (error) {
        console.error('Error fetching all ladders:', error);
        return [];
      }
      
      return data ? data.map(ladder => this.convertToLadder(ladder)) : [];
    } catch (error) {
      console.error('Error in getAllLadders:', error);
      return [];
    }
  }
  
  // Convert Supabase WordLadder to our Ladder type
  private convertToLadder(dbLadder: WordLadder): Ladder {
    return {
      id: dbLadder.id,
      startWord: dbLadder.start_word,
      endWord: dbLadder.end_word,
      words: dbLadder.missing_words,
      difficulty: dbLadder.difficulty,
      createdAt: dbLadder.created_at
    };
  }
}

// Export a singleton instance
export const supabaseService = new SupabaseService();