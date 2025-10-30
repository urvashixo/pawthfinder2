import { Devvit } from '@devvit/public-api';
import './server/devvitSupabaseHandlers.tsx';

// Configure Devvit
Devvit.configure({
  redis: true,
  http: true,
});

// Menu action to create a new game post
Devvit.addMenuItem({
  label: 'Create Pawthfinder Game',
  location: 'subreddit',
  onPress: async (event, context) => {
    const { reddit, ui } = context;
    
    try {
      const subreddit = await reddit.getCurrentSubreddit();
      const post = await reddit.submitPost({
        title: '🐾 Pawthfinder - Word Ladder Challenge!',
        subredditName: subreddit.name,
        preview: (
          <vstack height="100%" width="100%" alignment="center middle">
            <text>🐾 Pawthfinder</text>
            <spacer />
            <text>Connect words through the ladder!</text>
            <spacer />
            <text>Click to start playing</text>
          </vstack>
        ),
      });
      
      ui.showToast({
        text: 'Pawthfinder game created!',
        appearance: 'success',
      });
    } catch (error) {
      console.error('Error creating game post:', error);
      ui.showToast({
        text: 'Failed to create game post',
        appearance: 'neutral',
      });
    }
  },
});

// App installation handler
Devvit.addTrigger({
  event: 'AppInstall',
  onEvent: async (event, context) => {
    console.log('Pawthfinder app installed successfully');
  },
});

export default Devvit;