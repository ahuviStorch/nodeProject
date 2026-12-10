// src/utils/errorHandling.js
// [שיפור — טיפול שגיאות במקום אחד] עד כה הפונקציה handleFailure הייתה
// מועתקת בה-אופן זהה בשלושה קבצים (course/student/enrollment controllers),
// וכל תיקון היה צריך להיעשות שלוש פעמים. כעת היא מוגדרת פעם אחת כאן.
import chalk from 'chalk';
import { ApiResponse } from './apiResponse.js';

// מחזיר קוד סטטוס תקין בלבד (400–599). ערך חריג כמו 0 או 999 יוחזר כ-500.
const normalizeStatus = (status) =>
  Number.isInteger(status) && status >= 400 && status <= 599 ? status : 500;

/**
 * [שיפור] בונה שגיאה עם קוד סטטוס. קודם כל קובץ שירות בנה ידנית
 * `const err = new Error(...); err.status = ...; throw err;` — 3 שורות בכל מקום.
 * @param {number} status - קוד שגיאה (400, 404 וכו')
 * @param {string} message - הודעה למשתמש
 */
export const httpError = (status, message) =>
  Object.assign(new Error(message), { status });

// קיצור נפוץ לשגיאת 404
export const notFound = (message) => httpError(404, message);

// [שיפור] שגיאת קלט שהתגלתה בבקר (ולא בשירות) — התגובה נשלחת ישירות
export const sendError = (res, statusCode, message) =>
  res.status(statusCode).json(ApiResponse.error(statusCode, message));

/**
 * שלב ה-async/await: מטפל בשגיאה שנתפסה ב-try/catch של הבקר.
 * - 400/404 וכו' — מוחזרים למשתמש עם ההודעה המקורית.
 * - כל שגיאה אחרת (כשל קריאת קובץ, JSON פגום וכו') — 500 עם הודעה כללית,
 *   כדי לא לחשוף פרטים פנימיים למשתמש. הפרטים נרשמים ללוג בלבד.
 * - לא זורקת שגיאה מחדש, ולכן השרת ממשיך לרוץ.
 */
export const handleFailure = (res, err, context) => {
  const statusCode = normalizeStatus(err.status);

  // הלוג כולל את ה-stack, שלא נשלח ללקוח, כדי לאפשר אבחון
  console.error(chalk.red(`[${context}]: ${err.message}`));
  if (err.stack) console.error(chalk.gray(err.stack));

  // מניעת ניסיון לשלוח תגובה כפולה אם התגובה כבר נשלחה
  if (res.headersSent) return;

  const message = statusCode === 500 ? 'שגיאת שרת פנימית' : err.message;
  res.status(statusCode).json(ApiResponse.error(statusCode, message));
};
