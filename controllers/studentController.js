// src/controllers/studentController.js
// שלב ה-Promise (שינוי): השירות מחזיר Promise, לכן כל בקר משתמש ב-.then()
// לקבלת הנתונים ו-.catch() לטיפול בשגיאות (למשל כשל בקריאת הקובץ).
import * as studentService from '../services/studentService.js';
import { ApiResponse } from '../utils/apiResponse.js';
// [שיפור] handleFailure הועברה ל-utils — הייתה מועתקת בשלושת הבקרים.
import { handleFailure } from '../utils/errorHandling.js';
import { parseId } from '../utils/parseId.js';

// בקר לקבלת כל התלמידים
export const getStudentsHandler = (req, res) => {
  studentService.fetchAllStudents()
    .then((data) => {
      res.json(ApiResponse.success(data));
    })
    .catch((err) => handleFailure(res, err, 'getStudents'));
};

// בקר לקבלת תלמיד בודד לפי מזהה
export const getStudentByIdHandler = (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json(ApiResponse.error(400, 'מזהה הנתיב חייב להיות מספר שלם תקין'));
  }

  studentService.fetchStudentById(id)
    .then((data) => {
      res.json(ApiResponse.success(data));
    })
    .catch((err) => handleFailure(res, err, 'getStudentById'));
};

// בקר ליצירת תלמיד חדש
// [שיפור — ולידציה] הבדיקה חוזרת כאן ולא מסתמכת רק על ה-middleware:
// שם ריק היה נשמר כתלמיד ללא שם, וערך גיל לא תקין (שלילי / לא מספר) — 400.
export const createStudentHandler = (req, res) => {
  const { name, age } = req.body ?? {};

  if (typeof name !== 'string' || name.trim() === '') {
    return res.status(400).json(ApiResponse.error(400, 'שם התלמיד חייב להיות טקסט לא ריק'));
  }

  if (age !== undefined && age !== null && (!Number.isInteger(age) || age < 0)) {
    return res.status(400).json(ApiResponse.error(400, 'גיל התלמיד חייב להיות מספר שלם שאינו שלילי'));
  }

  studentService.addStudent(name.trim(), age)
    .then((data) => {
      res.status(201).json(ApiResponse.success(data, 'התלמיד נוצר בהצלחה'));
    })
    .catch((err) => handleFailure(res, err, 'createStudent'));
};

// בקר לעדכון תלמיד קיים
export const updateStudentHandler = (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json(ApiResponse.error(400, 'מזהה הנתיב חייב להיות מספר שלם תקין'));
  }

  const { name, age } = req.body ?? {};

  if (name !== undefined && (typeof name !== 'string' || name.trim() === '')) {
    return res.status(400).json(ApiResponse.error(400, 'שם התלמיד חייב להיות טקסט לא ריק'));
  }

  if (age !== undefined && age !== null && (!Number.isInteger(age) || age < 0)) {
    return res.status(400).json(ApiResponse.error(400, 'גיל התלמיד חייב להיות מספר שלם שאינו שלילי'));
  }

  studentService.editStudent(id, name?.trim(), age)
    .then((data) => {
      res.json(ApiResponse.success(data, 'נתוני התלמיד עודכנו בהצלחה'));
    })
    .catch((err) => handleFailure(res, err, 'updateStudent'));
};

// בקר למחיקת תלמיד קיים
export const deleteStudentHandler = (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json(ApiResponse.error(400, 'מזהה הנתיב חייב להיות מספר שלם תקין'));
  }

  studentService.removeStudent(id)
    .then((result) => {
      res.json(ApiResponse.success(null, result.message));
    })
    .catch((err) => handleFailure(res, err, 'deleteStudent'));
};
