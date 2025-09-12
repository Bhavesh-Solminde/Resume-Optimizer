# Resume Optimizer - AI Resume Co-Pilot

A full-stack web application that helps users optimize their resumes using AI analysis and provides ATS-friendly recommendations.

## 🚀 Features

- **AI-Powered Resume Analysis**: Get detailed feedback on your resume
- **ATS Optimization Score**: Check how ATS-friendly your resume is
- **Skill Gap Analysis**: Identify missing skills and get learning recommendations
- **Professional UI**: Beautiful, responsive design with dark mode support
- **User Authentication**: Secure login/signup with JWT tokens
- **PDF Upload**: Support for PDF resume uploads
- **Real-time Analysis**: Streaming AI analysis results

## 🛠️ Tech Stack

### Frontend

- **React 19** with Vite
- **Tailwind CSS** for styling
- **Dark mode** support
- **Responsive design**

### Backend

- **Node.js** with Express.js
- **MongoDB** with Mongoose
- **JWT Authentication**
- **OpenAI API** integration
- **PDF parsing** with pdf-parse
- **Session management**

## 📦 Installation

### Prerequisites

- Node.js (v16 or higher)
- MongoDB (local or cloud)
- OpenAI API key

### 1. Clone the repository

```bash
git clone https://github.com/Bhavesh-Solminde/Resume-Optimizer.git
cd Resume-Optimizer
```

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your configuration
npm start
```

### 3. Frontend Setup

```bash
cd ../frontend-vite
npm install
npm run dev
```

### 4. Environment Variables

Copy `backend/.env.example` to `backend/.env` and configure:

```env
MONGODB_URI=mongodb://localhost:27017/resume-optimizer
SESSION_SECRET=your-super-secret-session-key
JWT_SECRET=your-jwt-secret-key
OPENAI_API_KEY=your-openai-api-key
CLIENT_URL=http://localhost:5173
```

## 🚀 Getting Started

Follow these step-by-step instructions to run the Resume Optimizer website locally:

### Step 1: Prerequisites

Ensure you have the following installed:

- **Node.js** (v16 or higher) - [Download here](https://nodejs.org/)
- **MongoDB** - [Download here](https://www.mongodb.com/try/download/community) or use [MongoDB Atlas](https://www.mongodb.com/atlas)
- **Git** - [Download here](https://git-scm.com/)

### Step 2: Clone and Setup

```bash
# Clone the repository
git clone https://github.com/Bhavesh-Solminde/Resume-Optimizer.git
cd Resume-Optimizer

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend-vite
npm install
cd ..
```

### Step 3: Environment Configuration

Create a `.env` file in the `backend` directory:

```bash
# Navigate to backend directory
cd backend

# Copy example environment file
cp .env.example .env
```

Edit the `.env` file with your configuration:

```env
# Database Configuration
MONGODB_URI=mongodb://localhost:27017/resume-optimizer

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=7d

# Session Configuration
SESSION_SECRET=your-super-secret-session-key-change-in-production

# OpenAI Configuration (Required for AI features)
OPENAI_API_KEY=your-openai-api-key-here

# Server Configuration
PORT=8080
NODE_ENV=development

# Frontend URL
CLIENT_URL=http://localhost:5173
```

### Step 4: Start the Database

#### Option A: Local MongoDB

```bash
# Start MongoDB service (Windows)
net start MongoDB

# Or start manually
mongod --dbpath "C:\data\db"
```

#### Option B: MongoDB Atlas (Cloud)

1. Create account at [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Create cluster and get connection string
3. Update `MONGODB_URI` in `.env` file

### Step 5: Start the Backend Server

```bash
# From the backend directory
cd backend
npm run dev
```

You should see:

```
🚀 Resume Optimizer Server started successfully
📍 Server running on: http://0.0.0.0:8080
✅ MongoDB connected successfully
```

### Step 6: Start the Frontend Server

Open a **new terminal** and run:

```bash
# From the project root directory
cd frontend-vite
npm run dev
```

You should see:

```
VITE v7.1.5  ready in 840 ms
➜  Local:   http://localhost:5173/
```

### Step 7: Access the Website

1. **Frontend (Main Website)**: http://localhost:5173
2. **Backend API**: http://localhost:8080
3. **API Health Check**: http://localhost:8080/api/health

## ✅ Verification

Test that everything is working:

```bash
# Test backend API
curl http://localhost:8080/api/health

