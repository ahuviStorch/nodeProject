// src/controllers/courseController.js
// שלב ה-Promise (שינוי): הפונקציות כבר לא עוטפות את השירות ב-try/catch סינכרוני,
// אלא משתמשות ב-.then() לקבלת הנתונים מהשירות (שמחזיר Promise),
// וב-.catch() לטיפול בשגיאות (למשל כשל בקריאת הקובץ) והחזרת 500.
import * as courseService from '../services/courseService.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { handleFailure } from '../utils/errorHandling.js';
import { parseId } from '../utils/parseId.js';

// ⚠️ סדר הנתיבים ב-routes/courseRoutes.js: הנתיב הקבוע '/create' רשום
// לפני הנתיב הדינמי '/:id' — ראו את ההסבר בקובץ הנתבים.

// לקבלת כל הקורסים
export const getCoursesHandler = (req, res) => {
  courseService.fetchAllCourses()
    .then((data) => {
      res.json(ApiResponse.success(data));
    })
    .catch((err) => handleFailure(res, err, 'getCourses'));
};

// ליצירת קורס חדש
// [שיפור — ולידציה] הבדיקה חוזרת כאן ולא מסתמכת רק על ה-middleware
// (הנתיב הזה רשום עם middleware אחרים): קורס בלי שם היה נשמר כ-undefined.
export const createCourseHandler = (req, res) => {
  const { name, description } = req.body ?? {};

  if (typeof name !== 'string' || name.trim() === '') {
    return res.status(400).json(ApiResponse.error(400, 'שם הקורס חייב להיות טקסט לא ריק'));
  }

  courseService.addCourse(name.trim(), description)
    .then((data) => {
      res.status(201).json(ApiResponse.success(data, 'הקורס נוצר בהצלחה'));
    })
    .catch((err) => handleFailure(res, err, 'createCourse'));
};

// לעדכון קורס קיים
export const updateCourseHandler = (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json(ApiResponse.error(400, 'מזהה הנתיב חייב להיות מספר שלם תקין'));
  }

  const { name, description } = req.body ?? {};
  if (name !== undefined && (typeof name !== 'string' || name.trim() === '')) {
    return res.status(400).json(ApiResponse.error(400, 'שם הקורס חייב להיות טקסט לא ריק'));
  }

  courseService.editCourse(id, name?.trim(), description)
    .then((data) => {
      res.json(ApiResponse.success(data, 'הקורס עודכן בהצלחה'));
    })
    .catch((err) => handleFailure(res, err, 'updateCourse'));
};

// למחיקת קורס קיים
export const deleteCourseHandler = (req, res) => {
  const id = parseId(req.params.id);

  // בדיקת קלט שנשארת סינכרונית — לא תלויה בקובץ
  if (id === null) {
    return res.status(400).json(ApiResponse.error(400, 'מזהה הנתיב חייב להיות מספר שלם תקין'));
  }

  courseService.removeCourse(id)
    .then((result) => {
      res.json(ApiResponse.success(null, result.message));
    })
    .catch((err) => handleFailure(res, err, 'deleteCourse'));
};

// הרשמת סטודנט לקורס
export const enrollStudentHandler = (req, res) => {
  const courseId = parseId(req.params.id);
  const studentId = parseId(req.body?.studentId);

  if (courseId === null || studentId === null) {
    return res.status(400).json(ApiResponse.error(400, 'מזהה קורס או סטודנט לא תקינים'));
  }

  courseService.enrollStudentToCourse(courseId, studentId)
    .then((data) => {
      res.status(201).json(ApiResponse.success(data, 'הסטודנט נרשם לקורס בהצלחה'));
    })
    .catch((err) => handleFailure(res, err, 'enrollStudent'));
};

// ביטול הרשמת סטודנט מקורס
export const unenrollStudentHandler = (req, res) => {
  const courseId = parseId(req.params.id);
  const studentId = parseId(req.body?.studentId);

  if (courseId === null || studentId === null) {
    return res.status(400).json(ApiResponse.error(400, 'מזהה קורס או סטודנט לא תקינים'));
  }

  courseService.removeStudentFromCourse(courseId, studentId)
    .then((data) => {
      res.json(ApiResponse.success(data, 'הסטודנט הוסר מהקורס בהצלחה'));
    })
    .catch((err) => handleFailure(res, err, 'unenrollStudent'));
};
