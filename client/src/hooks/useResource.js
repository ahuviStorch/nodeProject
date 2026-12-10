// טעינת רשימה מהשרת (GET) עם שלושה מצבים: טעינה, שגיאה, נתונים.
// מקום אחד שמחזיק את הנתונים — כל מי שצריך אותם (טבלה, רשימה נפתחת
// בטופס הרשמה) קורא מאותו State, ולכן לא יכול להיות "עתיק" באחד מהם.
import { useCallback, useEffect, useState } from 'react';

/**
 * @param {() => Promise<any>} fetchList  פונקציית list של ה-API (מחזירה את המעטפת)
 * @returns {{ items: any[], loading: boolean, error: string,
 *             setItems: Function, reload: () => void }}
 */
export default function useResource(fetchList) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // מונה גרסאות: כל "נסי שוב" מעלה אותו, וה-effect רץ שוב.
  const [attempt, setAttempt] = useState(0);

  // useEffect = "אחרי שהמסך עלה, או כשמשהו שהגדרנו ברשימת התלויות השתנה —
  // קרא לשרת". זה המקום היחיד שבו קוראים GET; פעולות משתמשת (POST/PUT/DELETE)
  // נמצאות ב-handlers, כי הן קורות בתגובה ללחיצה, לא אחרי רינדור.
  useEffect(() => {
    // cancelled מגן מפני מרוץ: אם ה-effect רץ שוב (למשל לחיצה על "נסי שוב")
    // לפני שהתשובה הקודמת הגיעה — התשובה הישנה לא תדרוס את החדשה.
    let cancelled = false;
    setLoading(true);
    setError('');
    fetchList()
      .then((envelope) => {
        if (!cancelled) setItems(envelope?.data ?? []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchList, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  return { items, loading, error, setItems, reload };
}
