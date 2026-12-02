const express = require('express');
const { Pool } = require('pg');

const app = express();

const PORT = process.env.PORT || 3000;

const pool = new Pool({
	host: process.env.DB_HOST,
	port: Number(process.env.DB_PORT || 5432),
	user: process.env.DB_USER,
	password: process.env.DB_PASSWORD,
	database: process.env.DB_NAME,
});

app.get('/', (req, res) => {
	res.json({
		message: 'Hello from Docker!',
	});
});

app.get('/health', (req, res) => {
	res.json({
		status: 'OK',
	});
});

app.get('/db', async (req, res) => {
	try {
		const result = await pool.query('SELECT NOW()');

		res.json({
			database: 'Connected',
			time: result.rows[0].now,
		});
	} catch (error) {
		res.status(500).json({
			database: 'Connection failed',
		});
	}
});

app.listen(PORT, '0.0.0.0', () => {
	console.log(`Server running on port ${PORT}`);
});
