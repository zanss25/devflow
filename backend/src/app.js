const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const routes = require('./routes');
const { errorHandler, notFoundHandler } = require('./middlewares/errorMiddleware');

const app = express();

// 1. Security Headers dengan Helmet
app.use(helmet());

// 2. HTTP Request Logger (dinonaktifkan jika NODE_ENV === 'test')
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// 3. Konfigurasi Fleksibel CORS (mendukung React, Vue, Vite, Next.js)
const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Izinkan request tanpa origin (seperti mobile apps, Postman, curl, server-to-server)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Akses diblokir oleh kebijakan CORS DevFlow'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// 4. Rate Limiting untuk Autentikasi (mencegah Brute Force)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 menit
  max: 20, // maksimal 20 percobaan login per IP per jendela waktu
  message: {
    success: false,
    message: 'Terlalu banyak percobaan masuk dari IP ini. Silakan coba lagi setelah 15 menit.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Terapkan rate limiter khusus ke endpoint login
app.use('/api/auth/login', authLimiter);

// 5. Body Parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 6. Health Check API
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'DevFlow API is running smoothly',
    timestamp: new Date().toISOString(),
  });
});

// 7. Main API Routes
app.use('/api', routes);

// 8. Error Handling Middlewares
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
