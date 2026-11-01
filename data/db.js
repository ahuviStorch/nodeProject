// src/data/db.js
// ============================================================
// שלב ה-Promise (שינוי): שכבת הנתונים עברה ממערכים בזיכרון (In-Memory)
// לקבצי JSON פיזיים. השליפה קוראת מהקובץ, וכל הוספה/עדכון/מחיקה
// כותבת את המערך המעודכן חזרה לקובץ.
// כל הפונקציות מחזירות Promise (async/await), כי פעולות קבצים אסינכרוניות.
// ============================================================
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// נתיבים מוחלטים לקבצי ה-JSON (עובד גם כשמריצים את השרת מתיקייה אחרת)
const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const COURSES_FILE = path.join(__dirname, 'courses.json');
export const STUDENTS_FILE = path.join(__dirname, 'students.json');
export const ENROLLMENTS_FILE = path.join(__dirname, 'enrollments.json');

// שלב ה-Promise (הוספה): קריאת מערך שלם מקובץ JSON.
// fs.promises.readFile מחזיר Promise, לכן הפונקציה async ומחזירה Promise.
export const readJsonFile = async (filePath) => {
  // readFile מחזיר Buffer -> ממירים למחרוזת, ואז מפרסרים ל-JSON
  const content = await fs.readFile(filePath, 'utf-8');
  return JSON.parse(content);
};

// שלב ה-Promise (הוספה): כתיבה בפועל של מערך שלם לקובץ JSON.
// JSON.stringify עם הזחה של 2 רווחים כדי שהקובץ יישאר קריא לאדם.
const writeFileDirectly = (filePath, data) =>
  fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');

// ============================================================
// [תוספת — שלב ה-Promise: תור (Queue) אחד לכל קובץ]
// הבעיה (Lost Update): שתי בקשות מגיעות יחד, שתיהן קוראות את הקובץ
// (2 רשומות), שתיהן מוסיפות רשומה, ומי שכתב אחרון דורס את הקודם —
// רשומה נעלמה למרות ששתי הבקשות קיבלו 201.
// הפתרון: כל פעולת קריאה-שינוי-כתיבה מקבלת "רשות" מתור (Mutex) לכל קובץ.
// בקשה שמגיעה בזמן שהתור תפוס ממתינה, והפעולות רצות אחת אחרי השנייה
// בסדר הגעה (FIFO) — כך אין דריסה של נתונים.
// הערה: קריאות לתצוגה (GET) לא עוברות בתור — הן רק קוראות ואינן משנות דבר.
// ============================================================
const queues = new Map(); // filePath -> ה-Promise של סוף התור

const lockFile = (filePath, task) => {
  // אם אין תור פעיל — מתחילים מיד; אחרת ממתינים לסיומו
  const previous = queues.get(filePath) ?? Promise.resolve();

  // ממשיכים גם אם הפעולה הקודמת נכשלה (שגיאת קריאת קובץ וכו'),
  // כדי ששגיאה אחת לא "תתקע" את התור לנצח.
  const current = previous.then(task, task);

  // הכניסה בתור מסמנת "סיום" בין אם בהצלחה ובין אם בשגיאה — ה-.catch הריק
  // מכוון רק כדי שלא ייווצר Promise שנדחה ללא טיפול. השגיאה עצמה
  // מוחזרת למזמין דרך `current` ומגיעה ל-.catch() בבקר.
  queues.set(filePath, current.catch(() => {}));

  return current;
};

// [תוספת — שלב ה-Promise: קריאה בתור] קריאה שמשמשת לבדיקה לפני כתיבה
// (למשל: "האם התלמיד והקורס קיימים?") עוברת גם היא בתור של אותו קובץ —
// כך לא יקרה מצב שבו הרשומה נבדקה ואז נמחקה מבקשה מקבילה לפני הכתיבה שלנו.
export const readJsonFileLocked = (filePath) => lockFile(filePath, () => readJsonFile(filePath));

// [תוספת — תור כתיבה] קריאה-שינוי-כתיבה אטומית: כל השלושה מתבצעים תחת
// נעילה אחת, כך שאף בקשה אחרת לא קוראת את הקובץ בין הקריאה שלנו לכתיבה שלנו.
// normalize מקבל את המערך העדכני ומחזיר { records: המערך החדש, result: ערך להחזרה }.
export const updateJsonFile = (filePath, normalize) =>
  lockFile(filePath, async () => {
    const records = await readJsonFile(filePath);
    const { records: updated, result } = await normalize(records);
    await writeFileDirectly(filePath, updated);
    return result;
  });

