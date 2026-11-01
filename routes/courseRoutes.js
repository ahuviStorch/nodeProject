import express from 'express';
import { checkAuthKey, requireAdmin } from '../middlewares/authMiddleware.js';
import * as courseController from '../controllers/courseController.js';

const router = express.Router();

// ⚠️ הסדר כאן עובד נכון: הנתיב הקבוע '/create' נרשם לפני הנתיב הדינמי '/:id'.
// אילו '/:id' היה נרשם ראשון עם POST — 'POST /api/courses/create' היה נתפס
// כאילו "create" הוא המזהה. כרגע אין POST '/:id', אבל שמירה על הסדר הזה
// מונעת את התקלה הזו אם נתיב כזה יתווסף בעתיד.

// 🔓 נתיבים ציבוריים
router.get('/', courseController.getCoursesHandler);

// 🛡️ נתיבי מנהל (דורשים אימות מפתח + הרשאת מנהל)
router.post('/create', checkAuthKey, requireAdmin, courseController.createCourseHandler);
router.put('/:id', checkAuthKey, requireAdmin, courseController.updateCourseHandler);
router.delete('/:id', checkAuthKey, requireAdmin, courseController.deleteCourseHandler);

// 👥 נתיבי הרשמה (דורשים אימות מפתח)
router.post('/:id/enroll', checkAuthKey, courseController.enrollStudentHandler);
router.delete('/:id/unenroll', checkAuthKey, courseController.unenrollStudentHandler);

export default router;
