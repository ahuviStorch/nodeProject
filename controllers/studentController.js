// src/controllers/studentController.js
// שלב ה-async/await (שינוי): כל בקר async וממתין ל-Promise של השירות עם await.
// כל קריאה לשירות עטופה ב-try/catch; ה-catch מעביר את השגיאה ל-handleFailure
// (404 עם ההודעה המקורית, או 500 עם "שגיאת שרת פנימית" וכשל בקריאת הקובץ).
import * as studentService from '../services/studentService.js';
import { ApiResponse } from '../utils/apiResponse.js';
// [שיפור] handleFailure הועברה ל-utils — הייתה מועתקת בשלושת הבקרים.
import { handleFailure } from '../utils/errorHandling.js';
import { parseId } from '../utils/parseId.js';

// בקר לקבלת כל התלמידים
export const getStudentsHandler = async (req, res) => {
  try {
    const data = await studentService.fetchAllStudents();
    res.json(ApiResponse.success(data));
  } catch (err) {
    handleFailure(res, err, 'getStudents');
  }
};

// בקר לקבלת תלמיד בודד לפי מזהה
export const getStudentByIdHandler = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json(ApiResponse.error(400, 'מזהה הנתיב חייב להיות מספר שלם תקין'));
    }

    const data = await studentService.fetchStudentById(id);
    res.json(ApiResponse.success(data));
  } catch (err) {
    handleFailure(res, err, 'getStudentById');
  }
};

// בקר ליצירת תלמיד חדש
// [שיפור — ולידציה] הבדיקה חוזרת כאן ולא מסתמכת רק על ה-middleware:
// שם ריק היה נשמר כתלמיד ללא שם, וערך גיל לא תקין (שלילי / לא מספר) — 400.
export const createStudentHandler = async (req, res) => {
  try {
    const { name, age } = req.body ?? {};

    if (typeof name !== 'string' || name.trim() === '') {
      return res.status(400).json(ApiResponse.error(400, 'שם התלמיד חייב להיות טקסט לא ריק'));
    }

    if (age !== undefined && age !== null && (!Number.isInteger(age) || age < 0)) {
      return res.status(400).json(ApiResponse.error(400, 'גיל התלמיד חייב להיות מספר שלם שאינו שלילי'));
    }

    const data = await studentService.addStudent(name.trim(), age);
    res.status(201).json(ApiResponse.success(data, 'התלמיד נוצר בהצלחה'));
  } catch (err) {
    handleFailure(res, err, 'createStudent');
  }
};

// בקר לעדכון תלמיד קיים
export const updateStudentHandler = async (req, res) => {
  try {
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

    const data = await studentService.editStudent(id, name?.trim(), age);
    res.json(ApiResponse.success(data, 'נתוני התלמיד עודכנו בהצלחה'));
  } catch (err) {
    handleFailure(res, err, 'updateStudent');
  }
};

// בקר למחיקת תלמיד קיים
export const deleteStudentHandler = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json(ApiResponse.error(400, 'מזהה הנתיב חייב להיות מספר שלם תקין'));
    }

    const result = await studentService.removeStudent(id);
    res.json(ApiResponse.success(null, result.message));
  } catch (err) {
    handleFailure(res, err, 'deleteStudent');
  }
};
