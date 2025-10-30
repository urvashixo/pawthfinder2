import { Devvit } from '@devvit/public-api';

// Simple custom post type for the game
Devvit.addCustomPostType({
  name: 'Pawthfinder Game',
  description: 'A word ladder puzzle game with Supabase backend',
  height: 'tall',
  render: (context) => {
    return (
      <vstack height="100%" width="100%" alignment="center middle">
        <webview id="pawthfinder-game" src="game.html" />
      </vstack>
    );
  },
});