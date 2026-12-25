import { createTables, closeDb } from './db.js';
import { addSampleDataIfEmpty } from './seed.js';
import app from './app.js';

const port = process.env.PORT || 3000;

// Take the port first. If another copy of the app is running, we stop here
// and don't touch the local data folder. Two copies would damage it.
const server = app.listen(port, async (err) => {
  if (err) {
    console.log(`Port ${port} is already used. Is the app already running? Close it and try again.`);
    process.exit(1);
  }
  try {
    await createTables();
    await addSampleDataIfEmpty();
    console.log('Server running on http://localhost:' + port);
  } catch (error) {
    console.log('Could not open the database:', error.message);
    console.log('On your own computer, you can delete the "data" folder and start again.');
    process.exit(1);
  }
});

// Close the database properly when the server is stopped
async function stop() {
  server.close();
  await closeDb();
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
