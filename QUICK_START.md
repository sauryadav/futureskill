/**
 * ====================================================================
 * QUICK START GUIDE - Learning Management System (LMS)
 * ====================================================================
 * 
 * Follow these steps to get the LMS running on your machine
 */

// ====================================================================
// STEP 1: Prerequisites Installation
// ====================================================================

/*
Before starting, ensure you have:

1. Node.js (v14 or higher)
   → Download from: https://nodejs.org/
   → Verify: node -v && npm -v

2. MongoDB (Local or Cloud)
   Option A: Local MongoDB
   → Download from: https://www.mongodb.com/try/download/community
   → Install and start MongoDB service
   
   Option B: MongoDB Atlas (Cloud)
   → Create account at: https://www.mongodb.com/cloud/atlas
   → Create a cluster and get connection string
   
3. Code Editor
   → VS Code (Recommended)
   → Download from: https://code.visualstudio.com/

4. Git (for version control)
   → Download from: https://git-scm.com/
*/

// ====================================================================
// STEP 2: Project Setup
// ====================================================================

// Clone or extract the project
cd "future skill 5"

// ====================================================================
// STEP 3: Backend Setup
// ====================================================================

cd backend

// Install dependencies
npm install

// Create .env file from .env.example
cp .env.example .env
// (On Windows: copy .env.example .env)

// Edit .env file with your configuration
// MONGODB_URI=mongodb://localhost:27017/lms_db

// Seed database with demo data (optional)
npm run seed
// This will create demo users and courses

// Start backend server
npm start
// Server runs on: http://localhost:5000
// You'll see: "Server running on port 5000"

// For development with auto-reload
npm run dev

// ====================================================================
// STEP 4: Frontend Setup (In new terminal)
// ====================================================================

cd frontend

// Install dependencies
npm install

// Start frontend development server
npm start
// Browser will open: http://localhost:3000

// ====================================================================
// STEP 5: Testing the Application
// ====================================================================

/*
LOGIN CREDENTIALS:

1. Student Account
   Email: student@email.com
   Password: password

2. Teacher Account
   Email: teacher@email.com
   Password: password

3. Admin Account
   Email: admin@email.com
   Password: password

TEST WORKFLOW:
1. Login with any account
2. Click on "Dashboard"
3. Browse features based on your role:
   - Students: View courses, submit assignments, take quizzes
   - Teachers: Create courses, view submissions, grade assignments
   - Admins: Manage users and courses
*/

// ====================================================================
// STEP 6: Building for Production
// ====================================================================

// Frontend Build
cd frontend
npm run build
// Creates optimized build in /build folder

// Backend is already production-ready
// Just ensure NODE_ENV=production in .env

// ====================================================================
// USEFUL NPM COMMANDS
// ====================================================================

/*
BACKEND:
  npm start          → Start server
  npm run dev        → Start with nodemon (auto-reload)
  npm install        → Install packages from package.json

FRONTEND:
  npm start          → Start dev server (auto-reload)
  npm run build      → Create production build
  npm test           → Run tests

COMMON ISSUES:
  Port 5000 in use:   lsof -ti:5000 | xargs kill -9
  Port 3000 in use:   lsof -ti:3000 | xargs kill -9
  Clear node_modules: rm -rf node_modules && npm install
*/

// ====================================================================
// PROJECT STRUCTURE AT A GLANCE
// ====================================================================

/*
future skill 5/
├── backend/
│   ├── models/           (Database schemas)
│   ├── routes/           (API endpoints)
│   ├── controllers/      (Business logic)
│   ├── middleware/       (Auth, error handling)
│   ├── server.js         (Express app)
│   ├── package.json      (Dependencies)
│   ├── .env              (Environment variables)
│   └── seed.js           (Demo data)
│
├── frontend/
│   ├── src/
│   │   ├── components/   (React components)
│   │   ├── pages/        (Page components)
│   │   ├── api/          (API calls)
│   │   ├── context/      (Auth context)
│   │   ├── styles/       (CSS files)
│   │   ├── App.js        (Main component)
│   │   └── index.js      (Entry point)
│   ├── public/           (Static files)
│   └── package.json      (Dependencies)
│
├── README.md             (Full documentation)
├── EXPLANATION.md        (Detailed explanation)
├── API_REFERENCE.md      (API endpoints)
└── .gitignore           (Files to ignore)
*/

