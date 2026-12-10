// [שיפור — מבנה תגובה אחיד] כל תגובות ה-middleware עוברות דרך ApiResponse.error,
// בדיוק כמו הבקרים וה-errorHandler. קודם הן היו אובייקטים ידניים (בלי statusCode).
import { ApiResponse } from '../utils/apiResponse.js';
import { parseId } from '../utils/parseId.js';

// בדיקת כותרת אבטחה כללית
export const checkAuthKey = (req, res, next) => {
  const authKey = req.get('auth-key');
  // [שינוי בשלב ה-env] המפתח הסודי נקרא ממשתני הסביבה במקום להיות כתוב בקוד
  const secretValue = process.env.AUTH_SECRET;

  // [שינוי בשלב ה-env] עצירה בשגיאת שרת אם המפתח לא הוגדר כלל —
  // עדיף להיכשל בקול רם מאשר להשוות מול undefined בשקט
  if (!secretValue) {
    return res.status(500).json(ApiResponse.error(500, 'Server misconfiguration: AUTH_SECRET is not set.'));
  }

  if (!authKey || authKey !== secretValue) {
    return res.status(401).json(ApiResponse.error(401, 'Unauthorized: Missing or invalid auth-key header.'));
  }
  next();
};

// בדיקת הרשאות מנהל
export const requireAdmin = (req, res, next) => {
  // [שיפור — parseId] parseInt("2abc") היה מחזיר 2 ומאשר הרשאה למזהה פסול.
  // parseId מחזיר null לכל קלט שאינו מספר שלם חיובי, ואז מחזירים 403.
  const userId = parseId(req.get('x-user-id'));

  // סימולציית משתמשים (עד שיהיה בסיס נתונים מלא)
  const users = [
    { id: 1, username: "student", role: "user" },
    { id: 2, username: "admin", role: "admin" }
  ];

  const user = users.find(u => u.id === userId);

  if (!user || user.role !== 'admin') {
    return res.status(403).json(ApiResponse.error(403, 'Forbidden: Admin privileges required.'));
  }

  next();
};
