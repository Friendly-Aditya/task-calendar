const express = require('express');
const { Pool } = require('pg'); // Replaced sqlite3
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);

// New Vercel URL: https://task-calendar-app-orcin.vercel.app
const ALLOWED_ORIGINS = [
  'http://localhost:5000',
  'http://192.168.1.103:5000',
  // 💡 CRITICAL FIX: Add the deployed Vercel Frontend URL
  'https://task-calendar-app-orcin.vercel.app',
  // Add Vercel subdomains (for preview deployments)
  'https://task-calendar-app-orcin.vercel.app', 
  // You can use a regex for Vercel if needed, but the explicit link is safest for now
];

const io = new Server(server, {
  cors: {
      origin: ALLOWED_ORIGINS, 
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      credentials: true,
  },
});

app.use(cors({
  origin: ALLOWED_ORIGINS,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true,
}));

app.use(express.json());

app.use(express.json());

// ---------------------------------------------------------------------
// --- POSTGRESQL CONNECTION AND HELPER FUNCTIONS ---
// ---------------------------------------------------------------------

// Use environment variable for secure connection string
// NOTE: During local development, replace the placeholder below with a dummy URL to run.
// Example: postgresql://postgres:password@localhost:5432/taskcalendar

// ---------------------------------------------------------------------
// --- POSTGRESQL CONNECTION AND HELPER FUNCTIONS ---
// ---------------------------------------------------------------------

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  // This log message is not appearing in Render logs, confirming the variable IS set, 
  // but still broken/truncated.
  console.error("CRITICAL ERROR: DATABASE_URL environment variable is not set.");
  // You should exit here in production
} else {
    // 💡 CRITICAL DEBUG LOGGING ADDED HERE:
    const prefix = DATABASE_URL.substring(0, DATABASE_URL.indexOf('@') + 1);
    const suffix = DATABASE_URL.substring(DATABASE_URL.lastIndexOf('/'));
    console.log(`DATABASE_URL Status: LOADED. Prefix/Suffix: ${prefix}...${suffix}`);
}


