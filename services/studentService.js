// src/services/studentService.js
// שלב ה-async/await (שינוי): כל הפונקציות async ומשתמשות ב-await,
// כי שכבת הנתונים קוראת/כותבת לקובץ students.json.
import { STUDENTS_FILE, getStudentsState, updateStudentById, deleteStudentById, updateJsonFile } from '../data/db.js';
import { createRecordWithId } from '../utils/idGenerator.js';
import { removeEntityWithChildren } from './cascadeDelete.js';

// [שיפור] פונקציית עזר אחת ל-404 במקום העתקה בכל פונקציה.
const notFound = (message) => {
  const err = new Error(message);
  err.status = 404;
  return err;
};

// שליפת כל התלמידים
// שלב ה-async/await (שינוי): מחזיר Promise של קריאת הקובץ
export const fetchAllStudents = async () => getStudentsState();

// שליפת תלמיד לפי מזהה
// שלב ה-async/await (שינוי): await על קריאת הקובץ
export const fetchStudentById = async (id) => {
  const students = await getStudentsState();
  const student = students.find(s => s.id === id);
  if (!student) throw notFound(`תלמיד עם מזהה ${id} לא נמצא`); // [שיפור] במקום לבנות שגיאה ידנית
  return student;
};

// הוספת תלמיד חדש לקובץ
// שלב ה-async/await (שינוי): addStudent כבר לא קורא את הקובץ בנפרד לפני ההוספה.
// [תוספת — תור כתיבה] חישוב המזהה וההוספה לקובץ מתבצעים יחד בתור.
export const addStudent = async (name, age) =>
  createRecordWithId(STUDENTS_FILE, updateJsonFile, () => ({
    name,
    age: age ?? null
  }));

// עדכון נתוני תלמיד קיים
// שלב ה-async/await (שינוי): עדכון בקובץ
// [שיפור — עדכון לפי מזהה] החיפוש והעדכון מתבצעים יחד בתור, לפי id.
export const editStudent = async (id, name, age) => {
  const updatedStudent = await updateStudentById(id, (existing) => ({
    ...existing,
    name: name ?? existing.name,
    age: age ?? existing.age // הגנה מפני באג הערך 0
  }));

  // null = הרשומה כבר אינה קיימת
  if (!updatedStudent) throw notFound(`תלמיד עם מזהה ${id} לא נמצא לעדכון`);
  return updatedStudent;
};

// מחיקת תלמיד ומחיקה משורשרת של כל הרישומים שלו
// שלב ה-async/await (שינוי): מחיקה מקובץ התלמידים, ומחיקה גורפת מקובץ הרישומים.
// [שיפור — סדר פעולות] קודם נמחק התלמיד ואז הרישומים. אם המחיקה השנייה
// נכשלה — נשארו רשומות שמצביעות על תלמיד שכבר לא קיים. כעת הרישומים
// נמחקים תחילה: אם משהו נכשל, התלמיד עדיין קיים והנתונים עקביים.
// [שיפור — קוד כפול] הלוגיקה זהה לחלוטין למחיקת קורס, ולכן מועברת
// לאותו removeEntityWithChildren (ראו את הפירוט שלו ב-courseService).
// שלב 1: מחיקה משורשרת של הרישומים. שלב 2: מחיקת התלמיד עצמו — לפי מזהה, בתור.
// הערה: fetchStudentById כאן הוסר — removeEntityWithChildren מחזיר 404
// כבר כשהישות אינה קיימת (null מהמחיקה).
export const removeStudent = async (id) =>
  removeEntityWithChildren({
    id,
    label: 'תלמיד',
    successMessage: 'התלמיד והרישומים המשויכים אליו נמחקו בהצלחה',
    field: 'studentId',
    deleteEntity: deleteStudentById
  });
