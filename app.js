// app.js
import express from 'express';
import cors from 'cors';
import mainRouter from './routes/index.js';
import { errorHandler } from './middlewares/errorHandler.js';

const app = express();

// [תוספת — CORS] ה-cors היה מותקן ב-package.json אך לא היה בשימוש.
// לקוח הריאקט (Vite) ירוץ בפורט אחר (למשל 5173), והדפדפן היה חוסם
// את הבקשות אל ה-API בלי כותרת Access-Control-Allow-Origin.
// ברירת המחדל של cors() מתירה את כותרת auth-key בזכות ה-preflight האוטומטי
// (Access-Control-Allow-Headers נגזר מ-Access-Control-Request-Headers).
// ⚠️ בפיתוח: מקור פתוח לכול. בפריסה אמיתית — cors({ origin: 'https://example.com' }).
app.use(cors());

// Middleware גלובלי לפענוח גוף בקשה בפורמט JSON
app.use(express.json());

// רישום הנתב המרכזי המאחד את כל הישויות תחת נתיב העל /api
app.use('/api', mainRouter);

// טיפול בנתיבים שאינם קיימים בשרת - 404 Not Found
app.use((req, res, next) => {
  const error = new Error(`הנתיב המבוקש ${req.originalUrl} לא נמצא בשרת`);
  error.status = 404;
  next(error);
});

// החלת רכיב הטיפול המרכזי בשגיאות בסוף צינור העיבוד
app.use(errorHandler);

export default app;