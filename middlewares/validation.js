// src/middlewares/validation.js
import { parseId } from '../utils/parseId.js';
import { sendError } from '../utils/errorHandling.js';

/**
 * [שיפור — התאמה לשכבת הנתונים] עד כה השדות שמסתיימים ב-Id נדרשו להיות
 * מסוג number בלבד. אבל מזהה שנשלח בגוף JSON יכול להיות גם מחרוזת ("1"),
 * והבקרים ממילא ממירים אותן עם parseId. התוצאה הייתה סתירה: הבקר היה מקבל
 * את "1", וה-middleware דחה אותו מראש כ-400.
 * כעת אותו כלל בדיוק כמו בנתיב ולהמרה: parseId (שלם חיובי, או מחרוזת שמתארת
 * שלם חיובי בלבד) — "12abc", "-1", "2.5" ו-"1.5" נדחים.
 */
const isInvalidId = (value) => parseId(value) === null;

// גיל: מספר שלם שאינו שלילי (כמו הבדיקה בבקר התלמידים)
const isInvalidAge = (value) => !Number.isInteger(value) || value < 0;

export const validateFields = (requiredFields) => {
  return (req, res, next) => {
    const missingFields = [];
    const typeMismatches = [];

    for (const field of requiredFields) {
      const value = req.body?.[field];

      if (value === undefined || value === null || value === '') {
        missingFields.push(field);
        continue;
      }

      if (field.endsWith('Id') && isInvalidId(value)) {
        typeMismatches.push(`${field} חייב להיות מספר שלם חיובי`);
      }

      if (field === 'age' && isInvalidAge(value)) {
        typeMismatches.push(`${field} חייב להיות מספר שלם שאינו שלילי`);
      }
    }

    if (missingFields.length > 0 || typeMismatches.length > 0) {
      const errorMessages = [];
      if (missingFields.length > 0) errorMessages.push(`שדות חסרים: ${missingFields.join(', ')}`);
      if (typeMismatches.length > 0) errorMessages.push(`שגיאות טיפוס: ${typeMismatches.join('; ')}`);

      // [שיפור — מבנה אחיד] שגיאת קלט מוחזרת ישירות בתגובת ApiResponse,
      // ולא דרך next(err) — כך כל תגובות ה-400 במערכת נראות אותו דבר.
      return sendError(res, 400, errorMessages.join(' | '));
    }

    next();
  };
};
