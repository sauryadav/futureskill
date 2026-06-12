# Learning Management System (LMS) - Full Stack Application

A comprehensive, modern Learning Management System built with React.js, Express.js, and MongoDB. Designed specifically for college education with support for multiple user roles: Students, Teachers, and Admins.

## 📋 Features

### For Students
- ✅ User Registration & Login
- ✅ Dashboard with enrolled courses
- ✅ Watch video lectures
- ✅ Download course materials (PDFs)
- ✅ Submit assignments
- ✅ Take online MCQ tests/quizzes
- ✅ View grades and results
- ✅ Track learning progress with graphs
- ✅ Participate in course discussions
- ✅ Get notifications for new assignments/results

### For Teachers
- ✅ Create and manage courses
- ✅ Upload video lectures and materials
- ✅ Create assignments
- ✅ Create and manage quizzes
- ✅ View student submissions
- ✅ Grade assignments and provide feedback
- ✅ View class analytics
- ✅ Send notifications to students

### For Admin
- ✅ Manage all users (students/teachers)
- ✅ Create and assign courses
- ✅ View system-wide analytics
- ✅ User role management
- ✅ Enable/disable user accounts
- ✅ Dashboard with platform statistics

### Additional Features
- 🔐 JWT Authentication & Authorization
- 📱 Fully Responsive Design (Mobile + Desktop)
- 📊 Progress Tracking with Analytics
- 🔔 Real-time Notifications
- 💬 Discussion Forums
- 🎯 Comprehensive Search
- 📈 Grade Management
- 🎨 Modern UI/UX

## 🏗️ Project Structure

```
LMS/
├── backend/
│   ├── models/              # MongoDB schemas
│   │   ├── User.js         # User model (Student, Teacher, Admin)
│   │   ├── Course.js       # Course model
│   │   ├── Assignment.js   # Assignment model
│   │   ├── Quiz.js         # Quiz/Test model
│   │   ├── Notification.js # Notification model
│   │   ├── Discussion.js   # Discussion forum model
│   │   └── Progress.js     # Progress tracking model
│   ├── routes/             # API routes
│   │   ├── authRoutes.js
│   │   ├── courseRoutes.js
│   │   ├── assignmentRoutes.js
│   │   ├── quizRoutes.js
│   │   ├── notificationRoutes.js
│   │   ├── discussionRoutes.js
│   │   ├── progressRoutes.js
│   │   └── userRoutes.js
│   ├── controllers/        # Business logic
│   │   ├── authController.js
│   │   ├── courseController.js
│   │   ├── assignmentController.js
│   │   ├── quizController.js
│   │   ├── notificationController.js
│   │   ├── discussionController.js
│   │   ├── progressController.js
│   │   └── userController.js
│   ├── middleware/         # Custom middleware
│   │   ├── auth.js        # JWT authentication
│   │   └── errorHandler.js
│   ├── server.js          # Express app setup
│   ├── package.json
│   └── .env               # Environment variables
│
└── frontend/
    ├── src/
    │   ├── components/     # React components
    │   │   └── Navigation.js
    │   ├── pages/         # Page components
    │   │   ├── LoginPage.js
    │   │   ├── RegisterPage.js
    │   │   ├── StudentDashboard.js
    │   │   ├── TeacherDashboard.js
    │   │   ├── AdminPanel.js
    │   │   ├── CoursePage.js
    │   │   └── ... more pages
    │   ├── api/           # API calls
    │   │   └── api.js     # Axios instance & endpoints
    │   ├── context/       # React Context
    │   │   └── AuthContext.js
    │   ├── styles/        # CSS files
    │   │   ├── global.css
    │   │   ├── navigation.css
    │   │   ├── auth.css
    │   │   ├── dashboard.css
    │   │   ├── course.css
    │   │   ├── teacher-dashboard.css
    │   │   └── admin.css
    │   ├── App.js
    │   └── index.js
    ├── public/
    │   └── index.html
    └── package.json
```

## 🚀 Setup Instructions

### Prerequisites
- Node.js (v14+)
- MongoDB (Local or Atlas)
- npm or yarn

### Backend Setup

1. **Navigate to backend directory**
   ```bash
   cd backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Create .env file** (or modify existing one)
   ```env
   MONGODB_URI=mongodb://localhost:27017/lms_db
   JWT_SECRET=your_secret_key_change_in_production
   JWT_EXPIRE=7d
   PORT=5000
   NODE_ENV=development
   ```

4. **Start MongoDB**
   - If using local MongoDB: `mongod`
   - If using MongoDB Atlas: Update MONGODB_URI with your connection string

5. **Run the backend server**
   ```bash
   npm start        # Production mode
   npm run dev      # Development mode (with nodemon)
   ```

Backend will run on: `http://localhost:5000`

### Frontend Setup

1. **Navigate to frontend directory**
   ```bash
   cd frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start development server**
   ```bash
   npm start
   ```

Frontend will run on: `http://localhost:3000`

## 📖 API Documentation

### Authentication Endpoints
```
POST   /api/auth/register        - Register new user
POST   /api/auth/login           - Login user
GET    /api/auth/me              - Get current user (Protected)
```

### Course Endpoints
```
GET    /api/courses              - Get all courses
GET    /api/courses/:id          - Get course by ID
POST   /api/courses              - Create course (Teacher/Admin)
PUT    /api/courses/:id          - Update course (Teacher/Admin)
POST   /api/courses/:id/enroll   - Enroll in course (Student)
GET    /api/courses/enrolled     - Get enrolled courses (Student)
```

