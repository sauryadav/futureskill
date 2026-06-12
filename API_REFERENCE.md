// BACKEND API ENDPOINTS REFERENCE

/**
 * ============================================
 * AUTHENTICATION ENDPOINTS
 * ============================================
 */

// Register new user
POST /api/auth/register
Body: {
  "firstName": "John",
  "lastName": "Doe",
  "email": "user@example.com",
  "password": "password123",
  "role": "student" // student, teacher, admin
}

// Login user
POST /api/auth/login
Body: {
  "email": "user@example.com",
  "password": "password123"
}
Response: { token, user }

// Get current logged-in user
GET /api/auth/me
Header: Authorization: Bearer {token}


/**
 * ============================================
 * COURSE ENDPOINTS
 * ============================================
 */

// Get all courses (with search)
GET /api/courses?search=web&status=active

// Get single course details
GET /api/courses/{courseId}

// Create new course (Teacher/Admin only)
POST /api/courses
Header: Authorization: Bearer {token}
Body: {
  "title": "Course Name",
  "description": "Course Description",
  "code": "CS101",
  "capacity": 50,
  "semester": 1,
  "credits": 3
}

// Enroll student in course
POST /api/courses/{courseId}/enroll
Header: Authorization: Bearer {token}

// Get student's enrolled courses
GET /api/courses/enrolled
Header: Authorization: Bearer {token}

// Update course (Teacher/Admin only)
PUT /api/courses/{courseId}
Header: Authorization: Bearer {token}
Body: { /* course data */ }


/**
 * ============================================
 * ASSIGNMENT ENDPOINTS
 * ============================================
 */

// Get assignments for a course
GET /api/assignments/course/{courseId}
Header: Authorization: Bearer {token}

// Create assignment (Teacher only)
POST /api/assignments
Header: Authorization: Bearer {token}
Body: {
  "title": "Assignment 1",
  "description": "Do this task",
  "course": "{courseId}",
  "dueDate": "2024-12-31",
  "totalPoints": 100
}

// Submit assignment (Student only)
POST /api/assignments/{assignmentId}/submit
Header: Authorization: Bearer {token}
Body: {
  "fileUrl": "https://example.com/submission.pdf"
}

// Grade assignment (Teacher only)
POST /api/assignments/{assignmentId}/grade/{studentId}
Header: Authorization: Bearer {token}
Body: {
  "marks": 85,
  "feedback": "Good work!"
}


/**
 * ============================================
 * QUIZ ENDPOINTS
 * ============================================
 */

// Get quizzes for a course
GET /api/quizzes/course/{courseId}
Header: Authorization: Bearer {token}

// Get quiz details and questions
GET /api/quizzes/{quizId}
Header: Authorization: Bearer {token}

// Create quiz (Teacher only)
POST /api/quizzes
Header: Authorization: Bearer {token}
Body: {
  "title": "Quiz 1",
  "description": "Test your knowledge",
  "course": "{courseId}",
  "duration": 30,
  "totalPoints": 100,
  "questions": [
    {
      "question": "What is HTML?",
      "options": ["A", "B", "C", "D"],
      "correctAnswer": 0,
      "points": 10
    }
  ]
}

// Submit quiz (Student only)
POST /api/quizzes/{quizId}/submit
Header: Authorization: Bearer {token}
Body: {
  "responses": [
    { "questionIndex": 0, "selectedAnswer": 0 }
  ],
  "totalTime": 1800
}

// Get quiz results
GET /api/quizzes/{quizId}/results
Header: Authorization: Bearer {token}


/**
 * ============================================
 * NOTIFICATION ENDPOINTS
 * ============================================
 */

// Get all notifications
GET /api/notifications?unreadOnly=false
Header: Authorization: Bearer {token}

// Mark notification as read
PUT /api/notifications/{notificationId}/read
Header: Authorization: Bearer {token}

// Mark all as read
PUT /api/notifications/mark-all-read
Header: Authorization: Bearer {token}

// Delete notification
DELETE /api/notifications/{notificationId}
Header: Authorization: Bearer {token}


/**
 * ============================================
 * DISCUSSION ENDPOINTS
 * ============================================
 */

// Get discussions for a course
GET /api/discussions/course/{courseId}?sortBy=trending
Header: Authorization: Bearer {token}

// Create discussion
POST /api/discussions
Header: Authorization: Bearer {token}
Body: {
  "title": "Question about XYZ",
  "content": "I don't understand...",
  "course": "{courseId}",
  "tags": ["html", "css"]
}

// Add reply to discussion
POST /api/discussions/{discussionId}/reply
Header: Authorization: Bearer {token}
Body: {
  "content": "Try doing this..."
}

// Like discussion
POST /api/discussions/{discussionId}/like
Header: Authorization: Bearer {token}


/**
 * ============================================
 * PROGRESS ENDPOINTS
 * ============================================
 */

// Get all student progress
GET /api/progress
Header: Authorization: Bearer {token}

// Get progress for specific course
GET /api/progress/course/{courseId}
Header: Authorization: Bearer {token}

// Update lecture progress
PUT /api/progress/lecture
Header: Authorization: Bearer {token}
Body: {
  "course": "{courseId}",
  "lectureIndex": 0,
  "watchDuration": 1800
}

// Get course analytics (Teacher/Admin only)
GET /api/progress/analytics/course/{courseId}
Header: Authorization: Bearer {token}


/**
 * ============================================
 * USER ENDPOINTS
 * ============================================
 */

// Get all users (Admin only)
GET /api/users?role=student&search=john
Header: Authorization: Bearer {token}

// Get user profile
GET /api/users/{userId}
Header: Authorization: Bearer {token}

// Update user profile
PUT /api/users/{userId}
Header: Authorization: Bearer {token}
Body: {
  "firstName": "John",
  "bio": "I love coding",
  "phone": "+1234567890"
}

// Change password
PUT /api/users/{userId}/change-password
Header: Authorization: Bearer {token}
Body: {
  "currentPassword": "old123",
  "newPassword": "new456"
}

// Toggle user status (Admin only)
PUT /api/users/{userId}/toggle-status
Header: Authorization: Bearer {token}

// Delete user (Admin only)
DELETE /api/users/{userId}
Header: Authorization: Bearer {token}


/**
 * ============================================
 * NOTES
 * ============================================
 *
 * - All protected endpoints require JWT token
 * - Token should be sent in Authorization header: "Bearer {token}"
 * - Token is received from login/register endpoints
 * - Store token in localStorage on client
 * - Include token in all subsequent requests
 * - If token expired, user redirected to login
 *
 */
