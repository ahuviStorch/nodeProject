// דפוס CRUD אחיד: בחירה, הוספה, עדכון ומחיקה — מעל useResource.
// useResource מחזיק את הרשימה (מקור אמת אחד); useCrud מוסיף פעולות.
import { useEffect, useState } from 'react';
import useResource from './useResource.js';

const toText = (value) => (value === null || value === undefined ? '' : String(value));

/**
 * @param {object} api     אחת מהווי ה-API ב-api.js (לכולם: list/create/update/remove)
 * @param {object} options
 * @param {(record: any) => object} options.toDraft        מהרשומה לטופס (מחרוזות)
 * @param {(draft: object) => object} options.toCreateBody מהטופס לגוף POST
 * @param {(draft: object) => object} options.toUpdateBody מהטופס לגוף PUT
 * @param {object} [options.resource]  useResource קיים לשימוש חוזר
 *   (למשל: טופס ההרשמה קורא את אותה רשימת תלמידים שהטבלה מציגה)
 */
export default function useCrud(api, { toDraft, toCreateBody, toUpdateBody, resource }) {
  const ownResource = useResource(api.list);
  const { items, loading, error, setItems, reload } = resource ?? ownResource;

  const [selectedId, setSelectedId] = useState(null);
  const [editDraft, setEditDraft] = useState(null);   // null = אין עריכה
  const [actionError, setActionError] = useState('');

  // אחרי מחיקה/טעינה מחדש: אם הפריט הנבחר כבר לא קיים — איפוס.
  useEffect(() => {
    if (selectedId !== null && !items.some((item) => item.id === selectedId)) {
      setSelectedId(null);
      setEditDraft(null);
    }
  }, [items, selectedId]);

  function select(record) {
    setSelectedId(record.id);
    setEditDraft(null);
    setActionError('');
  }

  function cancelEdit() {
    setEditDraft(null);
    setActionError('');
  }

  // POST. מחזיר true אם נשמר — כדי שהטופס ידע אם לנקות.
  async function create(draft) {
    setActionError('');
    try {
      const body = toCreateBody(draft);
      // api.create מחזיר את כל המעטפת { success, message, data },
      // ולכן הרשומה החדשה (כולל ה-id מהשרת) נמצאת ב-data.
      const envelope = await api.create(body);
      const created = envelope?.data;
      if (!created) throw new Error('השרת לא החזיר את הפריט שנוסף.');
      setItems((prev) => [...prev, created]);
      return true;
    } catch (err) {
      setActionError(err.message);
      return false;
    }
  }

  // PUT — גוף הבקשה נבנה מהטופס; השרת מחליף את השדות שנשלחו בלבד.
  // מחזיר true אם נשמר — כדי שהטופס יידע לצאת ממצב עריכה.
  async function update() {
    if (selectedId === null || !editDraft) return false;
    setActionError('');
    try {
      const body = toUpdateBody(editDraft);
      const envelope = await api.update(selectedId, body);
      const updated = envelope?.data;
      if (!updated) throw new Error('השרת לא החזיר את הפריט המעודכן.');
      setItems((prev) => prev.map((item) => (item.id === selectedId ? updated : item)));
      setEditDraft(null);
      return true;
    } catch (err) {
      setActionError(err.message);
      return false;
    }
  }

  // DELETE. מחזיר { ok, message } — ההודעה מהשרת מוצגת למשתמשת.
  async function remove() {
    if (selectedId === null) return { ok: false, message: '' };
    setActionError('');
    try {
      const envelope = await api.remove(selectedId);
      setItems((prev) => prev.filter((item) => item.id !== selectedId));
      // המחיקה גם מחזירה את הפריט הנבחר לברירת מחדל, כי הוא כבר לא ברשימה
      setSelectedId(null);
      setEditDraft(null);
      return { ok: true, message: envelope?.message ?? '' };
    } catch (err) {
      setActionError(err.message);
      return { ok: false, message: err.message };
    }
  }

  function startEdit() {
    const record = items.find((item) => item.id === selectedId);
    if (!record) return;
    setEditDraft(toDraft(record));
    setActionError('');
  }

  return {
    items, loading, error, reload,
    selectedId, select,
    editDraft, setEditDraft, startEdit, cancelEdit,
    actionError, clearActionError: () => setActionError(''),
    create, update, remove,
  };
}

// עזר לטופסי עריכה: אם המשתמשת מחקה את כל השדה (דברה ריקה),
// מחזירים undefined — כלומר "לא נשלח, לא משנים" (השרת נופל חזרה לערך הישן).
export const blankToUndefined = (text) => (toText(text).trim() === '' ? undefined : text);