// שלב ה-Promise (שינוי): Getters קודמים החזירו מערך סינכרוני;
// כעת הם מחזירים Promise שמסתיים כאשר הקובץ נקרא.
export const getCoursesState = () => readJsonFile(COURSES_FILE);
export const getStudentsState = () => readJsonFile(STUDENTS_FILE);
export const getEnrollmentsState = () => readJsonFile(ENROLLMENTS_FILE);

// [שיפור — ניקוי קוד מת] הוסרו מכאן הפונקציות saveCourse/saveStudent/saveEnrollment
// ו-updateByIndex/deleteByIndex עם ה-export-ים שלהם (update*State / delete*FromState /
// writeJsonFile): כולן לא היו מיובאות לשום מקום לאחר המעבר לעדכון/מחיקה לפי
// מזהה. הוספת רשומה מתבצעת כעת דרך createRecordWithId (utils/idGenerator.js),
// שעוטפת את updateJsonFile באותו תור.

// [שיפור — תור כתיבה: עדכון/מחיקה לפי מזהה]
// הבעיה (בגרסה הקודמת): עדכון/מחיקה לפי אינדקס קיבלו אינדקס שהתגלה *לפני* הכניסה לתור.
// אם התור מתעכב (בקשה אחרת באמצע) והמערך משתנה, האינדקס יכול "להחליק"
// לרשומה אחרת — ערכו נראה "חוקי" ולכן בדיקת ה-null לא תתפוס את הטעות.
// הפתרון: מוסרים רק את המזהה, והחיפוש עצמו מתבצע בתוך התור, על המערך
// העדכני. אם המזהה כבר לא קיים — מחזירים null (ומשם ה-Service מחזיר 404).
const updateById = (filePath, id, buildUpdated) =>
  updateJsonFile(filePath, (records) => {
    const index = records.findIndex((record) => record.id === id);
    if (index === -1) return { records, result: null };
    const next = [...records];
    next[index] = buildUpdated(records[index]);
    return { records: next, result: next[index] };
  });

const deleteById = (filePath, id) =>
  updateJsonFile(filePath, (records) => {
    const exists = records.some((record) => record.id === id);
    if (!exists) return { records, result: null };
    return { records: records.filter((record) => record.id !== id), result: true };
  });

export const updateCourseById = (id, buildUpdated) =>
  updateById(COURSES_FILE, id, buildUpdated);

export const updateStudentById = (id, buildUpdated) =>
  updateById(STUDENTS_FILE, id, buildUpdated);

export const updateEnrollmentById = (id, buildUpdated) =>
  updateById(ENROLLMENTS_FILE, id, buildUpdated);

export const deleteCourseById = (id) => deleteById(COURSES_FILE, id);
export const deleteStudentById = (id) => deleteById(STUDENTS_FILE, id);
export const deleteEnrollmentById = (id) => deleteById(ENROLLMENTS_FILE, id);

// [שיפור — תור כתיבה: מחיקת רישום לפי זוג] ביטול הרשמה מזוהה לפי
// "תלמיד + קורס" ולא לפי מזהה רישום, ולכן החיפוש והמחיקה מתבצעים יחד
// בתור — בלי חלון זמן שבו הנתונים משתנים בין החיפוש למחיקה.
export const deleteEnrollmentByPair = (studentId, courseId) =>
  updateJsonFile(ENROLLMENTS_FILE, (enrollments) => {
    const matches = (e) => e.studentId === studentId && e.courseId === courseId;
    if (!enrollments.some(matches)) return { records: enrollments, result: null };
    return { records: enrollments.filter((e) => !matches(e)), result: true };
  });

// שלב ה-Promise (הוספה): מחיקה גורפת של כל הרישומים השייכים לישות (מחיקה משורשרת).
// [תוספת — תור כתיבה] גם היא רצה בתור — לא דורסת רישום שנכתב במקביל.
export const deleteEnrollmentsByField = (field, value) =>
  updateJsonFile(ENROLLMENTS_FILE, (enrollments) => ({
    records: enrollments.filter((e) => e[field] !== value),
    result: true
  }));
