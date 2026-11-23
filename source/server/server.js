const express = require('express');
const cors = require('cors');
const path = require('path');

const db = require('./database');
const routes = require('./routes');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json()); 

app.use('/pawshop', express.static(path.join(__dirname, '../client/html')));
app.use('/pawshop/css', express.static(path.join(__dirname, '../client/css')));
app.use('/pawshop/js', express.static(path.join(__dirname, '../client/js')));


app.get('/pawshop', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/html/home.html'));
});
app.get('/pawshop/', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/html/home.html'));
});
app.use('/pawshop/api', routes);

app.use('/pawshop', (req, res) => {
  res.status(404).json({ error: 'not found' });
});

app.use((err, req, res, next) => {
  console.error('Server Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`server running at http://localhost:${PORT}/pawshop`);
});
