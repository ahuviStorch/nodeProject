// קורסים — טעינה (GET), הוספה (POST /courses/create), עדכון (PUT), מחיקה (DELETE).
// ⚠️ יצירה/עדכון/מחיקה של קורס דורשים בשרת auth-key + x-user-id של מנהל.
// עד שנחבר את שלב ההתחברות, השרת יחזיר 401 וההודעה שלו תוצג למשתמשת.
import { useState } from 'react';
import { coursesApi } from '../api/api.js';
import useCrud, { blankToUndefined } from '../hooks/useCrud.js';
import ApiSection from './ApiSection.jsx';
import CourseForm from './CourseForm.jsx';

const toDraft = (course) => ({
  name: course.name,
  description: course.description ?? '',
});

const audience = {
  toCreateBody: ({ name, description }) => ({
    name: name.trim(),
    description: description.trim(),
  }),
  // PUT: תיאור ריק נשלח כ-'', כי בקורס תיאור ריק הוא ערך לגיטימי.
  // שם ריק = "לא משנים" (undefined) — שם הקורס לא יכול להישאר ריק.
  toUpdateBody: (draft) => ({
    name: blankToUndefined(draft.name.trim()),
    description: draft.description.trim(),
  }),
};

// coursesResource מגיע מ-App — אותה רשימת קורסים משמשת גם את טופס ההרשמה.
// onTreeChanged: קוראים ל-App לרענן את ההרשמות (מחיקה מוחקת גם אותן).
export default function CoursesSection({ resource, onTreeChanged }) {
  const crud = useCrud(coursesApi, { toDraft, ...audience, resource });
  const [feedback, setFeedback] = useState('');

  const selected = crud.items.find((item) => item.id === crud.selectedId);
  const isEditing = crud.editDraft !== null;

  function handleRowClick(course) {
    if (isEditing) return;
    crud.select(course);
    setFeedback('');
  }

  async function handleDelete() {
    if (!selected) return;
    if (!window.confirm(`למחוק את הקורס "${selected.name}"? המחיקה תמחק גם את כל ההרשמות אליו.`)) return;
    const result = await crud.remove();
    // מגיע מהשרת: "הקורס נמחק בהצלחה." — data=null, לכן רק ה-message
    setFeedback(result.ok ? result.message || 'הקורס נמחק.' : `המחיקה נכשלה: ${result.message}`);
    // השרת מחק גם את ההרשמות לקורס — ההרשמות ברשימה המקומית כבר לא נכונות
    if (result.ok) onTreeChanged?.();
  }

  async function handleSave() {
    const saved = await crud.update();
    if (saved) setFeedback('');
  }

  return (
    <ApiSection title="קורסים" loading={crud.loading} error={crud.error} onRetry={crud.reload}>
      <CourseForm
        onCreate={async (draft) => {
          const saved = await crud.create(draft);
          // קורס חדש צריך להופיע מיד ברשימה הנפתחת של ההרשמה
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
            <th>description</th>
            {isEditing && <th>עריכה</th>}
          </tr>
        </thead>
        <tbody>
          {crud.items.length === 0 && (
            <tr>
              <td colSpan={isEditing ? 4 : 3} className="hint">
                אין קורסים עדיין
              </td>
            </tr>
          )}
          {crud.items.map((course) => {
            const isSelected = course.id === crud.selectedId;
            return (
              <tr
                key={course.id}
                className={isSelected ? 'row-selected' : ''}
                onClick={() => handleRowClick(course)}
              >
                <td>{course.id}</td>
                <td>
                  {isSelected && isEditing ? (
                    <input
                      className="edit-input"
                      value={crud.editDraft.name}
                      onChange={(e) => crud.setEditDraft({ ...crud.editDraft, name: e.target.value })}
                      onClick={(e) => e.stopPropagation()}
                      aria-label="שם קורס"
                    />
                  ) : course.name}
                </td>
                <td>
                  {isSelected && isEditing ? (
                    <input
                      className="edit-input"
                      value={crud.editDraft.description}
                      onChange={(e) => crud.setEditDraft({ ...crud.editDraft, description: e.target.value })}
                      onClick={(e) => e.stopPropagation()}
                      aria-label="תיאור"
                    />
                  ) : course.description || '—'}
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
