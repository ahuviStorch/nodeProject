// src/controllers/courseController.js
// שלב ה-async/await (שינוי): כל בקר הוא async, ממתין ל-Promise של השירות
// עם await, וכל קריאה לשירות עטופה ב-try/catch. אין יותר .then()/.catch().
// ה-catch מעביר את השגיאה ל-handleFailure, שמחזיר:
//   • 400/404 — עם הודעת השגיאה המקורית (למשל "הקורס לא נמצא").
//   • כל שגיאה אחרת (כשל בקריאת/כתיבת הקובץ, JSON פגום) — 500 עם פירוט קצר.
import * as courseService from '../services/courseService.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { handleFailure } from '../utils/errorHandling.js';
import { parseId } from '../utils/parseId.js';

// ⚠️ סדר הנתיבים ב-routes/courseRoutes.js: הנתיב הקבוע '/create' רשום
// לפני הנתיב הדינמי '/:id' — ראו את ההסבר בקובץ הנתבים.

// לקבלת כל הקורסים
export const getCoursesHandler = async (req, res) => {
  try {
    const data = await courseService.fetchAllCourses();
    res.json(ApiResponse.success(data));
  } catch (err) {
    // כשל בקריאת הקובץ מגיע לכאן — handleFailure מחזיר 500
    handleFailure(res, err, 'getCourses');
  }
};

// ליצירת קורס חדש
// [שיפור — ולידציה] הבדיקה חוזרת כאן ולא מסתמכת רק על ה-middleware
// (הנתיב הזה רשום עם middleware אחרים): קורס בלי שם היה נשמר כ-undefined.
export const createCourseHandler = async (req, res) => {
  try {
    const { name, description } = req.body ?? {};

    if (typeof name !== 'string' || name.trim() === '') {
      return res.status(400).json(ApiResponse.error(400, 'שם הקורס חייב להיות טקסט לא ריק'));
    }

    const data = await courseService.addCourse(name.trim(), description);
    res.status(201).json(ApiResponse.success(data, 'הקורס נוצר בהצלחה'));
  } catch (err) {
    handleFailure(res, err, 'createCourse');
  }
};

// לעדכון קורס קיים
export const updateCourseHandler = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json(ApiResponse.error(400, 'מזהה הנתיב חייב להיות מספר שלם תקין'));
    }

    const { name, description } = req.body ?? {};
    if (name !== undefined && (typeof name !== 'string' || name.trim() === '')) {
      return res.status(400).json(ApiResponse.error(400, 'שם הקורס חייב להיות טקסט לא ריק'));
    }

    const data = await courseService.editCourse(id, name?.trim(), description);
    res.json(ApiResponse.success(data, 'הקורס עודכן בהצלחה'));
  } catch (err) {
    handleFailure(res, err, 'updateCourse');
  }
};

// למחיקת קורס קיים
export const deleteCourseHandler = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json(ApiResponse.error(400, 'מזהה הנתיב חייב להיות מספר שלם תקין'));
    }

    const result = await courseService.removeCourse(id);
    res.json(ApiResponse.success(null, result.message));
  } catch (err) {
    handleFailure(res, err, 'deleteCourse');
  }
};

// הרשמת סטודנט לקורס
export const enrollStudentHandler = async (req, res) => {
  try {
    const courseId = parseId(req.params.id);
    const studentId = parseId(req.body?.studentId);

    if (courseId === null || studentId === null) {
      return res.status(400).json(ApiResponse.error(400, 'מזהה קורס או סטודנט לא תקינים'));
    }

    const data = await courseService.enrollStudentToCourse(courseId, studentId);
    res.status(201).json(ApiResponse.success(data, 'הסטודנט נרשם לקורס בהצלחה'));
  } catch (err) {
    handleFailure(res, err, 'enrollStudent');
  }
};

// ביטול הרשמת סטודנט מקורס
export const unenrollStudentHandler = async (req, res) => {
  try {
    const courseId = parseId(req.params.id);
    const studentId = parseId(req.body?.studentId);

    if (courseId === null || studentId === null) {
      return res.status(400).json(ApiResponse.error(400, 'מזהה קורס או סטודנט לא תקינים'));
    }

    const data = await courseService.removeStudentFromCourse(courseId, studentId);
    res.json(ApiResponse.success(data, 'הסטודנט הוסר מהקורס בהצלחה'));
  } catch (err) {
    handleFailure(res, err, 'unenrollStudent');
  }
};
