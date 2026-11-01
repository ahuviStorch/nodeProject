// src/middlewares/errorHandler.js
import chalk from 'chalk';
import { ApiResponse } from '../utils/apiResponse.js';

// [שיפור — איחוד] קודם המזרקה בנתיב הלא קיים (app.js) הגיעה לכאן, וה-middleware
// בנה תגובת שגיאה ידנית עם מבנה שונה מ-handleFailure (כאן message נשלח תמיד).
// כעת המבנה אחיד, ואותו כלל "500 = הודעה כללית" חל גם כאן.
export const errorHandler = (err, req, res, next) => {
  const statusCode = Number.isInteger(err.status) ? err.status : 500;
  const message = statusCode === 500 ? 'שגיאת שרת פנימית' : (err.message || 'שגיאה');

  console.error(chalk.red(`[Error ${statusCode}]: ${err.stack || err.message}`));

  // מניעת "Cannot set headers after they are sent"
  if (res.headersSent) return next(err);

  res.status(statusCode).json(ApiResponse.error(statusCode, message));
};