// 1. Initialize PostgreSQL Connection Pool
const pool = new Pool({
 connectionString: DATABASE_URL,
 // Required configuration for cloud hosting like Neon/Render:
 ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

// Helper functions to simplify query writing (mimicking SQLite's API structure)

// Function to run a command (INSERT, UPDATE, DELETE)
const dbRun = async (query, params = []) => {
  const client = await pool.connect();
  try {
    const result = await client.query(query, params);
    // Mimic the sqlite `this.lastID` for INSERTs by getting the ID returned by RETURNING clause
    if (query.toUpperCase().startsWith('INSERT') && result.rows.length > 0) {
        return { lastID: result.rows[0].id, changes: result.rowCount };
    }
    return { changes: result.rowCount };
  } finally {
    client.release();
  }
};

// Function to get multiple rows (SELECT)
const dbAll = async (query, params = []) => {
  const client = await pool.connect();
  try {
    const result = await client.query(query, params);
    return result.rows;
  } finally {
    client.release();
  }
};

// Function to get a single row (SELECT)
const dbGet = async (query, params = []) => {
  const client = await pool.connect();
  try {
    const result = await client.query(query, params);
    return result.rows[0] || null;
  } finally {
    client.release();
  }
};

// 2. Database Schema Initialization (Runs once on startup)
// 2. Database Schema Initialization (Runs once on startup)
pool.connect((err, client, done) => {
  if (err) {
      // 🛑 CRITICAL: If the database connection fails, log it AND terminate the process.
      // This forces Render to detect the failure.
      console.error('CRITICAL ERROR: Failed to connect to PostgreSQL pool:', err.message);
      // We will not start the server if the DB is unavailable.
      process.exit(1); 
  }
  
  console.log('Connected to PostgreSQL pool.');

  // Use serial for auto-increment, TEXT for string data, and JSONB for storing the days array efficiently
  const schema = `
      CREATE TABLE IF NOT EXISTS clients (
          id SERIAL PRIMARY KEY,
          name TEXT UNIQUE NOT NULL,
          color TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS projects (
          id SERIAL PRIMARY KEY,
          name TEXT UNIQUE NOT NULL,
          color TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS tasks (
          id SERIAL PRIMARY KEY,
          date TEXT NOT NULL,
          task TEXT NOT NULL,
          completed INTEGER NOT NULL,
          color TEXT,
          task_time TEXT, -- <--- Add this line
          client_id INTEGER REFERENCES clients(id) ON DELETE CASCADE,
          project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
          user_id INTEGER
      );
      CREATE TABLE IF NOT EXISTS templates (
          id SERIAL PRIMARY KEY,
          name TEXT UNIQUE NOT NULL,
          client_id INTEGER REFERENCES clients(id) ON DELETE CASCADE,
          days JSONB NOT NULL 
      );
  `;

  // Execute schema creation
  client.query(schema, (err) => {
      done(); // Release the client connection back to the pool
      if (err) {
          console.error('CRITICAL ERROR: Error creating database schema:', err.message);
          process.exit(1); // Exit if essential schema creation fails
      } else {
          console.log('PostgreSQL schema created or confirmed.');
          
          // 🚀 START SERVER ONLY AFTER DB IS CONFIRMED AND SCHEMA IS READY
          const PORT = process.env.PORT || 5001; // Use Render's assigned port if available
          const HOST = '0.0.0.0'; 
          
          server.listen(PORT, HOST, () => {
              console.log(`Server is LIVE on port ${PORT}`);
              // NOTE: Removed local IP logging, which is irrelevant for cloud hosting
          });
      }
  });
});

// --- REMOVE THE OLD server.listen BLOCK FROM THE BOTTOM OF THE FILE ---
/* const PORT = 5001;
const HOST = '0.0.0.0'; // Binds to all network interfaces

server.listen(PORT, HOST, () => {
console.log(`Server running on port ${PORT} at http://${HOST}:${PORT}`);
console.log(`Accessible on LAN via: http://192.168.1.103:${PORT}`);
});
*/

// ---------------------------------------------------------------------
// --- SOCKET.IO & API ROUTES (Converted to async/await) ---
// ---------------------------------------------------------------------

io.on('connection', (socket) => {
 console.log('Socket.io client connected:', socket.id);
 socket.on('disconnect', () => {
  console.log('Socket.io client disconnected:', socket.id);
 });
});

// GET /api/tasks
app.get('/api/tasks', async (req, res) => {
 console.log('Received GET /api/tasks');
 const startTime = Date.now();
 try {
  const rows = await dbAll(
   `SELECT tasks.*, clients.name as client_name, clients.color as client_color, projects.name as project_name, projects.color as project_color
   FROM tasks
   LEFT JOIN clients ON tasks.client_id = clients.id
   LEFT JOIN projects ON tasks.project_id = projects.id`
  );
  console.log(`Fetched ${rows.length} tasks in ${Date.now() - startTime}ms`);
  res.status(200).json(rows);
 } catch (err) {
  console.error('Error fetching tasks:', err.message);
  res.status(500).json({ error: 'Failed to fetch tasks' });
 }
});

// POST /api/tasks
app.post('/api/tasks', async (req, res) => {
  // Added task_time here
  const { date, task, completed, color, client_id, project_id, user_id, task_time } = req.body;
  console.log('Received POST /api/tasks:', { date, task, completed, color, client_id, project_id, user_id, task_time });
  if (!date || !task || completed === undefined) {
   res.status(400).json({ error: 'Missing required fields' });
   return;
  }
  const startTime = Date.now();
  try {
   const result = await dbRun(
     // Added task_time and $8 below
     `INSERT INTO tasks (date, task, completed, color, client_id, project_id, user_id, task_time) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
     [date, task, completed ? 1 : 0, color || '#000000', client_id || null, project_id || null, user_id || null, task_time || null]
   );

  const lastID = result.lastID;
  console.log(`Inserted task with ID ${lastID} in ${Date.now() - startTime}ms`);
  const newTask = { id: lastID, date, task, completed: completed ? 1 : 0, color: color || '#000000', client_id: client_id || null };
  io.emit('taskUpdated', newTask);
  res.status(201).json(newTask);
 } catch (err) {
  console.error('Error inserting task:', err.message);
  res.status(500).json({ error: 'Failed to create task: ' + err.message });
 }
});

// POST /api/tasks/bulk
app.post('/api/tasks/bulk', async (req, res) => {
  const { tasks } = req.body;
  console.log('Received POST /api/tasks/bulk:', { taskCount: tasks.length });
  if (!Array.isArray(tasks) || tasks.length === 0) {
    res.status(400).json({ error: 'Tasks must be a non-empty array' });
    return;
  }
  const startTime = Date.now();
  let client;

  try {
    client = await pool.connect();
    await client.query('BEGIN');
    console.log('Started transaction for bulk insert');
    
    let insertedTasks = [];

    for (let index = 0; index < tasks.length; index++) {
      const task = tasks[index];
      // Added task_time here
      const { date, task: taskText, completed, color, client_id, project_id, user_id, task_time } = task;

      if (!date || !taskText || completed === undefined) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: `Invalid task data at index ${index}` });
      }

      const query = `
        INSERT INTO tasks (date, task, completed, color, client_id, project_id, user_id, task_time) 
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id
      `;
      // Added task_time to values list below
      const values = [date, taskText, completed ? 1 : 0, color || '#000000', client_id || null, project_id || null, user_id || null, task_time || null];
      const result = await client.query(query, values);
      const lastID = result.rows[0].id;
      
      insertedTasks.push({ 
        id: lastID, 
        date, 
        task: taskText, 
        completed: completed ? 1 : 0, 
        color: color || '#000000', 
        client_id: client_id || null 
      });
      console.log(`Inserted task ${index + 1}/${tasks.length} with ID ${lastID}`);
    }

    await client.query('COMMIT');
    console.log(`Committed transaction for ${tasks.length} tasks in ${Date.now() - startTime}ms`);
    
    insertedTasks.forEach((task) => io.emit('taskUpdated', task));
    res.status(201).json(insertedTasks);

  } catch (err) {
    if (client) {
      await client.query('ROLLBACK');
    }
    console.error('Error during bulk task insert transaction:', err.message);
    res.status(500).json({ error: 'Failed to complete transaction: ' + err.message });
  } finally {
    if (client) {
      client.release();
    }
  }
});

// PUT /api/tasks/:id
app.put('/api/tasks/:id', async (req, res) => {
 const { id } = req.params;
 const { task, completed } = req.body;
 console.log('Received PUT /api/tasks/:id:', { id, task, completed });
 if (!task && completed === undefined) {
  res.status(400).json({ error: 'Task text or completed status is required' });
  return;
 }
 const updates = [];
 const values = [];
 
 if (task) {
  updates.push(`task = $${values.length + 1}`);
  values.push(task);
 }
 if (completed !== undefined) {
  updates.push(`completed = $${values.length + 1}`);
  values.push(completed ? 1 : 0);
 }
 
 values.push(id); // $N becomes the ID

 const startTime = Date.now();
 
 try {
  const updateQuery = `UPDATE tasks SET ${updates.join(', ')} WHERE id = $${values.length}`;
  const updateResult = await dbRun(updateQuery, values);
  
  if (updateResult.changes === 0) {
   console.error('Task not found:', id);
   res.status(404).json({ error: 'Task not found' });
   return;
  }
  
  console.log(`Updated task ${id} in ${Date.now() - startTime}ms`);

  const row = await dbGet(
   `SELECT tasks.*, clients.name as client_name, clients.color as client_color, projects.name as project_name, projects.color as project_color
   FROM tasks
   LEFT JOIN clients ON tasks.client_id = clients.id
   LEFT JOIN projects ON tasks.project_id = projects.id
   WHERE tasks.id = $1`,
   [id]
  );
  
  io.emit('taskUpdated', row);
  res.status(200).json({ message: 'Task updated successfully', task: row });

 } catch (err) {
  console.error('Error updating task:', err.message);
  res.status(500).json({ error: 'Failed to update task: ' + err.message });
 }
});

// DELETE /api/tasks/by-project/:task
app.delete('/api/tasks/by-project/:task', async (req, res) => {
 const task = decodeURIComponent(req.params.task);
 console.log('Received DELETE /api/tasks/by-project/:task:', { task });
 if (!task) {
  res.status(400).json({ error: 'Missing task parameter' });
  return;
 }
 const startTime = Date.now();
 
 try {
  // NOTE: We skip the initial SELECT because Postgres handles deletion robustly.
  const result = await dbRun(`DELETE FROM tasks WHERE task = $1 AND client_id IS NULL`, [task]);
  
  console.log(`Deleted ${result.changes} project tasks for "${task}" in ${Date.now() - startTime}ms`);
  io.emit('taskUpdated', { task, deleted: true });
  res.status(200).json({ message: `Deleted ${result.changes} project tasks` });
 } catch (err) {
  console.error('Error deleting project tasks:', err.message);
  res.status(500).json({ error: 'Failed to delete project tasks: ' + err.message });
 }
});

// GET /api/clients
app.get('/api/clients', async (req, res) => {
 console.log('Received GET /api/clients');
 const startTime = Date.now();
 try {
  const rows = await dbAll(`SELECT * FROM clients`);
  console.log(`Fetched ${rows.length} clients in ${Date.now() - startTime}ms`);
  res.status(200).json(rows);
 } catch (err) {
  console.error('Error fetching clients:', err.message);
  res.status(500).json({ error: 'Failed to fetch clients' });
 }
});

// POST /api/clients
app.post('/api/clients', async (req, res) => {
 const { name, color } = req.body;
 console.log('Received POST /api/clients:', { name, color });
 
 if (!name || !color) {
  return res.status(400).json({ error: 'Name and color are required' });
 }

 const normalizedName = name.trim().toLowerCase();

 try {
  // Check for duplicate name (case-insensitive)
  const existingRow = await dbGet(`SELECT id FROM clients WHERE LOWER(name) = $1`, [normalizedName]);
  if (existingRow) {
   return res.status(409).json({ error: 'Client name already exists' });
  }

  // Insert new client
  const result = await dbRun(
   `INSERT INTO clients (name, color) VALUES ($1, $2) RETURNING id`,
   [name.trim(), color]
  );
  
  const newClient = { id: result.lastID, name: name.trim(), color };
  io.emit('clientUpdated', newClient);
  res.status(201).json(newClient);
 } catch (err) {
  console.error('Error inserting client:', err.message);
  res.status(500).json({ error: 'Failed to create client' });
 }
});

// DELETE /api/clients/:id
app.delete('/api/clients/:id', async (req, res) => {
 const { id } = req.params;
 console.log('Received DELETE /api/clients/:id:', { id });
 if (!id || isNaN(parseInt(id))) {
  res.status(400).json({ error: 'Invalid client ID' });
  return;
 }
 const startTime = Date.now();
 try {
  // NOTE: The database handles the cascading delete on the tasks table.
  const result = await dbRun(`DELETE FROM clients WHERE id = $1`, [id]);
  
  if (result.changes === 0) {
   res.status(404).json({ error: 'Client not found' });
   return;
  }

  console.log(`Deleted client ${id} in ${Date.now() - startTime}ms`);
  io.emit('clientUpdated', { id, deleted: true });
  io.emit('taskUpdated', { client_id: id, deleted: true });
  res.status(200).json({ message: 'Client deleted successfully' });
 } catch (err) {
  console.error('Error deleting client:', err.message);
  res.status(500).json({ error: 'Failed to delete client: ' + err.message });
 }
});

// GET /api/projects
app.get('/api/projects', async (req, res) => {
 console.log('Received GET /api/projects');
 const startTime = Date.now();
 try {
  const rows = await dbAll(`SELECT * FROM projects`);
  console.log(`Fetched ${rows.length} projects in ${Date.now() - startTime}ms`);
  res.status(200).json(rows);
 } catch (err) {
  console.error('Error fetching projects:', err.message);
  res.status(500).json({ error: 'Failed to fetch projects' });
 }
});

// POST /api/projects
app.post('/api/projects', async (req, res) => {
 const { name, color } = req.body;
 console.log('Received POST /api/projects:', { name, color });
 if (!name || !color) {
  return res.status(400).json({ error: 'Name and color are required' });
 }
 const normalizedName = name.trim().toLowerCase();
 
 try {
  // Check for duplicate name (case-insensitive)
  const existingRow = await dbGet(`SELECT id FROM projects WHERE LOWER(name) = $1`, [normalizedName]);
  if (existingRow) {
   return res.status(409).json({ error: 'Project name already exists' });
  }

  // Insert new project
  const result = await dbRun(
   `INSERT INTO projects (name, color) VALUES ($1, $2) RETURNING id`,
   [name.trim(), color]
  );
  
  const newProject = { id: result.lastID, name: name.trim(), color };
  io.emit('projectUpdated', newProject);
  res.status(201).json(newProject);
 } catch (err) {
  console.error('Error inserting project:', err.message);
  res.status(500).json({ error: 'Failed to create project' });
 }
});

// DELETE /api/projects/:id
app.delete('/api/projects/:id', async (req, res) => {
 const { id } = req.params;
 console.log('Received DELETE /api/projects/:id:', { id });
 if (!id || isNaN(parseInt(id))) {
  res.status(400).json({ error: 'Invalid project ID' });
  return;
 }
 const startTime = Date.now();
 try {
  // NOTE: The database handles the cascading delete on the tasks table.
  const result = await dbRun(`DELETE FROM projects WHERE id = $1`, [id]);
  
  if (result.changes === 0) {
   res.status(404).json({ error: 'Project not found' });
   return;
  }

  console.log(`Deleted project ${id} in ${Date.now() - startTime}ms`);
  io.emit('projectUpdated', { id, deleted: true });
  io.emit('taskUpdated', { project_id: id, deleted: true });
  res.status(200).json({ message: 'Project deleted successfully' });
 } catch (err) {
  console.error('Error deleting project:', err.message);
  res.status(500).json({ error: 'Failed to delete project: ' + err.message });
 }
});

// GET /api/templates
app.get('/api/templates', async (req, res) => {
 console.log('Received GET /api/templates');
 const startTime = Date.now();
 try {
  const rows = await dbAll(
   `SELECT templates.id, templates.name, templates.client_id, templates.days, clients.name as client_name, clients.color as client_color
   FROM templates
   LEFT JOIN clients ON templates.client_id = clients.id`
  );
  console.log(`Fetched ${rows.length} templates in ${Date.now() - startTime}ms`);
  res.status(200).json(rows);
 } catch (err) {
  console.error('Error fetching templates:', err.message);
  res.status(500).json({ error: 'Failed to fetch templates' });
 }
});

// POST /api/templates
app.post('/api/templates', async (req, res) => {
 const { name, client_id, days } = req.body;
 console.log('Received POST /api/templates:', { name, client_id, days });
 if (!name || !days) {
  res.status(400).json({ error: 'Missing required fields' });
  return;
 }
 const startTime = Date.now();
 try {
  // Store the 'days' array as JSONB in PostgreSQL
  const result = await dbRun(
   `INSERT INTO templates (name, client_id, days) VALUES ($1, $2, $3) RETURNING id`,
   [name, client_id || null, JSON.stringify(days)]
  );
  
  const newTemplate = { id: result.lastID, name, client_id, days: JSON.stringify(days) };
  io.emit('templateUpdated', newTemplate);
  res.status(201).json(newTemplate);
 } catch (err) {
  console.error('Error inserting template:', err.message);
  res.status(500).json({ error: 'Failed to create template: ' + err.message });
 }
});

// DELETE /api/templates/:id
app.delete('/api/templates/:id', async (req, res) => {
 const { id } = req.params;
 console.log('Received DELETE /api/templates/:id:', { id });
 if (!id || isNaN(parseInt(id))) {
  res.status(400).json({ error: 'Invalid template ID' });
  return;
 }
 const startTime = Date.now();
 try {
  const result = await dbRun(`DELETE FROM templates WHERE id = $1`, [id]);
  
  if (result.changes === 0) {
   res.status(404).json({ error: 'Template not found' });
   return;
  }

  console.log(`Deleted template ${id} in ${Date.now() - startTime}ms`);
  io.emit('templateUpdated', { id, deleted: true });
  res.status(200).json({ message: 'Template deleted successfully' });
 } catch (err) {
  console.error('Error deleting template:', err.message);
  res.status(500).json({ error: 'Failed to delete template: ' + err.message });
 }
});



process.on('SIGINT', () => {
  console.log('Closing PostgreSQL pool.');
  pool.end();
  server.close(() => {
    console.log('Server shut down');
    process.exit(0);
  });
});