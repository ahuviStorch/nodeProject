// src/controllers/enrollmentController.js
// שלב ה-Promise (שינוי): השירות מחזיר Promise, לכן כל בקר משתמש ב-.then()
// לקבלת הנתונים ו-.catch() לטיפול בשגיאות (למשל כשל בקריאת הקובץ).
import * as enrollmentService from '../services/enrollmentService.js';
import { ApiResponse } from '../utils/apiResponse.js';
// [שיפור] handleFailure הועברה ל-utils — הייתה מועתקת בשלושת הבקרים.
import { handleFailure } from '../utils/errorHandling.js';
import { parseId } from '../utils/parseId.js';

export const getEnrollmentsHandler = (req, res) => {
  enrollmentService.fetchAllEnrollments()
    .then((data) => {
      res.json(ApiResponse.success(data));
    })
    .catch((err) => handleFailure(res, err, 'getEnrollments'));
};

export const getEnrollmentByIdHandler = (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json(ApiResponse.error(400, 'מזהה הנתיב חייב להיות מספר שלם תקין'));
  }

  enrollmentService.fetchEnrollmentById(id)
    .then((data) => {
      res.json(ApiResponse.success(data));
    })
    .catch((err) => handleFailure(res, err, 'getEnrollmentById'));
};

export const createEnrollmentHandler = (req, res) => {
  const studentId = parseId(req.body?.studentId);
  const courseId = parseId(req.body?.courseId);

  if (studentId === null || courseId === null) {
    return res.status(400).json(ApiResponse.error(400, 'מזהה התלמיד או הקורס אינו תקין'));
  }

  enrollmentService.addEnrollment(studentId, courseId)
    .then((data) => {
      res.status(201).json(ApiResponse.success(data, 'הרישום לקורס בוצע בהצלחה'));
    })
    .catch((err) => handleFailure(res, err, 'createEnrollment'));
};

export const updateEnrollmentHandler = (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json(ApiResponse.error(400, 'מזהה הנתיב חייב להיות מספר שלם תקין'));
  }

  const { studentId, courseId } = req.body ?? {};

  // undefined/null = לא נשלח, ולכן לא משתנה. ערך שנשלח — חייב להיות מזהה תקין.
  const nextStudentId = studentId === undefined || studentId === null ? undefined : parseId(studentId);
  const nextCourseId = courseId === undefined || courseId === null ? undefined : parseId(courseId);

  if (nextStudentId === null || nextCourseId === null) {
    return res.status(400).json(ApiResponse.error(400, 'מזהה התלמיד או הקורס אינו תקין'));
  }

  enrollmentService.editEnrollment(id, nextStudentId, nextCourseId)
    .then((data) => {
      res.json(ApiResponse.success(data, 'הרישום עודכן בהצלחה'));
    })
    .catch((err) => handleFailure(res, err, 'updateEnrollment'));
};

export const deleteEnrollmentHandler = (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json(ApiResponse.error(400, 'מזהה הנתיב חייב להיות מספר שלם תקין'));
  }

  enrollmentService.removeEnrollment(id)
    .then((result) => {
      res.json(ApiResponse.success(null, result.message));
    })
    .catch((err) => handleFailure(res, err, 'deleteEnrollment'));
};
