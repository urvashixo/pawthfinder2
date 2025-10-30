import { Devvit } from '@devvit/public-api';
import { setupDevvitServer } from './app';

// Configure Devvit with required plugins
Devvit.configure({
  redis: true,
  http: true,
});

// Create and export the configured server
export const app = setupDevvitServer();

// Export Devvit for use in other parts of the application
export { Devvit };