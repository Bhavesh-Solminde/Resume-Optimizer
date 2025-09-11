const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const mongoose = require("mongoose");
const passport = require("passport");
const cookieParser = require("cookie-parser");
const dotenv = require("dotenv");
const OpenAI = require("openai");
const multer = require("multer");
const pdf = require("pdf-parse");

// Load environment variables
dotenv.config();

// Import passport configuration
require("./config/passport");

// Import middleware
const { apiLimiter, analysisLimiter } = require("./middleware/auth");

// Initialize Express app
const app = express();
const port = 5000;

// Connect to MongoDB
mongoose
  .connect(
    process.env.MONGODB_URI || "mongodb://localhost:27017/resume-optimizer"
  )
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) => console.error("MongoDB connection error:", err));

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Security middleware
app.use(helmet());
app.use(apiLimiter);

// Session configuration
app.use(
  session({
    secret: process.env.SESSION_SECRET || "fallback-secret-key",
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl:
        process.env.MONGODB_URI || "mongodb://localhost:27017/resume-optimizer",
      touchAfter: 24 * 3600, // lazy session update
    }),
    cookie: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    },
  })
);

// Passport middleware
app.use(passport.initialize());
app.use(passport.session());

// Basic middleware
app.use(cookieParser());
app.use(
  cors({
    origin: [
      process.env.CLIENT_URL || "http://localhost:5173",
      "http://localhost:5174",
      "http://localhost:5175",
      "http://localhost:5176",
      "http://localhost:3000",
    ],
    credentials: true,
  })
);
app.use(express.json({ limit: "10mb" }));

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are allowed"), false);
    }
  },
});

// PDF text extraction endpoint
app.post("/extract-text", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const data = await pdf(req.file.buffer);
    res.json({ text: data.text });
  } catch (error) {
    console.error("PDF extraction error:", error);
    res.status(500).json({ error: "Failed to extract text from PDF" });
  }
});

// Routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/resumes", require("./routes/resumes"));

// Streaming Analysis Endpoint with authentication and rate limiting
app.post("/api/analyze", analysisLimiter, async (req, res) => {
  try {
    // Check for JWT token
    const token = req.headers.authorization?.startsWith("Bearer")
      ? req.headers.authorization.split(" ")[1]
      : req.cookies?.jwt;

    if (!token) {
      res.write(
        `data: ${JSON.stringify({
          error: "You must be logged in to analyze resumes",
        })}\n\n`
      );
      res.end();
      return;
    }

    // Verify token and get user
    let user;
    try {
      const jwt = require("jsonwebtoken");
      const User = require("./models/User");
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || "fallback-secret"
      );
      user = await User.findById(decoded.id);

      if (!user) {
        res.write(
          `data: ${JSON.stringify({
            error: "Invalid user token",
          })}\n\n`
        );
        res.end();
        return;
      }
    } catch (error) {
      res.write(
        `data: ${JSON.stringify({
          error: "Invalid authentication token",
        })}\n\n`
      );
      res.end();
      return;
    }

    // Check usage limits
    if (!user.canAnalyze()) {
      const usage = user.getRemainingAnalyses();
      res.write(
        `data: ${JSON.stringify({
          error: "Analysis limit reached",
          usageLimit: true,
          usage: usage,
        })}\n\n`
      );
      res.end();
      return;
    }

    // Set SSE headers
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Cache-Control",
    });

    const { resumeText } = req.body;

    if (!resumeText) {
      res.write(
        `data: ${JSON.stringify({
          error: "Resume text is required",
        })}\n\n`
      );
      res.end();
      return;
    }

    try {
      // Updated prompt for resume-only analysis
      const prompt = `You are an expert AI career coach and resume analyst. Analyze the following resume and provide comprehensive feedback to improve it.

Analyze this resume and provide detailed insights, recommendations, and suggestions for improvement.

Resume:
${resumeText}

Please provide your analysis and then end with a JSON object in this EXACT format:
{
  "review": {
    "score": [number 0-100],
    "atsFriendly": [boolean],
    "summary": "[brief one-sentence summary]"
  },
  "actionableFeedback": [
    { "area": "[area name]", "suggestion": "[specific suggestion]" }
  ],
  "skillAnalysis": {
    "matchedSkills": ["[skill1]", "[skill2]"],
    "missingSkills": [
      { "skill": "[skill name]", "recommendation": { "name": "[resource name]", "url": "[resource url]" } }
    ]
  },
  "diffView": {
    "originalText": "[original resume section]",
    "suggestedText": "[improved version of the same section]"
  }
}`;

      // OpenAI API call with streaming
      const stream = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content:
              "You are an expert career coach and resume analyst. Provide detailed feedback followed by a JSON object.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        stream: true,
        temperature: 0.7,
      });

      // Stream the response
      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content;
        if (content) {
          res.write(`data: ${JSON.stringify({ text: content })}\n\n`);
        }
      }

      // Increment user's analysis count on successful completion
      await user.incrementAnalysisCount();

      // Signal completion
      res.write('data: {"event": "done"}\n\n');
      res.end();
    } catch (openaiError) {
      console.log("OpenAI API Error:", openaiError.message);

      // Fallback to demo mode if OpenAI fails
      const demoAnalysis = `🎯 **AI Resume Analysis - Demo Mode**

Thank you for testing our AI Resume Co-Pilot! Due to API limitations, we're showing you a demo analysis.

## 📊 Resume Overview
Your resume shows strong technical foundations, but there are several areas where we can enhance your presentation to better match the job requirements.

## 🔍 Key Findings:
• **Strong Points**: Good technical background and relevant experience
• **Areas for Improvement**: Need to quantify achievements and add missing skills
• **ATS Compatibility**: Some formatting improvements needed

## 💡 Specific Recommendations:
1. **Add Metrics**: Include numbers to quantify your impact (e.g., "Improved performance by 40%")
2. **Keywords**: Add more relevant technical keywords from the job description
3. **Action Verbs**: Replace passive language with strong action verbs

## 🎯 Skill Gap Analysis:
Based on the job description, you're missing some key skills that should be highlighted or learned.

{
  "review": {
    "score": 72,
    "atsFriendly": true,
    "summary": "Good foundation with room for improvement in quantification and keyword optimization."
  },
  "actionableFeedback": [
    { "area": "Impact Quantification", "suggestion": "Add specific metrics and numbers to demonstrate the impact of your work. For example, 'Led a team of 5 developers' instead of 'Led a development team'." },
    { "area": "Technical Keywords", "suggestion": "Incorporate more relevant technical keywords from the job description, such as 'React', 'Node.js', 'API development', and 'responsive design'." },
    { "area": "Action Verbs", "suggestion": "Replace weak verbs like 'responsible for' and 'helped with' with strong action verbs like 'developed', 'implemented', 'optimized', and 'delivered'." },
    { "area": "Project Descriptions", "suggestion": "Expand on your project descriptions to include technologies used, challenges overcome, and results achieved." }
  ],
  "skillAnalysis": {
    "matchedSkills": ["JavaScript", "HTML", "CSS", "Frontend Development"],
    "missingSkills": [
      { "skill": "React.js", "recommendation": { "name": "React Official Tutorial", "url": "https://react.dev/learn" } },
      { "skill": "Node.js", "recommendation": { "name": "Node.js Documentation", "url": "https://nodejs.org/en/docs/" } },
      { "skill": "API Development", "recommendation": { "name": "RESTful API Tutorial", "url": "https://restfulapi.net/" } },
      { "skill": "Version Control (Git)", "recommendation": { "name": "Git Handbook", "url": "https://guides.github.com/introduction/git-handbook/" } }
    ]
  },
  "diffView": {
    "originalText": "Worked on web development projects using JavaScript and helped team with various tasks.",
    "suggestedText": "Developed 5+ responsive web applications using JavaScript, React, and modern CSS frameworks, collaborating with a cross-functional team of 8 members to deliver projects 15% ahead of schedule."
  }
}`;

      // Stream the demo analysis
      for (let i = 0; i < demoAnalysis.length; i += 10) {
        const chunk = demoAnalysis.slice(i, i + 10);
        res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
        // Add small delay to simulate streaming
        await new Promise((resolve) => setTimeout(resolve, 50));
      }

      // Increment user's analysis count on successful completion
      await user.incrementAnalysisCount();

      // Signal completion
      res.write('data: {"event": "done"}\n\n');
      res.end();
    }
  } catch (error) {
    console.error("Error in /api/analyze:", error);
    res.write(
      `data: ${JSON.stringify({
        error: "Analysis failed. Please try again.",
      })}\n\n`
    );
    res.end();
  }
});

