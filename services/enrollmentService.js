// src/services/enrollmentService.js
// שלב ה-async/await (שינוי): כל הפונקציות async ומשתמשות ב-await,
// כי שכבת הנתונים קוראת/כותבת לקובץ enrollments.json.
// [שיפור] ייבוא getStudentsState/getCoursesState הוסר — לא היו בשימוש
// (editEnrollment קורא דרך readJsonFileLocked).
// [שיפור — שגיאות במקום אחד] במקום `const err = new Error(...); err.status = ...; throw err`
// בכל מקום, משתמשים ב-httpError / notFound מ-utils/errorHandling.js.
import { ENROLLMENTS_FILE, STUDENTS_FILE, COURSES_FILE, getEnrollmentsState, updateEnrollmentById, deleteEnrollmentById, deleteEnrollmentByPair, updateJsonFile, readJsonFileLocked } from '../data/db.js';
import { createRecordWithId } from '../utils/idGenerator.js';
import { httpError, notFound } from '../utils/errorHandling.js';

export const fetchAllEnrollments = async () => getEnrollmentsState();

// שלב ה-async/await (שינוי): await על קריאת הקובץ
export const fetchEnrollmentById = async (id) => {
  const enrollments = await getEnrollmentsState();
  const enrollment = enrollments.find(e => e.id === id);
  if (!enrollment) throw notFound(`רישום עם מזהה ${id} לא נמצא`);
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
    throw httpError(400, 'התלמיד או הקורס שצוינו אינם קיימים במערכת');
  }

  // [תוספת — תור כתיבה] חישוב המזהה + בדיקת כפילות + ההוספה מתבצעים
  // בתור אחד על קובץ הרישומים: כך לא נוצרים מזהים כפולים, ולא נוצרות
  // הרשמות כפולות כשכמה בקשות זהות מגיעות במקביל.
  return createRecordWithId(ENROLLMENTS_FILE, updateJsonFile, (enrollments) => {
    const alreadyEnrolled = enrollments.some(
      (e) => e.studentId === studentId && e.courseId === courseId
    );
    if (alreadyEnrolled) throw httpError(400, 'התלמיד כבר רשום לקורס זה');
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
  if (!current) throw notFound(`רישום עם מזהה ${id} לא נמצא לעדכון`);

  // ולידציה על מזהה תלמיד חדש אם נשלח
  if (studentId && !students.some(s => s.id === studentId)) {
    throw httpError(400, 'התלמיד המעודכן אינו קיים במערכת');
  }

  // ולידציה על מזהה קורס חדש אם נשלח
  if (courseId && !courses.some(c => c.id === courseId)) {
    throw httpError(400, 'הקורס המעודכן אינו קיים במערכת');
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
  if (duplicate) throw httpError(400, 'קיים כבר רישום לתלמיד זה בקורס זה');

  // [שיפור — עדכון לפי מזהה] העדכון מתבצע בתוך התור לפי המזהה;
  // null = הרשומה נמחקה מבקשה מקבילה בזמן ההמתנה.
  const updatedEnrollment = await updateEnrollmentById(id, (existing) => ({
    ...existing,
    studentId: studentId ?? existing.studentId,
    courseId: courseId ?? existing.courseId
  }));

  // null = הרשומה כבר אינה קיימת
  if (!updatedEnrollment) throw notFound(`רישום עם מזהה ${id} לא נמצא לעדכון`);
  return updatedEnrollment;
};

// שלב ה-async/await (שינוי): מחיקה בקובץ
// [שיפור — מחיקה לפי מזהה] אין צורך בקריאת קובץ ושכבת חיפוש לפני המחיקה.
export const removeEnrollment = async (id) => {
  const deleted = await deleteEnrollmentById(id);
  // null = הרשומה כבר אינה קיימת
  if (!deleted) throw notFound(`רישום עם מזהה ${id} לא נמצא למחיקה`);
  return { message: 'הרישום בוטל ונמחק בהצלחה' };
};

// [שיפור — ביטול הרשמה לפי זוג] משמש את removeStudentFromCourse.
// החיפוש והמחיקה לפי (studentId + courseId) מתבצעים יחד בתוך תור הכתיבה.
export const removeEnrollmentByPair = async (studentId, courseId) => {
  const deleted = await deleteEnrollmentByPair(studentId, courseId);
  if (!deleted) throw notFound('הרישום המבוקש לא נמצא');
  return { message: 'הרישום בוטל ונמחק בהצלחה' };
};
