import React, { useState, useEffect } from "react";
import { useAuth } from "./context/AuthContext";
import LoginForm from "./components/LoginForm";
import Header from "./components/Header";
import Dashboard from "./components/Dashboard";
import UpgradePage from "./components/UpgradePage";
import SettingsPage from "./components/SettingsPage";
import ChangePasswordPage from "./components/ChangePasswordPage";
import UpdateProfilePage from "./components/UpdateProfilePage";

function App() {
  // Auth state
  const {
    user,
    isAuthenticated,
    loading: authLoading,
    usage,
    updateUsage,
    canAnalyze,
  } = useAuth();

  const [isLogin, setIsLogin] = useState(true);
  const [currentPage, setCurrentPage] = useState("dashboard"); // dashboard, upgrade, settings, change-password, update-profile

  // Dark mode state
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem("darkMode");
    return saved ? JSON.parse(saved) : false;
  });

  // Save dark mode preference
  useEffect(() => {
    localStorage.setItem("darkMode", JSON.stringify(darkMode));
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  // State management
  const [resumeFile, setResumeFile] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [streamingText, setStreamingText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [editableResumeText, setEditableResumeText] = useState("");
  const [showProfile, setShowProfile] = useState(false);

  // Update usage info when user changes
  useEffect(() => {
    if (user && isAuthenticated) {
      updateUsage();
    }
  }, [user, isAuthenticated]);

  // File handling
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file && file.type === "application/pdf") {
      setResumeFile(file);
    } else {
      alert("Please upload a PDF file");
    }
  };

  // Convert PDF to text
  const extractTextFromPDF = async (file) => {
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("http://localhost:5000/extract-text", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      return result.text;
    } catch (err) {
      console.error("Error extracting text:", err);
      throw new Error("Failed to extract text from PDF");
    }
  };

  // Analysis function
  const analyzeResume = async () => {
    if (!resumeFile) {
      setError("Please upload a resume file");
      return;
    }

    if (!canAnalyze) {
      setCurrentPage("upgrade");
      return;
    }

    setIsLoading(true);
    setError("");
    setStreamingText("");
    setAnalysisResult(null);

    try {
      const resumeText = await extractTextFromPDF(resumeFile);
      setEditableResumeText(resumeText);

      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:5000/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          resumeText,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || `HTTP error! status: ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullAnalysis = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);
            try {
              const parsed = JSON.parse(data);
              if (parsed.event === "done") {
                setIsLoading(false);
                setAnalysisResult(fullAnalysis);
                updateUsage();
                return;
              }
              if (parsed.error) {
                setError(parsed.error);
                setIsLoading(false);
                return;
              }
              if (typeof parsed.text === "string") {
                fullAnalysis += parsed.text;
                // Remove the streaming text update - just collect the full analysis
              }
            } catch (e) {
              // Ignore keep-alives or non-JSON lines
            }
          }
        }
      }
    } catch (err) {
      console.error("Analysis error:", err);
      setError(err.message || "An error occurred during analysis");
      setIsLoading(false);
    }
  };

  // Navigation functions
  const navigateTo = (page) => {
    setCurrentPage(page);
  };

  // Render different pages
  const renderPage = () => {
    switch (currentPage) {
      case "upgrade":
        return <UpgradePage onBack={() => setCurrentPage("dashboard")} />;
      case "settings":
        return <SettingsPage onBack={() => setCurrentPage("dashboard")} />;
      case "change-password":
        return (
          <ChangePasswordPage onBack={() => setCurrentPage("dashboard")} />
        );
      case "update-profile":
        return <UpdateProfilePage onBack={() => setCurrentPage("dashboard")} />;
      default:
        return (
          <Dashboard
            isAuthenticated={isAuthenticated}
            usage={usage}
            user={user}
            setCurrentPage={setCurrentPage}
            resumeFile={resumeFile}
            handleFileChange={handleFileChange}
            canAnalyze={canAnalyze}
            analyzeResume={analyzeResume}
            isLoading={isLoading}
            error={error}
            streamingText={streamingText}
            analysisResult={analysisResult}
            editableResumeText={editableResumeText}
            setEditableResumeText={setEditableResumeText}
          />
        );
    }
  };

  // Show loading screen during auth check
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-xl text-gray-600 dark:text-gray-300">
            Loading...
          </p>
        </div>
      </div>
    );
  }

  // Show login form if not authenticated
  if (!isAuthenticated) {
    return <LoginForm isLogin={isLogin} setIsLogin={setIsLogin} />;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
      <Header
        user={user}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        showProfile={showProfile}
        setShowProfile={setShowProfile}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        navigateTo={navigateTo}
      />
      <main className="flex-1 bg-gray-50 dark:bg-gray-900">{renderPage()}</main>
    </div>
  );
}

export default App;