# Should return:
# {"status":"success","message":"Resume Optimizer API is running","environment":"development"}
```

## 🛠️ Development Commands

### Backend Commands

```bash
cd backend
npm run dev          # Start development server with auto-reload
npm start           # Start production server
npm run lint        # Run ESLint
npm test            # Run tests
```

### Frontend Commands

```bash
cd frontend-vite
npm run dev         # Start development server
npm run build       # Build for production
npm run preview     # Preview production build
npm run lint        # Run ESLint
```

## 🚨 Troubleshooting

### Common Issues:

1. **MongoDB Connection Error**

   - Ensure MongoDB service is running
   - Check `MONGODB_URI` in `.env` file
   - Verify MongoDB is accessible on port 27017

2. **Port Already in Use**

   - Change `PORT` in backend `.env` file
   - Kill existing processes: `npx kill-port 8080`

3. **Missing OpenAI API Key**

   - Get API key from [OpenAI Platform](https://platform.openai.com/)
   - Add to `.env` file as `OPENAI_API_KEY`

4. **CORS Errors**
   - Ensure frontend URL is correctly set in backend CORS configuration
   - Check `CLIENT_URL` in `.env` file

### Get Help:

- Check the terminal logs for detailed error messages
- Ensure all dependencies are installed: `npm install`
- Verify Node.js version: `node --version` (should be v16+)

## 📡 API Endpoints

### Authentication Routes

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user profile
- `PUT /api/auth/profile` - Update user profile
- `PUT /api/auth/password` - Change password

### Resume Routes (Protected)

- `GET /api/resumes` - Get user's resumes
- `POST /api/resumes` - Create new resume
- `GET /api/resumes/:id` - Get specific resume
- `PUT /api/resumes/:id` - Update resume
- `DELETE /api/resumes/:id` - Delete resume

### Optimization Routes (Protected)

- `POST /api/optimize/analyze` - Comprehensive resume analysis (streaming)
- `POST /api/optimize/quick` - Quick ATS score check
- `GET /api/optimize/history` - Get analysis history
- `POST /api/optimize/feedback` - Submit feedback on analysis

### Public Routes

- `GET /api/health` - API health check
- `GET /` - API welcome message

## 🎯 Features in Detail

### AI Analysis

- Comprehensive resume scoring (0-100)
- ATS compatibility checking
- Skill gap analysis with learning resources
- Before/after improvement examples
- Actionable feedback with specific suggestions

### User Experience

- Professional ATS-style report design
- Circular progress indicators
- Color-coded sections (strengths vs gaps)
- Learning resource recommendations
- Responsive design for all devices

## 🔧 Development

### Project Structure

```
Resume-Optimizer/
├── backend/                 # Express.js API (Refactored Clean Architecture)
│   ├── src/                # Source code
│   │   ├── config/         # Environment, database, logging configuration
│   │   ├── controllers/    # Request handlers with proper error management
│   │   ├── models/         # Enhanced MongoDB models with business logic
│   │   ├── services/       # Business logic layer (AI, optimization, parsing)
│   │   ├── routes/         # Clean route definitions with middleware
│   │   ├── middleware/     # Security, validation, error handling
│   │   ├── utils/          # Validation functions and constants
│   │   ├── tests/          # Test files
│   │   ├── app.js          # Express application configuration
│   │   └── server.js       # Server startup logic
│   ├── package.json        # Dependencies and scripts
│   └── .env                # Environment variables
├── frontend-vite/          # React frontend with Vite
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── context/        # React context (AuthContext)
│   │   └── assets/         # Static assets
│   ├── public/             # Public files
│   ├── package.json        # Dependencies and scripts
│   └── vite.config.js      # Vite configuration
├── data/                   # MongoDB data directory (if local)
└── README.md               # Project documentation
```

### Available Scripts

#### Backend (Clean Architecture)

- `npm start` - Start production server (`node src/server.js`)
- `npm run dev` - Start development server with auto-reload (`nodemon src/server.js`)
- `npm run dev:debug` - Start with debugging enabled
- `npm test` - Run test suite with Jest
- `npm run test:watch` - Run tests in watch mode
- `npm run test:coverage` - Run tests with coverage report
- `npm run lint` - Run ESLint for code quality
- `npm run lint:fix` - Fix ESLint issues automatically

#### Frontend (Vite + React)

- `npm run dev` - Start Vite development server (hot reload)
- `npm run build` - Build optimized production bundle
- `npm run preview` - Preview production build locally
- `npm run lint` - Run ESLint for React code

## 🔐 Security Features

- JWT token authentication
- Session management with MongoDB store
- Rate limiting for API endpoints
- Helmet.js security headers
- CORS configuration
- Input validation and sanitization

## 🌐 Deployment

### Backend (Render/Railway/Heroku)

1. Set environment variables
2. Use MongoDB Atlas for database
3. Deploy backend first, note the URL

### Frontend (Vercel/Netlify)

1. Update API endpoints to backend URL
2. Build and deploy frontend

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- OpenAI for GPT-4 API
- MongoDB for database
- React and Vite teams
- Tailwind CSS for styling

📈 **Live Resume Score**: Users get an initial score for their resume. An editable text area allows them to implement suggestions and see their score update in real-time, gamifying the resume improvement process.

🔍 **ATS Simulation**: Shows exactly how Applicant Tracking Systems parse your resume, highlighting potential formatting issues.

🎯 **Keyword Optimization**: Compares your resume against job descriptions and provides percentage match scores with suggestions.

🛠️ Tech Stack

**Frontend**

- Framework: React 18
- Styling: Tailwind CSS
- Libraries:
  - `pdf-parse` for client-side resume parsing
  - `react-diff-viewer` for visualizing feedback
  - Fetch API for handling streamed responses

**Backend**

- Runtime: Node.js
- Framework: Express.js
- Middleware: `cors`, `dotenv`
- AI: OpenAI API (GPT-4o) with streaming support

⚙️ Getting Started
To get a local copy up and running, follow these simple steps.

**Prerequisites**

- Node.js (v16 or higher) and npm installed
- An OpenAI API Key (get one at https://platform.openai.com/)

**Installation & Setup**

1. **Clone the repository:**

   ```bash
   git clone https://github.com/Bhavesh-Solminde/Resume-Optimizer.git
   cd Resume-Optimizer
   ```

2. **Backend Setup:**

   ```bash
   cd backend
   npm install
   ```

3. **Create a `.env` file in the backend directory:**

   ```bash
   cp .env.example .env
   ```

   Then edit the `.env` file and add your OpenAI API key:

   ```
   OPENAI_API_KEY='your_actual_openai_api_key_here'
   ```

4. **Frontend Setup:**
   ```bash
   cd ../frontend
   npm install
   ```

**Running the Application**

1. **Start the Backend Server** (from the `/backend` directory):

   ```bash
   npm start
   ```

   The server will be running on http://localhost:8080

2. **Start the Frontend Application** (from the `/frontend` directory):
   ```bash
   npm start
   ```
   The React app will open in your browser at http://localhost:3000

🚀 **Usage**

1. Upload your resume (PDF format)
2. Paste a job description in the text area
3. Click "Analyze Resume" to get real-time AI feedback
4. Watch as the AI streams personalized suggestions
5. Use the live editor to implement changes and see your score update
6. Explore the visual diff view to see before/after improvements
7. Check the skill gap analysis for learning recommendations

📊 **API Endpoints**

- `POST /api/analyze` - Main streaming analysis endpoint
- `POST /api/score` - Quick score calculation for live updates
- `GET /api/health` - Health check endpoint
