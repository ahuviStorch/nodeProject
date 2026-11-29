// src/services/enrollmentService.js
// שלב ה-async/await (שינוי): כל הפונקציות async ומשתמשות ב-await,
// כי שכבת הנתונים קוראת/כותבת לקובץ enrollments.json.
// [שיפור] ייבוא getStudentsState/getCoursesState הוסר — לא היו בשימוש
// (editEnrollment קורא דרך readJsonFileLocked).
import { ENROLLMENTS_FILE, STUDENTS_FILE, COURSES_FILE, getEnrollmentsState, updateEnrollmentById, deleteEnrollmentById, deleteEnrollmentByPair, updateJsonFile, readJsonFileLocked } from '../data/db.js';
import { createRecordWithId } from '../utils/idGenerator.js';

export const fetchAllEnrollments = async () => getEnrollmentsState();

// שלב ה-async/await (שינוי): await על קריאת הקובץ
export const fetchEnrollmentById = async (id) => {
  const enrollments = await getEnrollmentsState();
  const enrollment = enrollments.find(e => e.id === id);
  if (!enrollment) {
    const err = new Error(`רישום עם מזהה ${id} לא נמצא`);
    err.status = 404;
    throw err;
  }
  return enrollment;
};

// שלב ה-async/await (שינוי): שתי קריאות מקבילות לקבצים עם Promise.all + await
export const addEnrollment = async (studentId, courseId) => {
  // [תוספת — קריאה בתור] הבדיקה עוברת בתור של כל קובץ,
  // כדי שלא יקרה מצב שבו התלמיד/הקורס נבדקו, ואז נמחקו מבקשה מקבילה
  // (מחיקה משורשרת) לפני שהרישום נכתב — מה שהיה יוצר רישום "יתום".
  const [students, courses] = await Promise.all([
    readJsonFileLocked(STUDENTS_FILE),
    readJsonFileLocked(COURSES_FILE)
  ]);

  // בדיקת שלמות נתונים: האם הישויות קיימות במערכת
  const studentExists = students.some(s => s.id === studentId);
  const courseExists = courses.some(c => c.id === courseId);

  if (!studentExists || !courseExists) {
    const err = new Error('התלמיד או הקורס שצוינו אינם קיימים במערכת');
    err.status = 400;
    throw err;
  }

  // [תוספת — תור כתיבה] חישוב המזהה + בדיקת כפילות + ההוספה מתבצעים
  // בתור אחד על קובץ הרישומים: כך לא נוצרים מזהים כפולים, ולא נוצרות
  // הרשמות כפולות כשכמה בקשות זהות מגיעות במקביל.
  return createRecordWithId(ENROLLMENTS_FILE, updateJsonFile, (enrollments) => {
    const alreadyEnrolled = enrollments.some(
      (e) => e.studentId === studentId && e.courseId === courseId
    );
    if (alreadyEnrolled) {
      const err = new Error('התלמיד כבר רשום לקורס זה');
      err.status = 400;
      throw err;
    }
    return { studentId, courseId };
  });
};

// שלב ה-async/await (שינוי): await לקריאה של כל הקבצים ולעדכון בקובץ הרישומים
// [שיפור — עדכון לפי מזהה] קודם: findIndex מחוץ לתור + ולידציות מחוץ לתור,
// ואינדקס "עלול להחליק". כעת: הוולידציות מתבצעות על קריאה בתור,
// והעדכון עצמו מתבצע לפי המזהה בתוך תור הכתיבה.
export const editEnrollment = async (id, studentId, courseId) => {
  const [enrollments, students, courses] = await Promise.all([
    readJsonFileLocked(ENROLLMENTS_FILE),
    readJsonFileLocked(STUDENTS_FILE),
    readJsonFileLocked(COURSES_FILE)
  ]);

  const current = enrollments.find(e => e.id === id);
  if (!current) {
    const err = new Error(`רישום עם מזהה ${id} לא נמצא לעדכון`);
    err.status = 404;
    throw err;
  }

  // ולידציה על מזהה תלמיד חדש אם נשלח
  if (studentId && !students.some(s => s.id === studentId)) {
    const err = new Error('התלמיד המעודכן אינו קיים במערכת');
    err.status = 400;
    throw err;
  }

  // ולידציה על מזהה קורס חדש אם נשלח
  if (courseId && !courses.some(c => c.id === courseId)) {
    const err = new Error('הקורס המעודכן אינו קיים במערכת');
    err.status = 400;
    throw err;
  }

  // [שיפור — כפילות בעדכון] addEnrollment מונע שני רישומים לאותו זוג,
  // אך editEnrollment לא בדק זאת: עדכון יכול היה ליצור זוג כפול.
  // (buildUpdated מקבל את הרשומה הבודדת, ולכן הבדיקה נעשתה על הקריאה
  // הנעולה שלמעלה, שהיא הנתונים העדכניים ביותר ברגע זה.)
  const nextStudentId = studentId ?? current.studentId;
  const nextCourseId = courseId ?? current.courseId;
  const duplicate = enrollments.some(
    (e) => e.id !== id && e.studentId === nextStudentId && e.courseId === nextCourseId
  );
  if (duplicate) {
    const err = new Error('קיים כבר רישום לתלמיד זה בקורס זה');
    err.status = 400;
    throw err;
  }

  // [שיפור — עדכון לפי מזהה] העדכון מתבצע בתוך התור לפי המזהה;
  // null = הרשומה נמחקה מבקשה מקבילה בזמן ההמתנה.
  const updatedEnrollment = await updateEnrollmentById(id, (existing) => ({
    ...existing,
    studentId: studentId ?? existing.studentId,
    courseId: courseId ?? existing.courseId
  }));

  // null = הרשומה כבר אינה קיימת
  if (!updatedEnrollment) {
    const err = new Error(`רישום עם מזהה ${id} לא נמצא לעדכון`);
    err.status = 404;
    throw err;
  }
  return updatedEnrollment;
};

// שלב ה-async/await (שינוי): מחיקה בקובץ
// [שיפור — מחיקה לפי מזהה] אין צורך בקריאת קובץ ושכבת חיפוש לפני המחיקה.
export const removeEnrollment = async (id) => {
  const deleted = await deleteEnrollmentById(id);
  // null = הרשומה כבר אינה קיימת
  if (!deleted) {
    const err = new Error(`רישום עם מזהה ${id} לא נמצא למחיקה`);
    err.status = 404;
    throw err;
  }
  return { message: 'הרישום בוטל ונמחק בהצלחה' };
};

// [שיפור — ביטול הרשמה לפי זוג] משמש את removeStudentFromCourse.
// החיפוש והמחיקה לפי (studentId + courseId) מתבצעים יחד בתוך תור הכתיבה.
export const removeEnrollmentByPair = async (studentId, courseId) => {
  const deleted = await deleteEnrollmentByPair(studentId, courseId);
  if (!deleted) {
    const err = new Error('הרישום המבוקש לא נמצא');
    err.status = 404;
    throw err;
  }
  return { message: 'הרישום בוטל ונמחק בהצלחה' };
};
