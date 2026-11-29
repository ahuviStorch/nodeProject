// src/data/db.js
// ============================================================
// שלב ה-Promise (שינוי): שכבת הנתונים עברה ממערכים בזיכרון (In-Memory)
// לקבצי JSON פיזיים. השליפה קוראת מהקובץ, וכל הוספה/עדכון/מחיקה
// כותבת את המערך המעודכן חזרה לקובץ.
// שלב ה-async/await (שינוי): כל פעולות הקבצים כתובות בתחביר async/await
// במקום .then()/.catch() — await "מחכה" ל-Promise בתוך קוד שנראה סינכרוני,
// ו-try/catch תופס את השגיאה באותו מקום שבו היא עלולה לקרות.
// ============================================================
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// נתיבים מוחלטים לקבצי ה-JSON (עובד גם כשמריצים את השרת מתיקייה אחרת)
const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const COURSES_FILE = path.join(__dirname, 'courses.json');
export const STUDENTS_FILE = path.join(__dirname, 'students.json');
export const ENROLLMENTS_FILE = path.join(__dirname, 'enrollments.json');

// שלב ה-async/await (שינוי): קריאת מערך שלם מקובץ JSON.
// fs.promises.readFile מחזיר Promise, ו-await "מחכה" לתוצאה — הקוד נראה
// סינכרוני אך לא חוסם את השרת.
export const readJsonFile = async (filePath) => {
  // readFile מחזיר Buffer -> ממירים למחרוזת, ואז מפרסרים ל-JSON
  const content = await fs.readFile(filePath, 'utf-8');
  return JSON.parse(content);
};

// שלב ה-async/await (שינוי): כתיבה בפועל של מערך שלם לקובץ JSON.
// הפונקציה מחזירה את ה-Promise של fs.writeFile, וה-await אצל הקורא ממתין לו.
// JSON.stringify עם הזחה של 2 רווחים כדי שהקובץ יישאר קריא לאדם.
const writeFileDirectly = async (filePath, data) => {
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
};

// שלב ה-async/await (הוספה): הרצת המשימה שאחרי הפעולה הקודמת בתור.
// בגרסת ה-.then() היה כאן previous.then(task, task): כשהפעולה הקודמת נכשלה,
// Promise.then קרא ל-task *בתור מטפל הדחייה* והעביר לו את השגיאה כארגומנט
// הראשון — כלומר task קיבל את השגיאה במקום את הקלט שלו, או שהתור כולו קרס.
// כאן, try/catch סביב await חוסם את השגיאה במפורש: אנחנו ממשיכים הלאה בכל
// מקרה, ו-task נקרא תמיד בלי ארגומנטים (כמו שכוון מלכתחילה).
const runAfterPrevious = async (previous, task) => {
  try {
    await previous;
  } catch {
    // שגיאת הפעולה הקודמת כבר טופלה אצל מי שהזמין אותה;
    // כאן רק ממשיכים הלאה כדי ששגיאה אחת לא "תתקע" את התור לנצח.
  }
  return task();
};

// שלב ה-async/await (שינוי): רישום סיום התור — ממתין לסוף הפעולה ובולע את
// השגיאה שלה (היא כבר נמסרה למזמין). התור הבא מתחיל תמיד מ-Promise שהסתיים
// ב"הצלחה", ולכן אין Promise דחוי ללא טיפול שמפיל את התהליך.
const settle = async (promise) => {
  try {
    await promise;
  } catch {
    // השגיאה כבר נמסרה למזמין של אותה פעולה.
  }
};

// ============================================================
// [תוספת — תור (Queue) אחד לכל קובץ]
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

  // שלב ה-async/await (שינוי): במקום previous.then(task, task) —
  // runAfterPrevious ממתין לסיום הפעולה הקודמת (גם אם נכשלה) ומריץ את task.
  const current = runAfterPrevious(previous, task);

  // הכניסה בתור מסמנת "סיום" בין אם בהצלחה ובין אם בשגיאה. `current` נושא
  // את השגיאה אל מי שהזמין את הפעולה (שם היא מגיעה ל-try/catch של הבקר),
  // ורשת הביטחון כאן מונעת Promise שנדחה ללא טיפול שמפיל את התהליך.
  queues.set(filePath, settle(current));

  return current;
};

// [תוספת — קריאה בתור] קריאה שמשמשת לבדיקה לפני כתיבה
// (למשל: "האם התלמיד והקורס קיימים?") עוברת גם היא בתור של אותו קובץ —
// כך לא יקרה מצב שבו הרשומה נבדקה ואז נמחקה מבקשה מקבילה לפני הכתיבה שלנו.
export const readJsonFileLocked = (filePath) => lockFile(filePath, () => readJsonFile(filePath));

// [תוספת — תור כתיבה] קריאה-שינוי-כתיבה אטומית: כל השלושה מתבצעים תחת
// נעילה אחת, כך שאף בקשה אחרת לא קוראת את הקובץ בין הקריאה שלנו לכתיבה שלנו.
// normalize מקבל את המערך העדכני ומחזיר { records: המערך החדש, result: ערך להחזרה }.
// שלב ה-async/await (שינוי): הגוף כתוב כ-async, וכל שלב ממתין עם await —
// קריאה, שינוי, וכתיבה מתבצעים בסדר מדויק ובתוך אותה נעילה.
export const updateJsonFile = (filePath, normalize) =>
  lockFile(filePath, async () => {
    const records = await readJsonFile(filePath);
    const { records: updated, result } = await normalize(records);
    await writeFileDirectly(filePath, updated);
    return result;
  });

// שלב ה-async/await (שינוי): Getters קודמים החזירו מערך סינכרוני;
// כעת הם מחזירים Promise, והקוראים משתמשים ב-await כדי לקבל את המערך.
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

// מחיקה גורפת של כל הרישומים השייכים לישות (מחיקה משורשרת).
// [תוספת — תור כתיבה] גם היא רצה בתור — לא דורסת רישום שנכתב במקביל.
export const deleteEnrollmentsByField = (field, value) =>
  updateJsonFile(ENROLLMENTS_FILE, (enrollments) => ({
    records: enrollments.filter((e) => e[field] !== value),
    result: true
  }));
