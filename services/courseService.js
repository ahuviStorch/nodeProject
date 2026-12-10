// src/services/courseService.js
// שלב ה-async/await (שינוי): שכבת השירות async, כי שכבת הנתונים קוראת/כותבת
// לקבצים ומחזירה Promise. כל פונקציה שממתינה לפעולת קובץ כתובה עם await,
// ושגיאות (404 וכו') נזרקות ב-throw ומגיעות ל-try/catch של הבקר.
import { COURSES_FILE, getCoursesState, updateCourseById, deleteCourseById, updateJsonFile } from '../data/db.js';
import { createRecordWithId } from '../utils/idGenerator.js';
import { notFound } from '../utils/errorHandling.js';
import { removeEntityWithChildren } from './cascadeDelete.js';
import * as enrollmentService from './enrollmentService.js';

// [שיפור] notFound הועברה ל-utils/errorHandling.js — הייתה מועתקת באותה צורה
// ב-courseService, ב-studentService וב-cascadeDelete.

// [שיפור — מחיקה משורשרת במקום אחד] הפונקציה removeEntityWithChildren
// (שקודם הייתה מועתקת כאן וב-studentService) הועברה ל-services/cascadeDelete.js
// — קובץ משותף לשני השירותים, כדי שלא ייווצר ייבוא מעגלי ביניהם.

// שלב ה-async/await (שינוי): אין צורך ב-await כאן — מחזירים את ה-Promise
// של קריאת הקובץ ישירות, וה-await שלו מתבצע אצל הקורא (הבקר).
export const fetchAllCourses = async () => getCoursesState();

// שלב ה-async/await (שינוי): await על קריאת הקובץ לפני החיפוש
export const fetchCourseById = async (id) => {
  const courses = await getCoursesState();
  const course = courses.find(c => c.id === id);
  if (!course) throw notFound(`קורס עם מזהה ${id} לא נמצא`); // [שיפור] במקום לבנות שגיאה ידנית
  return course;
};

// שלב ה-async/await (שינוי): addCourse כבר לא קורא את הקובץ בנפרד לפני ההוספה.
// [תוספת — תור כתיבה] חישוב המזהה וההוספה לקובץ מתבצעים יחד בתור,
// כדי ששתי בקשות במקביל לא יקבלו את אותו id.
export const addCourse = async (name, description) =>
  createRecordWithId(COURSES_FILE, updateJsonFile, () => ({
    name,
    description: description || ''
  }));

// שלב ה-async/await (שינוי): עדכון בקובץ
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
// שלב ה-async/await (שינוי): המחיקה המשורשרת מתבצעת בקובץ enrollments.json.
// [שיפור — מחיקה לפי מזהה] המחיקה עצמה קורית בתור לפי id, ולא לפי אינדקס
// שנמצא מראש. אין יותר קריאת קובץ מיותרת לפני המחיקה.
// [שיפור — קוד כפול] הלוגיקה זהה לחלוטין למחיקת תלמיד, ולכן מועברת
// לאותה פונקציית עזר (removeEntityWithChildren) — תיקון אחד, שני שימושים.
export const removeCourse = async (id) =>
  removeEntityWithChildren({
    id,
    label: 'קורס',
    successMessage: 'הקורס והרישומים המשויכים אליו נמחקו בהצלחה',
    field: 'courseId',
    deleteEntity: deleteCourseById
  });

// הרשמת סטודנט לקורס (עוברת דרך שירות הרישומים, שמותאם גם הוא ל-Promise)
// [הערה — נשמר בכוונה] הפונקציה היא מעטפת דקה ל-enrollmentService.
// היא קיימת כדי שהבקר "ידבר" בשפת הקורסים (קורס + תלמיד) ולא ישנה
// ייבוא אם שירות הרישומים יתפצל/ישתנה בהמשך.
export const enrollStudentToCourse = async (courseId, studentId) => {
  // שלב ה-async/await (שינוי): await על שירות הרישום (קורא/כותב לקבצים)
  return enrollmentService.addEnrollment(studentId, courseId);
};

export const removeStudentFromCourse = async (courseId, studentId) => {
  // [שיפור — חיפוש ומחיקה בתור אחד] קודם הייתה כאן קריאה, חיפוש, ואז מחיקה
  // בנפרד — בין השלבים בקשה מקבילה הייתה יכולה לשנות את הנתונים, והמחיקה
  // הייתה פוגעת ברישום שאינו זה שנמצא. כעת הזוג (תלמיד + קורס) נמחק
  // באטומיות בתוך התור של קובץ הרישומים.
  return enrollmentService.removeEnrollmentByPair(studentId, courseId);
};
