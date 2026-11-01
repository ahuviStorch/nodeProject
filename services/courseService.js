// src/services/courseService.js
// שלב ה-Promise (שינוי): שכבת השירות הופכת ל-async, כי שכבת הנתונים
// מחזירה כעת Promise (קריאה/כתיבה לקבצים). כל פונקציה מחזירה Promise,
// ושגיאות (404 וכו') נדחות (reject) ומגיעות אל ה-.catch() בבקר.
import { COURSES_FILE, getCoursesState, updateCourseById, deleteCourseById, updateJsonFile } from '../data/db.js';
import { createRecordWithId } from '../utils/idGenerator.js';
import { removeEntityWithChildren } from './cascadeDelete.js';
import * as enrollmentService from './enrollmentService.js';

// [שיפור] פונקציית עזר אחת ל-404 במקום העתקה בכל פונקציה — פחות קוד, פחות סיכוי לטעות.
const notFound = (message) => {
  const err = new Error(message);
  err.status = 404;
  return err;
};

// [שיפור — מחיקה משורשרת במקום אחד] הפונקציה removeEntityWithChildren
// (שקודם הייתה מועתקת כאן וב-studentService) הועברה ל-services/cascadeDelete.js
// — קובץ משותף לשני השירותים, כדי שלא ייווצר ייבוא מעגלי ביניהם.

// שלב ה-Promise (שינוי): await על Promise של קריאת הקובץ
export const fetchAllCourses = () => getCoursesState();

// שלב ה-Promise (שינוי): await על קריאת הקובץ לפני החיפוש
export const fetchCourseById = async (id) => {
  const courses = await getCoursesState();
  const course = courses.find(c => c.id === id);
  if (!course) throw notFound(`קורס עם מזהה ${id} לא נמצא`); // [שיפור] במקום לבנות שגיאה ידנית
  return course;
};

// שלב ה-Promise (שינוי): addCourse כבר לא קורא את הקובץ בנפרד לפני ההוספה.
// [תוספת — תור כתיבה] חישוב המזהה וההוספה לקובץ מתבצעים יחד בתור,
// כדי ששתי בקשות במקביל לא יקבלו את אותו id.
export const addCourse = (name, description) =>
  createRecordWithId(COURSES_FILE, updateJsonFile, () => ({
    name,
    description: description || ''
  }));

// שלב ה-Promise (שינוי): עדכון בקובץ
// [שיפור — עדכון לפי מזהה] אין יותר findIndex מחוץ לתור. ה-Service שולח את
// המזהה, והחיפוש והעדכון מתבצעים יחד בתור — כך האינדקס לא יכול "להחליק".
export const editCourse = async (id, name, description) => {
  const updatedCourse = await updateCourseById(id, (existing) => ({
    ...existing,
    name: name ?? existing.name,
    description: description ?? existing.description
  }));

  // null = הקורס לא נמצא / נמחק מבקשה מקבילה בזמן ההמתנה
  if (!updatedCourse) throw notFound(`קורס עם מזהה ${id} לא נמצא לעדכון`);
  return updatedCourse;
};

// מחיקת קורס ומחיקה משורשרת (Cascading) של הרישומים אליו באופן בטוח
// שלב ה-Promise (שינוי): המחיקה המשורשרת מתבצעת בקובץ enrollments.json.
// [שיפור — מחיקה לפי מזהה] המחיקה עצמה קורית בתור לפי id, ולא לפי אינדקס
// שנמצא מראש. אין יותר קריאת קובץ מיותרת לפני המחיקה.
// [שיפור — קוד כפול] הלוגיקה זהה לחלוטין למחיקת תלמיד, ולכן מועברת
// לאותה פונקציית עזר (removeEntityWithChildren) — תיקון אחד, שני שימושים.
export const removeCourse = (id) =>
  removeEntityWithChildren({
    id,
    label: 'קורס',
    successMessage: 'הקורס והרישומים המשויכים אליו נמחקו בהצלחה',
    field: 'courseId',
    deleteEntity: deleteCourseById
  });

// הרשמת סטודנט לקורס (עוברת דרך שירות הרישומים, שמותאם גם הוא ל-Promise)
export const enrollStudentToCourse = async (courseId, studentId) => {
  // שלב ה-Promise (שינוי): await על שירות הרישום (קורא/כותב לקבצים)
  return enrollmentService.addEnrollment(studentId, courseId);
};

export const removeStudentFromCourse = async (courseId, studentId) => {
  // [שיפור — חיפוש ומחיקה בתור אחד] קודם הייתה כאן קריאה, חיפוש, ואז מחיקה
  // בנפרד — בין השלבים בקשה מקבילה הייתה יכולה לשנות את הנתונים, והמחיקה
  // הייתה פוגעת ברישום שאינו זה שנמצא. כעת הזוג (תלמיד + קורס) נמחק
  // באטומיות בתוך התור של קובץ הרישומים.
  return enrollmentService.removeEnrollmentByPair(studentId, courseId);
};
