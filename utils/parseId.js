// src/utils/parseId.js
/**
 * [שיפור — המרת מזהה מפרמטר הנתיב] `parseInt` לבדו אינו מספיק:
 *   parseInt('12abc') -> 12   (קלט פסול עובר כאילו היה תקין)
 *   parseInt('-1')    -> -1   (מזהה שלילי "חוקי" מבחינת parseInt)
 *   parseInt('2.5')   -> 2    (עיגול שקט שמוביל לרשומה הלא נכונה)
 * Number(...) מחזיר NaN לכל אחד מהמקרים האלו.
 * @returns {number|null} המזהה כמספר שלם חיובי, או null אם הקלט פסול.
 */
export const parseId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};
