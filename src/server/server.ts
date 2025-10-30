import { setupDevvitServer } from './app';

// Development server entry point
if (require.main === module) {
  const app = setupDevvitServer();
  const port = process.env.PORT || 3000;
  
  app.listen(port, () => {
    console.log(`Pawthfinder server running on port ${port}`);
    console.log(`Health check: http://localhost:${port}/health`);
    console.log(`API info: http://localhost:${port}/api`);
  });
}

export { setupDevvitServer };