// src/controllers/enrollmentController.js
// שלב ה-async/await (שינוי): כל בקר async וממתין ל-Promise של השירות עם await.
// כל קריאה לשירות עטופה ב-try/catch; ה-catch מעביר את השגיאה ל-handleFailure
// (404/400 עם ההודעה המקורית, או 500 עם "שגיאת שרת פנימית" וכשל בקריאת הקובץ).
import * as enrollmentService from '../services/enrollmentService.js';
import { ApiResponse } from '../utils/apiResponse.js';
// [שיפור] handleFailure הועברה ל-utils — הייתה מועתקת בשלושת הבקרים.
import { handleFailure } from '../utils/errorHandling.js';
import { parseId } from '../utils/parseId.js';

export const getEnrollmentsHandler = async (req, res) => {
  try {
    const data = await enrollmentService.fetchAllEnrollments();
    res.json(ApiResponse.success(data));
  } catch (err) {
    handleFailure(res, err, 'getEnrollments');
  }
};

export const getEnrollmentByIdHandler = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json(ApiResponse.error(400, 'מזהה הנתיב חייב להיות מספר שלם תקין'));
    }

    const data = await enrollmentService.fetchEnrollmentById(id);
    res.json(ApiResponse.success(data));
  } catch (err) {
    handleFailure(res, err, 'getEnrollmentById');
  }
};

export const createEnrollmentHandler = async (req, res) => {
  try {
    const studentId = parseId(req.body?.studentId);
    const courseId = parseId(req.body?.courseId);

    if (studentId === null || courseId === null) {
      return res.status(400).json(ApiResponse.error(400, 'מזהה התלמיד או הקורס אינו תקין'));
    }

    const data = await enrollmentService.addEnrollment(studentId, courseId);
    res.status(201).json(ApiResponse.success(data, 'הרישום לקורס בוצע בהצלחה'));
  } catch (err) {
    handleFailure(res, err, 'createEnrollment');
  }
};

export const updateEnrollmentHandler = async (req, res) => {
  try {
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

    const data = await enrollmentService.editEnrollment(id, nextStudentId, nextCourseId);
    res.json(ApiResponse.success(data, 'הרישום עודכן בהצלחה'));
  } catch (err) {
    handleFailure(res, err, 'updateEnrollment');
  }
};

export const deleteEnrollmentHandler = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json(ApiResponse.error(400, 'מזהה הנתיב חייב להיות מספר שלם תקין'));
    }

    const result = await enrollmentService.removeEnrollment(id);
    res.json(ApiResponse.success(null, result.message));
  } catch (err) {
    handleFailure(res, err, 'deleteEnrollment');
  }
};
