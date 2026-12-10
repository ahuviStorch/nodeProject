// הרשמות — טעינה (GET), הוספה (POST), עדכון (PUT), מחיקה (DELETE).
// ההרשמה מקשרת בין תלמיד לקורס, ולכן הטופס מציג שמות (בחירה מתוך רשימות)
// ולא מזהים גולמיים.
import { useState } from 'react';
import { enrollmentsApi } from '../api/api.js';
import useCrud from '../hooks/useCrud.js';
import ApiSection from './ApiSection.jsx';
import EnrollmentForm from './EnrollmentForm.jsx';

const toDraft = (enrollment) => ({
  studentId: String(enrollment.studentId),
  courseId: String(enrollment.courseId),
});

const audience = {
  // POST: שני המזהים חובה
  toCreateBody: ({ studentId, courseId }) => ({
    studentId: Number(studentId),
    courseId: Number(courseId),
  }),
  // PUT: אפשר לשנות רק אחד מהם. "ללא שינוי" ברשימה = undefined, כלומר "לא משנים"
  toUpdateBody: (draft) => ({
    studentId: draft.studentId === '' ? undefined : Number(draft.studentId),
    courseId: draft.courseId === '' ? undefined : Number(draft.courseId),
  }),
};

// resource / students / courses מגיעים מ-App — אותם State-ים שמזינים את
// טבלת ההרשמות, התלמידים והקורסים. לכן תלמיד שנוסף או נמחק מופיע
// (או נעלם) גם כאן מיד.
export default function EnrollmentsSection({ resource, students, courses }) {
  const crud = useCrud(enrollmentsApi, { toDraft, ...audience, resource });
  const [feedback, setFeedback] = useState('');

  const selected = crud.items.find((item) => item.id === crud.selectedId);
  const isEditing = crud.editDraft !== null;

  const studentName = (id) => students.items.find((s) => s.id === id)?.name ?? '—';
  const courseName = (id) => courses.items.find((c) => c.id === id)?.name ?? '—';

  function handleRowClick(enrollment) {
    if (isEditing) return;
    crud.select(enrollment);
    setFeedback('');
  }

  async function handleDelete() {
    if (!selected) return;
    if (!window.confirm(`למחוק את ההרשמה של "${studentName(selected.studentId)}" לקורס "${courseName(selected.courseId)}"?`)) return;
    const result = await crud.remove();
    if (result.ok) {
      // הודעת השרת: "הרישום בוטל ונמחק בהצלחה"
      setFeedback(result.message || 'ההרשמה נמחקה.');
    } else {
      setFeedback(`המחיקה נכשלה: ${result.message}`);
    }
  }

  async function handleSave() {
    const saved = await crud.update();
    if (saved) setFeedback('');
  }

  return (
    <ApiSection title="הרשמות" loading={crud.loading} error={crud.error} onRetry={crud.reload}>
      <EnrollmentForm
        onCreate={crud.create}
        students={students.items}
        courses={courses.items}
      />

      {crud.actionError && <p className="error">{crud.actionError}</p>}
      {feedback && <p className="success">{feedback}</p>}

      <table>
        <thead>
          <tr>
            <th>id</th>
            <th>studentId / תלמיד</th>
            <th>courseId / קורס</th>
            {isEditing && <th>עריכה</th>}
          </tr>
        </thead>
        <tbody>
          {crud.items.length === 0 && (
            <tr>
              <td colSpan={isEditing ? 4 : 3} className="hint">
                אין הרשמות עדיין
              </td>
            </tr>
          )}
          {crud.items.map((enrollment) => {
            const isSelected = enrollment.id === crud.selectedId;
            return (
              <tr
                key={enrollment.id}
                className={isSelected ? 'row-selected' : ''}
                onClick={() => handleRowClick(enrollment)}
              >
                <td>{enrollment.id}</td>
                <td>
                  {isSelected && isEditing ? (
                    <select
                      className="edit-input"
                      value={crud.editDraft.studentId}
                      onChange={(e) => crud.setEditDraft({ ...crud.editDraft, studentId: e.target.value })}
                      onClick={(e) => e.stopPropagation()}
                      aria-label="תלמיד"
                    >
                      <option value="">(ללא שינוי)</option>
                      {students.items.map((student) => (
                        <option key={student.id} value={student.id}>
                          {student.id} — {student.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    `${enrollment.studentId} — ${studentName(enrollment.studentId)}`
                  )}
                </td>
                <td>
                  {isSelected && isEditing ? (
                    <select
                      className="edit-input"
                      value={crud.editDraft.courseId}
                      onChange={(e) => crud.setEditDraft({ ...crud.editDraft, courseId: e.target.value })}
                      onClick={(e) => e.stopPropagation()}
                      aria-label="קורס"
                    >
                      <option value="">(ללא שינוי)</option>
                      {courses.items.map((course) => (
                        <option key={course.id} value={course.id}>
                          {course.id} — {course.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    `${enrollment.courseId} — ${courseName(enrollment.courseId)}`
                  )}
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
          <span>נבחרה הרשמה #{selected.id}</span>
          <button type="button" onClick={crud.startEdit}>עריכה</button>
          <button type="button" className="danger" onClick={handleDelete}>מחיקה</button>
        </div>
      )}
    </ApiSection>
  );
}
