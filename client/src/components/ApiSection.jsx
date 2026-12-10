// רכיב תצוגה בלבד — אינו מבצע קריאות לשרת.
// כל דף "ישות" (תלמידים / קורסים / הרשמות) משתמש בו כדי שכל הטעינה,
// השגיאות והטבלה ייראו אותו דבר, והשוני היחיד יהיה התוכן שמועבר לו.
//
// Props:
//   title        כותרת האזור
//   loading      האם הבקשה עדיין בדרך
//   error        הודעת שגיאה להצגה (ריקה = אין)
//   onRetry      פעולה ללחיצה על "נסי שוב"
//   children     תוכן האזור (טופס, טבלה) — מוצג רק כשאין טעינה ואין שגיאה

export default function ApiSection({ title, loading, error, onRetry, children }) {
  return (
    <section>
      <h2>{title}</h2>

      {error && (
        <p className="error">
          {error}{' '}
          {onRetry && (
            <button type="button" onClick={onRetry}>
              נסי שוב
            </button>
          )}
        </p>
      )}

      {loading ? <p className="hint">טוען…</p> : children}
    </section>
  );
}