### Assignment Endpoints
```
GET    /api/assignments/course/:courseId      - Get assignments
POST   /api/assignments                        - Create assignment (Teacher)
POST   /api/assignments/:id/submit             - Submit assignment (Student)
POST   /api/assignments/:id/grade/:studentId  - Grade assignment (Teacher)
```

### Quiz Endpoints
```
GET    /api/quizzes/course/:courseId  - Get quizzes
GET    /api/quizzes/:id               - Get quiz details
POST   /api/quizzes                    - Create quiz (Teacher)
POST   /api/quizzes/:id/submit        - Submit quiz (Student)
GET    /api/quizzes/:id/results       - Get quiz results (Student)
```

### Notification Endpoints
```
GET    /api/notifications                    - Get notifications
PUT    /api/notifications/:id/read           - Mark as read
PUT    /api/notifications/mark-all-read     - Mark all as read
DELETE /api/notifications/:id                - Delete notification
```

### Discussion Endpoints
```
GET    /api/discussions/course/:courseId  - Get discussions
POST   /api/discussions                    - Create discussion
POST   /api/discussions/:id/reply         - Add reply
POST   /api/discussions/:id/like          - Like discussion
```

### Progress Endpoints
```
GET    /api/progress                           - Get all progress
GET    /api/progress/course/:courseId          - Get course progress
PUT    /api/progress/lecture                   - Update lecture progress
GET    /api/progress/analytics/course/:courseId - Get analytics
```

### User Endpoints
```
GET    /api/users                  - Get all users (Admin)
GET    /api/users/:id              - Get user profile
PUT    /api/users/:id              - Update profile
PUT    /api/users/:id/change-password   - Change password
PUT    /api/users/:id/toggle-status     - Enable/Disable user (Admin)
DELETE /api/users/:id              - Delete user (Admin)
```

## 🔐 Authentication & Authorization

- JWT tokens stored in localStorage
- Token included in all protected requests via Authorization header
- Different permissions based on user roles:
  - **Student**: Can view courses, submit assignments, take quizzes
  - **Teacher**: Can create courses, grade assignments, create quizzes
  - **Admin**: Full system access

## 🎨 UI/UX Features

- Modern gradient designs
- Responsive grid layouts
- Smooth animations and transitions
- Mobile-first approach
- Accessible navigation
- Clean and intuitive interface

## 📱 Responsive Design

- Desktop (1200px+)
- Tablet (768px - 1199px)
- Mobile (< 768px)

## 🧪 Testing the Application

### Demo Accounts (To be created)

**Student:**
- Email: student@email.com
- Password: password

**Teacher:**
- Email: teacher@email.com
- Password: password

**Admin:**
- Email: admin@email.com
- Password: password

### Test Workflow

1. Register as a Student
2. Browse available courses
3. Enroll in a course
4. View course materials
5. Submit assignments
6. Take quizzes
7. Check progress and grades

## 🐛 Troubleshooting

### MongoDB Connection Error
- Ensure MongoDB is running
- Check connection string in .env
- For MongoDB Atlas: Whitelist IP addresses

### Port Already in Use
```bash
# Kill process on port 5000
lsof -ti:5000 | xargs kill -9

# Kill process on port 3000
lsof -ti:3000 | xargs kill -9
```

### CORS Errors
- Ensure backend is running on http://localhost:5000
- Check CORS configuration in server.js

## 📝 Environment Variables

**Backend (.env)**
```env
MONGODB_URI=mongodb://localhost:27017/lms_db
JWT_SECRET=your_secret_key
JWT_EXPIRE=7d
PORT=5000
NODE_ENV=development
```

## 🚀 Deployment

### Backend (Heroku/Railway)
1. Create account on Heroku/Railway
2. Connect GitHub repository
3. Set environment variables
4. Deploy

### Frontend (Vercel/Netlify)
1. Build the app: `npm run build`
2. Deploy to Vercel/Netlify
3. Update API base URL for production

## 📚 Database Schema

### User
- firstName, lastName, email, password
- role (student/teacher/admin)
- enrolledCourses, createdCourses
- profile information

### Course
- title, description, code
- teacher (ref), enrolledStudents (array)
- lectures (array), status
- ratings and reviews

### Assignment
- title, description, dueDate
- course (ref), teacher (ref)
- submissions (array with grades)

### Quiz
- title, questions (array)
- course (ref), teacher (ref)
- attempts (array with scores)

### Progress
- student (ref), course (ref)
- lecturesCompleted, assignmentsSubmitted
- quizzesAttempted, overallGrade
- completionPercentage

## 🛠️ Technologies Used

**Frontend:**
- React.js 18
- React Router v6
- Axios for API calls
- CSS3 for styling
- React Icons

**Backend:**
- Node.js & Express.js
- MongoDB & Mongoose
- JWT for authentication
- Bcryptjs for password hashing
- Multer for file uploads

## 📄 License

This project is open source and available under the MIT License.

## 👨‍💻 Author

Created as a comprehensive LMS solution for college education.

## 🤝 Contributing

Contributions are welcome! Feel free to fork and submit pull requests.

## 📞 Support

For issues and questions, please open an issue on GitHub.

---

**Happy Learning! 🎓**
