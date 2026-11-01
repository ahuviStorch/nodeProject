// src/middlewares/validation.js
import { ApiResponse } from '../utils/apiResponse.js';

export const validateFields = (requiredFields) => {
  return (req, res, next) => {
    const missingFields = [];
    const typeMismatches = [];

    for (const field of requiredFields) {
      const value = req.body[field];

      if (value === undefined || value === null || value === '') {
        missingFields.push(field);
        continue;
      }

      if (field.endsWith('Id') || field === 'age') {
        if (typeof value !== 'number' || Number.isNaN(value)) {
          typeMismatches.push(`${field} חייב להיות מספר תקין`);
        }
      }
    }

    if (missingFields.length > 0 || typeMismatches.length > 0) {
      const errorMessages = [];
      if (missingFields.length > 0) errorMessages.push(`שדות חסרים: ${missingFields.join(', ')}`);
      if (typeMismatches.length > 0) errorMessages.push(`שגיאות טיפוס: ${typeMismatches.join('; ')}`);

      // [שיפור — מבנה אחיד] שגיאת קלט מוחזרת ישירות בתגובת ApiResponse,
      // ולא דרך next(err) — כך כל תגובות ה-400 במערכת נראות אותו דבר.
      return res.status(400).json(ApiResponse.error(400, errorMessages.join(' | ')));
    }

    next();
  };
};