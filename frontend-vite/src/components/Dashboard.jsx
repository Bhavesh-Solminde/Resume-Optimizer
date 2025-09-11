import React from "react";
import UsageInfo from "./UsageInfo";
import ResumeUploader from "./ResumeUploader";
import AnalysisSection from "./AnalysisSection";
import ResumeEditor from "./ResumeEditor";

const Dashboard = ({
  isAuthenticated,
  usage,
  user,
  setCurrentPage,
  resumeFile,
  handleFileChange,
  canAnalyze,
  analyzeResume,
  isLoading,
  error,
  streamingText,
  analysisResult,
  editableResumeText,
  setEditableResumeText,
}) => {
  return (
    <div className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8 text-center">
        🚀 AI Resume Optimizer
      </h1>

      <UsageInfo
        isAuthenticated={isAuthenticated}
        usage={usage}
        user={user}
        setCurrentPage={setCurrentPage}
      />

      <ResumeUploader
        resumeFile={resumeFile}
        handleFileChange={handleFileChange}
      />

      <AnalysisSection
        canAnalyze={canAnalyze}
        analyzeResume={analyzeResume}
        resumeFile={resumeFile}
        isLoading={isLoading}
        setCurrentPage={setCurrentPage}
        error={error}
        streamingText={streamingText}
        analysisResult={analysisResult}
      />

      <ResumeEditor
        editableResumeText={editableResumeText}
        setEditableResumeText={setEditableResumeText}
      />
    </div>
  );
};

export default Dashboard;
