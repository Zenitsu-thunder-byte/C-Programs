import { createFlorivowServer } from './app.mjs';

const application = createFlorivowServer();

application.server.on('error', error => {
  if (error?.code === 'EADDRINUSE') {
    console.error(`Florivow API could not start because port ${application.config.port} is already in use.`);
    console.error('Close the older Florivow terminal, or run npm run dev and the launcher will choose another port automatically.');
  } else {
    console.error('Florivow API failed to start:', error);
  }
  process.exitCode = 1;
});

application.server.listen(application.config.port, application.config.host, () => {
  const host = application.config.host === '0.0.0.0' ? 'localhost' : application.config.host;
  console.log(`Florivow API running at http://${host}:${application.config.port}`);
  console.log(`SQLite database: ${application.config.databasePath}`);
});

async function shutdown(signal) {
  console.log(`\n${signal} received. Closing Florivow API.`);
  await application.close();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