// ====================================================================
// CREATING YOUR FIRST COURSE (As Teacher)
// ====================================================================

/*
1. Login as teacher: teacher@email.com

2. Go to Teacher Dashboard

3. Click "+ Create New Course"

4. Fill in course details:
   - Title: "Introduction to Web Development"
   - Description: "Learn HTML, CSS, JavaScript"
   - Code: "CS101"
   - Capacity: 50 students
   - Semester: 1
   - Credits: 3

5. Click "Create Course"

6. Add lectures to your course:
   - Title: "HTML Basics"
   - Video URL: (YouTube/Vimeo link)
   - Duration: 45 minutes
   - Add PDF resources

7. Create assignments:
   - Title: "Assignment 1"
   - Due Date: Set date
   - Total Points: 100

8. Create quizzes:
   - Add MCQ questions
   - Set passing score
   - Set time limit
*/

// ====================================================================
// ENROLLING IN A COURSE (As Student)
// ====================================================================

/*
1. Login as student: student@email.com

2. Go to "Courses" section

3. Browse available courses

4. Click "Enroll" on a course

5. Course appears in your dashboard

6. Click "Continue Learning"

7. View lectures, submit assignments, take quizzes
*/

// ====================================================================
// IMPORTANT NOTES
// ====================================================================

/*
1. JWT TOKENS:
   - Stored in browser localStorage
   - Expires in 7 days
   - Auto-refreshes on login

2. MONGODB:
   - All data is stored in MongoDB
   - Collections: users, courses, assignments, quizzes, etc.
   - Can view in MongoDB Compass GUI

3. API REQUESTS:
   - All protected endpoints require JWT token
   - Token automatically included by Axios interceptor
   - If token expired, user redirected to login

4. FILE UPLOADS:
   - Current limit: 50MB
   - Can be changed in backend/.env
   - Files stored as URLs in MongoDB

5. CORS:
   - Allows frontend (localhost:3000) to access backend
   - Change in server.js if deploying
*/

// ====================================================================
// DEPLOYMENT GUIDE (Quick Overview)
// ====================================================================

/*
FRONTEND (Vercel):
  1. Push code to GitHub
  2. Go to vercel.com and connect GitHub
  3. Select your repository
  4. Set build command: npm run build
  5. Deploy

BACKEND (Heroku/Railway):
  1. Create account on Heroku or Railway
  2. Connect your GitHub repository
  3. Set environment variables in dashboard
  4. Deploy

DATABASE (MongoDB Atlas):
  1. Create cluster on mongodb.com/cloud/atlas
  2. Get connection string
  3. Add IP whitelist
  4. Update MONGODB_URI in .env
*/

// ====================================================================
// GETTING HELP
// ====================================================================

/*
If you encounter issues:

1. Check README.md for detailed setup
2. Review EXPLANATION.md for architecture
3. See API_REFERENCE.md for API endpoints
4. Check backend logs: npm start output
5. Check browser console: F12 → Console tab
6. Check MongoDB connection
7. Verify all ports are available

ERROR: "Cannot connect to MongoDB"
  → Ensure mongod is running
  → Check connection string in .env

ERROR: "Port 5000 already in use"
  → Kill process: lsof -ti:5000 | xargs kill -9
  → Or change PORT in .env

ERROR: "CORS error"
  → Restart backend server
  → Check if frontend is on localhost:3000

ERROR: "Token invalid"
  → Clear localStorage: localStorage.clear()
  → Login again
*/

// ====================================================================
// NEXT STEPS
// ====================================================================

/*
Now that you have LMS running:

1. Explore the codebase
2. Try creating courses (as teacher)
3. Enroll in courses (as student)
4. Submit assignments
5. Take quizzes
6. Check analytics (as admin/teacher)
7. Customize colors, fonts in CSS files
8. Add your own features
9. Deploy to production
10. Share with others!

Happy Learning! 🎓
*/
