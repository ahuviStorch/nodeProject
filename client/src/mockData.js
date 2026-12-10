// שלב 1 — נתוני דמה סטטיים.
// המטרה: כל שדה וכל סוג ערך יהיה זהה בדיוק למה שהשרת מחזיר היום,
// כדי שבשלב 2 (החלפת הדמו בקריאה אמיתית) לא נצטרך לשנות שום קומפוננטה.
//
// מקור השדות (מהשרת):
//   students    → id (number), name (string), age (number | null)
//   courses     → id (number), name (string), description (string)
//   enrollments → id (number), studentId (number), courseId (number)
//   מבנה התגובה: { success: true, message, data }

export const mockStudents = [
  { id: 1, name: 'שם מלא 1', age: 25 },
  { id: 2, name: 'שם מלא 2', age: 22 },
];

export const mockCourses = [
  { id: 1, name: 'שם קורס 1', description: 'טקסט לדוגמה' },
  { id: 2, name: 'שם קורס 2', description: 'טקסט לדוגמה' },
];

export const mockEnrollments = [
  { id: 1, studentId: 1, courseId: 1 },
];
