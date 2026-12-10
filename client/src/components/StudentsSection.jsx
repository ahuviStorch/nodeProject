// תלמידים — טעינה (GET), הוספה (POST), עדכון (PUT), מחיקה (DELETE).
// הפקודות עצמן ב-studentsApi; כאן רק התרגום בין הרשומה לטופס.
import { useState } from 'react';
import { studentsApi } from '../api/api.js';
import useCrud from '../hooks/useCrud.js';
import ApiSection from './ApiSection.jsx';
import StudentForm from './StudentForm.jsx';

const toDraft = (student) => ({
  name: student.name,
  age: student.age === null || student.age === undefined ? '' : String(student.age),
});

const audience = {
  // POST: name חובה; age נשלח רק אם הוקלד.
  // JSON.stringify משמיט undefined, ולכן גיל ריק = השדה לא נשלח כלל.
  toCreateBody: ({ name, age }) => ({ name: name.trim(), age: age === '' ? undefined : age }),
  // PUT: שדות ריקים = "לא משנים" (undefined), ולא ניסיון לאפס אותם.
  // בתלמיד למעשה אין שדה שיכול להיות ריק באמת (name חובה, age לא מוחזר
  // חזרה — אין api להחזרת גיל ל-null), ולכן הרשומה שנשלחת תמיד מלאה.
  toUpdateBody: (draft) => ({
    name: draft.name.trim() === '' ? undefined : draft.name.trim(),
    age: draft.age.trim() === '' ? undefined : Number(draft.age),
  }),
};

// studentsResource מגיע מ-App — נוצר פעם אחת ומשמש גם את טופס ההרשמה,
// כדי שכל המסך יראה את אותה רשימת תלמידים.
// onTreeChanged: קוראים ל-App לרענן את ההרשמות (מחיקה מוחקת גם אותן).
export default function StudentsSection({ resource, onTreeChanged }) {
  const crud = useCrud(studentsApi, { toDraft, ...audience, resource });
  const [feedback, setFeedback] = useState('');

  const selected = crud.items.find((item) => item.id === crud.selectedId);
  const isEditing = crud.editDraft !== null;

  function handleRowClick(student) {
    if (isEditing) return; // תוך כדי עריכה לא מחליפים שורה
    crud.select(student);
    setFeedback('');
  }

  async function handleDelete() {
    if (!selected) return;
    if (!window.confirm(`למחוק את "${selected.name}"? המחיקה תמחק גם את רישומיו לקורסים.`)) return;
    const result = await crud.remove();
    setFeedback(result.ok ? result.message || 'התלמיד נמחק.' : `המחיקה נכשלה: ${result.message}`);
    // השרת מחק גם את ההרשמות של התלמיד — ההרשמות ברשימה המקומית כבר לא נכונות
    if (result.ok) onTreeChanged?.();
  }

  async function handleSave() {
    const saved = await crud.update();
    if (saved) setFeedback('');
  }

  return (
    <ApiSection title="תלמידים" loading={crud.loading} error={crud.error} onRetry={crud.reload}>
      <StudentForm
        onCreate={async (draft) => {
          const saved = await crud.create(draft);
          // תלמיד חדש צריך להופיע מיד ברשימה הנפתחת של ההרשמה
          if (saved) onTreeChanged?.();
          return saved;
        }}
      />

      {crud.actionError && <p className="error">{crud.actionError}</p>}
      {feedback && <p className="success">{feedback}</p>}

      <table>
        <thead>
          <tr>
            <th>id</th>
            <th>name</th>
            <th>age</th>
            {isEditing && <th>עריכה</th>}
          </tr>
        </thead>
        <tbody>
          {crud.items.length === 0 && (
            <tr>
              <td colSpan={isEditing ? 4 : 3} className="hint">
                אין תלמידים עדיין
              </td>
            </tr>
          )}
          {crud.items.map((student) => {
            const isSelected = student.id === crud.selectedId;
            return (
              <tr
                key={student.id}
                className={isSelected ? 'row-selected' : ''}
                onClick={() => handleRowClick(student)}
              >
                <td>{student.id}</td>
                <td>
                  {isSelected && isEditing ? (
                    <input
                      className="edit-input"
                      value={crud.editDraft.name}
                      onChange={(e) => crud.setEditDraft({ ...crud.editDraft, name: e.target.value })}
                      onClick={(e) => e.stopPropagation()}
                      aria-label="שם"
                    />
                  ) : student.name}
                </td>
                <td>
                  {isSelected && isEditing ? (
                    <input
                      className="edit-input"
                      type="number"
                      min="0"
                      value={crud.editDraft.age}
                      onChange={(e) => crud.setEditDraft({ ...crud.editDraft, age: e.target.value })}
                      onClick={(e) => e.stopPropagation()}
                      aria-label="גיל"
                    />
                  ) : student.age ?? '—'}
                </td>
                {isEditing && (
                  <td onClick={(e) => e.stopPropagation()}>
                    {isSelected ? (
                      <span className="row-actions">
                        <button type="button" onClick={handleSave}>שמור</button>
                        <button type="button" onClick={crud.cancelEdit}>בטל</button>
                      </span>
                    ) : null}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>

      {selected && !isEditing && (
        <div className="actions-bar">
          <span>נבחר: <strong>{selected.name}</strong></span>
          <button type="button" onClick={crud.startEdit}>עריכה</button>
          <button type="button" className="danger" onClick={handleDelete}>מחיקה</button>
        </div>
      )}
    </ApiSection>
  );
}
