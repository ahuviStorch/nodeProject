// tests/lesson8-smoke-test.js
// ============================================================
// בדיקת עשן (Smoke Test) לשיעור 8: מאמת שכל קריאות ה-CRUD עובדות
// כמו קודם, ושהבעיה של "עדכון קבצי ה-JSON" לא נשברה אחרי המעבר ל-async/await.
// לא דורש תלות חיצונית — עובד עם fetch ו-http שמותקנים ב-Node 18+.
//
// אופן הריצה (מהתיקייה הראשית של הפרויקט):
//     node tests/lesson8-smoke-test.js
//
// מה הסקריפט עושה:
//   1. מגבה את שלושת קבצי ה-JSON.
//   2. מפעיל את server.js על פורט פנימי (PORT=3999) כפרוצס נפרד.
//   3. שולח קריאות GET/POST/PUT/DELETE לכל הישויות ובודק קוד סטטוס + תוכן.
//   4. מאמת שהקובץ הפיזי (data/*.json) באמת התעדכן — לא רק שהתגובה נכונה.
//   5. מחזיר את קבצי ה-JSON למידה המקורית גם אם בדיקה נכשלה.
//   6. מדפיס טבלת סיכום ומחזיר קוד יציאה 1 אם משהו נכשל.
// ============================================================
import { promises as fs } from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = path.join(ROOT, 'data');

// פורט נפרד מזה שבשימוש היום — כדי לא לגעת בשרת שכבר רץ.
// אם הפורט תפוס, אפשר לשנות את הערך או להעביר PORT_TEST=<פורט> בסביבה.
const PORT = Number(process.env.PORT_TEST) || 3999;
const BASE_URL = `http://localhost:${PORT}/api`;
const AUTH_SECRET = process.env.AUTH_SECRET || 'test-secret'; // לא רלוונטי לנתיבים הציבוריים

// ------------------------------------------------
// כלי עזר לבדיקות
// ------------------------------------------------
const results = [];

const record = (name, pass, detail = '') => {
  results.push({ name, pass, detail });
  const icon = pass ? '✓' : '✗';
  console.log(`${icon} ${name}${detail ? ` — ${detail}` : ''}`);
};

