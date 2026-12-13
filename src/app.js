const path = require('path');
const express = require('express');
const usersRouter = require('./routes/users');

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/users', usersRouter);

// Central error handler (malformed JSON, unexpected failures)
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    error: status >= 500 ? 'Internal server error' : 'Invalid request body',
  });
});

module.exports = app;
