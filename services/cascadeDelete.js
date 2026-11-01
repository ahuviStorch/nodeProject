// src/services/cascadeDelete.js
// [שיפור — מחיקה משורשרת במקום אחד] קודם נמחקה הישות ואז הרישומים שלה.
// אם המחיקה השנייה נכשלת — נשארה רשומת רישום שמצביעה על ישות שאינה קיימת.
// לכן הרישומים נמחקים תחילה: אם משהו נכשל, הישות עדיין קיימת והנתונים עקביים.
// אותה לוגיקה הייתה מועתקת ב-courseService וב-studentService, ולכן היא
// מרוכזת כאן. (לא בתוך אחד השירותים — כדי למנוע ייבוא מעגלי ביניהם.)
import { deleteEnrollmentsByField } from '../data/db.js';

const notFound = (message) => {
  const err = new Error(message);
  err.status = 404;
  return err;
};

/**
 * @param {object} options
 * @param {number} options.id - מזהה הישות למחיקה
 * @param {string} options.label - סוג הישות ("קורס" / "תלמיד") — להודעת השגיאה
 * @param {string} options.successMessage - הודעת ההצלחה שתוחזר
 * @param {'courseId'|'studentId'} options.field - השדה ברישומים שמצביע לישות
 * @param {(id: number) => Promise<boolean|null>} options.deleteEntity - מחיקת הישות עצמה לפי מזהה
 */
export const removeEntityWithChildren = async ({ id, label, successMessage, field, deleteEntity }) => {
  // 1. מחיקה משורשרת של הרישומים
  await deleteEnrollmentsByField(field, id);

  // 2. מחיקת הישות עצמה — לפי מזהה, בתוך התור
  const deleted = await deleteEntity(id);
  // null = הישות לא נמצאה / נמחקה מבקשה מקבילה בזמן ההמתנה
  if (!deleted) throw notFound(`${label} עם מזהה ${id} לא נמצא למחיקה`);

  return { message: successMessage };
};