const request = async (method, urlPath, body, headers = {}) => {
  const res = await fetch(`${BASE_URL}${urlPath}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    // תגובה שאינה JSON (למשל 500 גוף ריק) — נשאיר null
  }
  return { status: res.status, body: json };
};

const expectStatus = (name, response, expected) => {
  const pass = response.status === expected;
  record(name, pass, `סטטוס ${response.status} (צפוי ${expected})`);
  return pass;
};

const readData = async (fileName) =>
  JSON.parse(await fs.readFile(path.join(DATA_DIR, fileName), 'utf-8'));

// ------------------------------------------------
// גיבוי ושחזור של קבצי הנתונים
// ------------------------------------------------
const FILES = ['courses.json', 'students.json', 'enrollments.json'];
const backups = {};

const backupData = async () => {
  for (const fileName of FILES) {
    backups[fileName] = await fs.readFile(path.join(DATA_DIR, fileName), 'utf-8');
  }
};

const restoreData = async () => {
  for (const fileName of FILES) {
    await fs.writeFile(path.join(DATA_DIR, fileName), backups[fileName], 'utf-8');
  }
  console.log('↺ קבצי ה-JSON שוחזרו למצב המקורי');
};

// ------------------------------------------------
// הפעלת השרת ומתן זמן עלייה
// ------------------------------------------------
const startServer = () =>
  new Promise((resolve, reject) => {
    const child = spawn('node', ['server.js'], {
      cwd: ROOT,
      env: { ...process.env, PORT: String(PORT) },
      stdio: ['ignore', 'pipe', 'pipe']
    });

    let started = false;
    const timer = setTimeout(() => {
      if (!started) {
        child.kill();
        reject(new Error('השרת לא עלה תוך 15 שניות'));
      }
    }, 15000);

    const onOutput = (chunk) => {
      const text = chunk.toString();
      if (!started && (text.includes('השרת רץ') || text.includes('http://localhost'))) {
        started = true;
        clearTimeout(timer);
        resolve(child);
      }
    };
    child.stdout.on('data', onOutput);
    child.stderr.on('data', (chunk) => process.stderr.write(chunk));
  });

// ------------------------------------------------
// התרחישים
// ------------------------------------------------
const runTests = async () => {
  // === Courses ===
  console.log('\n--- Courses ---');

  // GET רשימה (רגיל — קובץ קיים)
  let r = await request('GET', '/courses');
  expectStatus('GET /courses — הצלחה', r, 200);
  record('GET /courses — מחזיר מערך', Array.isArray(r.body?.data), `data.length=${r.body?.data?.length}`);

  // POST יצירה
  const newCourse = { name: 'פריט לדוגמה', description: 'טקסט לדוגמה' };
  r = await request('POST', '/courses/create', newCourse);
  expectStatus('POST /courses/create — נוצר', r, 201);
  const courseId = r.body?.data?.id;
  record('POST /courses/create — מחזיר id', Number.isInteger(courseId), `id=${courseId}`);

  // אמת שהקובץ הפיזי התעדכן (הבעיה המרכזית של async/await)
  let coursesFile = await readData('courses.json');
  record(
    'courses.json — הרשומה החדשה אכן נכתבה לקובץ',
    coursesFile.some((c) => c.id === courseId && c.name === newCourse.name)
  );

  // POST ולידציה: שם ריק
  r = await request('POST', '/courses/create', { name: '   ' });
  expectStatus('POST /courses/create — שם ריק נדחה', r, 400);

  // PUT עדכון
  r = await request('PUT', `/courses/${courseId}`, { description: 'תיאור מעודכן' });
  expectStatus('PUT /courses/:id — עודכן', r, 200);
  coursesFile = await readData('courses.json');
  record(
    'courses.json — העדכון נשמר בקובץ',
    coursesFile.find((c) => c.id === courseId)?.description === 'תיאור מעודכן'
  );

  // PUT מזהה לא קיים
  r = await request('PUT', '/courses/999999', { name: 'שם כלשהו' });
  expectStatus('PUT /courses/999999 — 404', r, 404);

  // PUT מזהה לא תקין
  r = await request('PUT', '/courses/abc', { name: 'שם כלשהו' });
  expectStatus('PUT /courses/abc — 400', r, 400);

  // DELETE
  r = await request('DELETE', `/courses/${courseId}`);
  expectStatus('DELETE /courses/:id — נמחק', r, 200);
  coursesFile = await readData('courses.json');
  record('courses.json — הרשומה הוסרה מהקובץ', !coursesFile.some((c) => c.id === courseId));

  // DELETE שוב (כבר לא קיים)
  r = await request('DELETE', `/courses/${courseId}`);
  expectStatus('DELETE /courses/:id — שוב 404', r, 404);

  // === Students ===
  console.log('\n--- Students ---');

  r = await request('GET', '/students');
  expectStatus('GET /students — הצלחה', r, 200);

  r = await request('POST', '/students', { name: 'פריט לדוגמה', age: 10 });
  expectStatus('POST /students — נוצר', r, 201);
  const studentId = r.body?.data?.id;
  let studentsFile = await readData('students.json');
  record(
    'students.json — התלמיד נכתב לקובץ',
    studentsFile.some((s) => s.id === studentId && s.age === 10)
  );

  // ולידציה: גיל שלילי
  r = await request('POST', '/students', { name: 'פריט לדוגמה', age: -5 });
  expectStatus('POST /students — גיל שלילי נדחה', r, 400);

  r = await request('GET', `/students/${studentId}`);
  expectStatus('GET /students/:id — הצלחה', r, 200);

  r = await request('PUT', `/students/${studentId}`, { age: 12 });
  expectStatus('PUT /students/:id — עודכן', r, 200);
  studentsFile = await readData('students.json');
  record(
    'students.json — העדכון נשמר בקובץ',
    studentsFile.find((s) => s.id === studentId)?.age === 12
  );

  r = await request('GET', '/students/999999');
  expectStatus('GET /students/999999 — 404', r, 404);

  // === Enrollments ===
  console.log('\n--- Enrollments ---');

  // ניצור סטודנט וקורס נוספים לרישום, כדי לא לגעת בנתונים המקוריים (גם אם הם ריקים)
  r = await request('POST', '/courses/create', { name: 'פריט 2', description: 'טקסט לדוגמה' });
  const tempCourseId = r.body?.data?.id;
  r = await request('GET', '/enrollments');
  expectStatus('GET /enrollments — הצלחה', r, 200);

  r = await request('POST', '/enrollments', { studentId, courseId: tempCourseId });
  expectStatus('POST /enrollments — נוצר', r, 201);
  const enrollmentId = r.body?.data?.id;
  let enrollmentsFile = await readData('enrollments.json');
  record(
    'enrollments.json — הרישום נכתב לקובץ',
    enrollmentsFile.some((e) => e.id === enrollmentId)
  );

  // כפילות: אותו זוג שוב — 400
  r = await request('POST', '/enrollments', { studentId, courseId: tempCourseId });
  expectStatus('POST /enrollments — כפילות נדחית', r, 400);

  // סטודנט/קורס לא קיימים — 400
  r = await request('POST', '/enrollments', { studentId: 999999, courseId: tempCourseId });
  expectStatus('POST /enrollments — מזהה לא קיים נדחה', r, 400);

  r = await request('PUT', `/enrollments/${enrollmentId}`, { studentId });
  expectStatus('PUT /enrollments/:id — עודכן', r, 200);

  r = await request('DELETE', `/enrollments/${enrollmentId}`);
  expectStatus('DELETE /enrollments/:id — נמחק', r, 200);
  enrollmentsFile = await readData('enrollments.json');
  record('enrollments.json — הרישום הוסר מהקובץ', !enrollmentsFile.some((e) => e.id === enrollmentId));

  // === Courses enroll / unenroll ===
  console.log('\n--- Courses enroll / unenroll ---');

  r = await request('POST', `/courses/${tempCourseId}/enroll`, { studentId });
  expectStatus('POST /courses/:id/enroll — הצלחה', r, 201);
  enrollmentsFile = await readData('enrollments.json');
  record(
    'enrollments.json — הרישום דרך /enroll נכתב לקובץ',
    enrollmentsFile.some((e) => e.studentId === studentId && e.courseId === tempCourseId)
  );

  r = await request('DELETE', `/courses/${tempCourseId}/unenroll`, { studentId });
  expectStatus('DELETE /courses/:id/unenroll — הצלחה', r, 200);

  r = await request('DELETE', `/courses/${tempCourseId}/unenroll`, { studentId });
  expectStatus('DELETE /courses/:id/unenroll — שוב 404', r, 404);

  // === מחיקה משורשרת ===
  console.log('\n--- Cascading delete ---');

  // הוספת רישום חדש ואז מחיקת הסטודנט — הרישום אמור להיעלם גם
  await request('POST', '/enrollments', { studentId, courseId: tempCourseId });
  r = await request('DELETE', `/students/${studentId}`);
  expectStatus('DELETE /students/:id — מחיקה משורשרת', r, 200);
  enrollmentsFile = await readData('enrollments.json');
  record(
    'enrollments.json — הרישומים של התלמיד נמחקו',
    !enrollmentsFile.some((e) => e.studentId === studentId)
  );
  studentsFile = await readData('students.json');
  record('students.json — התלמיד נמחק', !studentsFile.some((s) => s.id === studentId));

  // מחיקת הקורס הזמני
  await request('DELETE', `/courses/${tempCourseId}`);

  // === 404 של נתיב לא קיים ===
  r = await request('GET', '/no-such-route');
  expectStatus('GET /no-such-route — 404', r, 404);

  // === 500: קובץ JSON פגום ===
  // זה המדד הישיר לסעיף "במקרה של שגיאה — 500". שומרים את התוכן, מקלקלים
  // זמנית, מבקשים, בודקים 500, ומחזירים.
  console.log('\n--- 500 handling (JSON פגום) ---');
  const coursesBackup = await fs.readFile(path.join(DATA_DIR, 'courses.json'), 'utf-8');
  try {
    await fs.writeFile(path.join(DATA_DIR, 'courses.json'), '{ this is not json', 'utf-8');
    r = await request('GET', '/courses');
    expectStatus('GET /courses עם JSON פגום — 500', r, 500);
    record('שגיאת 500 — הודעה קצרה (שגיאת שרת פנימית)', r.body?.message === 'שגיאת שרת פנימית', `message=${JSON.stringify(r.body?.message)}`);
  } finally {
    await fs.writeFile(path.join(DATA_DIR, 'courses.json'), coursesBackup, 'utf-8');
  }
};

// ------------------------------------------------
// הרצה ראשית
// ------------------------------------------------
let server;

try {
  await backupData();
  console.log(`⏫ מגבה 3 קבצי JSON ומפעיל את השרת על פורט ${PORT}...`);
  server = await startServer();
  console.log('✓ השרת עלה');

  await runTests();
} catch (err) {
  console.error('\n✗ שגיאה כללית בבדיקה:', err.message);
  results.push({ name: 'שגיאה כללית', pass: false, detail: err.message });
} finally {
  if (server) server.kill();
  await restoreData();
}

// ------------------------------------------------
// סיכום
// ------------------------------------------------
const passed = results.filter((r) => r.pass).length;
const failed = results.length - passed;

console.log('\n============================================');
console.log(`סה"כ בדיקות: ${results.length}  |  עברו: ${passed}  |  נכשלו: ${failed}`);
console.log('============================================');

if (failed > 0) {
  console.log('\nנכשלו:');
  for (const r of results.filter((r) => !r.pass)) {
    console.log(`  ✗ ${r.name}${r.detail ? ` — ${r.detail}` : ''}`);
  }
  process.exit(1);
}
process.exit(0);