// Quick Score Update Endpoint (for live score updates)
app.post("/api/score", async (req, res) => {
  try {
    const { resumeText, jobDescriptionText } = req.body;

    if (!resumeText || !jobDescriptionText) {
      return res
        .status(400)
        .json({ error: "Resume text and job description are required" });
    }

    try {
      const prompt = `Rate this resume against the job description on a scale of 0-100. Consider ATS compatibility, keyword matching, relevant experience, and overall quality. Respond with just a number.

Resume: ${resumeText.substring(0, 2000)}
Job Description: ${jobDescriptionText.substring(0, 1000)}`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content:
              "You are a resume scoring AI. Respond with only a number between 0-100.",
          },
          { role: "user", content: prompt },
        ],
        temperature: 0.3,
        max_tokens: 10,
      });

      const score =
        parseInt(response.choices[0]?.message?.content?.trim()) || 0;
      res.json({ score: Math.min(Math.max(score, 0), 100) });
    } catch (openaiError) {
      console.log(
        "OpenAI API Error for scoring, using fallback:",
        openaiError.message
      );

      // Simple fallback scoring based on text length and keyword matching
      const resumeWords = resumeText.toLowerCase().split(/\s+/);
      const jobWords = jobDescriptionText.toLowerCase().split(/\s+/);

      // Basic keyword matching score
      const commonWords = resumeWords.filter(
        (word) => jobWords.includes(word) && word.length > 3
      );
      const keywordScore = Math.min(
        (commonWords.length /
          Math.max(jobWords.filter((w) => w.length > 3).length, 1)) *
          100,
        80
      );

      // Length-based score (reasonable resume length)
      const lengthScore =
        resumeWords.length > 100 && resumeWords.length < 800 ? 20 : 10;

      const fallbackScore = Math.round(
        Math.min(keywordScore + lengthScore, 100)
      );

      res.json({ score: fallbackScore });
    }
  } catch (error) {
    console.error("Error in /api/score:", error);
    res.status(500).json({ error: "Score calculation failed", score: 65 });
  }
});

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "OK", message: "AI Resume Co-Pilot API is running!" });
});

// Start server
app.listen(port, () => {
  console.log(
    `🚀 AI Resume Co-Pilot Backend running on http://localhost:${port}`
  );
  console.log(`📊 Health check: http://localhost:${port}/api/health`);
});
