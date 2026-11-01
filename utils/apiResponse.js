// src/utils/apiResponse.js

export class ApiResponse {
  /**
   * מייצר אובייקט תגובה אחיד להצלחה
   * @param {any} data - המידע המוחזר מהשירות
   * @param {string} message - הודעה נלווית אופציונלית
   */
  static success(data = null, message = 'הפעולה בוצעה בהצלחה') {
    return {
      success: true,
      message,
      data
    };
  }

  // [שיפור — תגובת שגיאה אחידה] עד כה אובייקט השגיאה נבנה ידנית בכל מקום
  // (בבקרים, ב-handleFailure וב-middleware של 404) — וקל היה לסטות מהמבנה.
  // כעת כל תגובת שגיאה נוצרת במקום אחד, והמבנה זהה לתגובת ההצלחה.
  static error(statusCode, message) {
    return {
      success: false,
      statusCode,
      message
    };
  }
}
