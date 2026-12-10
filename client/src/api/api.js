// src/api/api.js
// ============================================================
// שכבת התקשורת היחידה בין הריאקט לשרת האקספרס.
// כל קריאה ל-API עוברת דרך הקובץ הזה — כדי שלכל הדפים יהיו:
//   • אותה כתובת בסיס (/api, דרך ה-proxy של Vite),
//   • אותו טיפול בכותרות (Content-Type + אימות),
//   • אותו טיפול בשגיאות,
//   • ומבנה הנתונים המדויק של השרת: { success, message, data }.
//
// כתובת הבסיס: '/api' — Vite (dev) מעביר אותה לשרת על localhost:3000.
// בפריסה אמיתית מגדירים VITE_API_BASE=https://example.com/api.
// ============================================================

const BASE_URL = import.meta.env.VITE_API_BASE || '/api';

// ⚠️ שמות כותרות האימות — בדיוק כמו middlewares/authMiddleware.js בשרת:
//   auth-key   → נבדק מול AUTH_SECRET (כל הנתיבים המוגנים)
//   x-user-id  → מזהה המשתמש; 2 = מנהל, 1 = משתמש רגיל (סימולציה בשרת)
// עדיין לא נשלחות — זה מגיע בשלב ההתחברות. השם כאן מוכן כדי שלא נסתור.
export const AUTH_HEADERS = {
  key: 'auth-key',
  user: 'x-user-id',
};

/**
 * הבקשה הבסיסית. מחזירה את כל מעטפת התגובה: { success, message, data }.
 * בשגיאה — זורקת שגיאה עם ההודעה המדויקת שהשרת החזיר בעברית.
 *
 * ⚠️ זו הפונקציה היחידה שמוגדרת. אין "request" שמחזיר רק data —
 * כדי שלא יהיו שני סוגי תשובות, וכל הקוראים יודעים שהתשובה היא המעטפת.
 * @param {string} path  נתיב יחסי, למשל '/students' או '/courses/1'
 * @param {object} [options]
 * @param {'GET'|'POST'|'PUT'|'DELETE'} [options.method='GET']
 * @param {object} [options.body]  נשלח כ-JSON; express.json() בשרת מפרסר אותו ל-req.body
 */
export async function request(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    // כשל רשת: השרת לא רץ, ה-proxy לא מוגדר, או שהדפדפן חסם
    // השרת כבוי / ה-proxy לא עובד. הסימון network אומר "לא הגענו לשרת"
    // (לעומת הודעת שגיאה שהשרת עצמו שלח).
    const err = new Error('לא ניתן להתחבר לשרת. בדקו שהוא פועל.');
    err.kind = 'network';
    throw err;
  }

  // 204 (אין תוכן) — הגוף ריק; כל השאר אמור להיות JSON
  const json = response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok || json?.success === false) {
    const err = new Error(json?.message || `שגיאה ${response.status}`);
    err.status = response.status;      // 400 / 401 / 403 / 404 / 500
    // 5xx = תקלה בשרת; 4xx = בקשה לא תקינה (ולידציה, לא נמצא, הרשאה)
    err.kind = response.status >= 500 ? 'server' : 'client';
    throw err;
  }

  // מעטפת התגובה האחידה של utils/apiResponse.js: { success, message, data }
  // 204 (אין גוף: אין במסד כלום) — מחזירים null. כל השאר מחזירים את המעטפת.
  return json;
}

// ------------------------------------------------------------
// students — נתיבי הבסיס: /api/students (routes/studentRoutes.js)
// שדות: id (number), name (string), age (number | null)
// ------------------------------------------------------------
export const studentsApi = {
  list: () => request('/students'),
  getById: (id) => request(`/students/${id}`),
  // name חובה (טקסט לא ריק), age אופציונלי: מספר שלם >= 0
  create: ({ name, age }) => request('/students', { method: 'POST', body: { name, age } }),
  update: (id, patch) => request(`/students/${id}`, { method: 'PUT', body: patch }),
  // מחיקה משורשרת — השרת מוחק גם את כל ההרשמות של התלמיד
  remove: (id) => request(`/students/${id}`, { method: 'DELETE' }),
};

// ------------------------------------------------------------
// courses — נתיבי הבסיס: /api/courses (routes/courseRoutes.js)
// שדות: id (number), name (string), description (string)
// 🔒 create/update/delete דורשים auth-key + x-user-id של מנהל
// 🔒 enroll/unenroll דורשים auth-key בלבד
// ------------------------------------------------------------
export const coursesApi = {
  list: () => request('/courses'),
  // דורש כותרות אימות — ייכשל עד שלב ההתחברות
  create: ({ name, description }) =>
    request('/courses/create', { method: 'POST', body: { name, description } }),
  update: (id, patch) => request(`/courses/${id}`, { method: 'PUT', body: patch }),
  remove: (id) => request(`/courses/${id}`, { method: 'DELETE' }),
  // גוף הבקשה: { studentId } — number או מחרוזת של מספר חיובי
  enroll: (courseId, studentId) =>
    request(`/courses/${courseId}/enroll`, { method: 'POST', body: { studentId } }),
  unenroll: (courseId, studentId) =>
    request(`/courses/${courseId}/unenroll`, { method: 'DELETE', body: { studentId } }),
};

// ------------------------------------------------------------
// enrollments — נתיבי הבסיס: /api/enrollments (routes/enrollmentRoutes.js)
// שדות: id (number), studentId (number), courseId (number)
// המחיקה מחזירה data=null + message ("הרישום בוטל ונמחק בהצלחה") —
// ההודעה נקראת מהמעטפת.
// ------------------------------------------------------------
export const enrollmentsApi = {
  list: () => request('/enrollments'),
  getById: (id) => request(`/enrollments/${id}`),
  // שניהם חובה; השרת מחזיר 400 אם התלמיד או הקורס אינם קיימים
  create: ({ studentId, courseId }) =>
    request('/enrollments', { method: 'POST', body: { studentId, courseId } }),
  update: (id, patch) => request(`/enrollments/${id}`, { method: 'PUT', body: patch }),
  remove: (id) => request(`/enrollments/${id}`, { method: 'DELETE' }),
};
