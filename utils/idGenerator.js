// src/utils/idGenerator.js

export const getNextId = (array) => {
  return array.length > 0 ? Math.max(...array.map(item => item.id)) + 1 : 1;
};

// ============================================================
// [תוספת — תור כתיבה] יצירת רשומה חדשה עם מזהה ייחודי בתוך התור.
// הבעיה: getNextId(array) מחשב מזהה לפי המצב שקראו *לפני* הכניסה לתור.
// אם 20 בקשות קוראות יחד את אותו מערך (עדיין 2 רשומות) — כולן יקבלו
// את אותו מזהה (3!) והקובץ יתמלא בשורות עם מזהה כפול.
// הפתרון: יצירת המזהה וההוספה לקובץ — הכל בתור אחד (updateJsonFile),
// על המערך העדכני ביותר. כך כל רשומה מקבלת מזהה חדש וייחודי.
// buildRecord מקבל את המערך העדכני, כדי לאפשר גם בדיקות (למשל כפילות)
// לפני ההוספה — הכל בתוך אותה נעילה.
// ============================================================
export const createRecordWithId = (filePath, updateJsonFile, buildRecord) =>
  updateJsonFile(filePath, (records) => {
    const newRecord = { id: getNextId(records), ...buildRecord(records) };
    return { records: [...records, newRecord], result: newRecord };
  });
