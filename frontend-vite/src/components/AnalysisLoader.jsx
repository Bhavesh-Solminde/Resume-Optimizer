import React, { useState, useEffect } from "react";

const AnalysisLoader = ({ isLoading }) => {
  const [currentStage, setCurrentStage] = useState(0);

  const stages = [
    {
      text: "📄 Extracting resume content...",
      duration: 2000,
    },
    {
      text: "🔍 Analyzing ATS compatibility...",
      duration: 3000,
    },
    {
      text: "🎯 Comparing with job requirements...",
      duration: 2500,
    },
    {
      text: "⚡ Identifying skill gaps...",
      duration: 2000,
    },
    {
      text: "🚀 Optimizing recommendations...",
      duration: 2500,
    },
    {
      text: "✨ Generating final report...",
      duration: 1500,
    },
  ];

  useEffect(() => {
    if (!isLoading) {
      setCurrentStage(0);
      return;
    }

    let stageIndex = 0;
    const interval = setInterval(() => {
      if (stageIndex < stages.length - 1) {
        stageIndex++;
        setCurrentStage(stageIndex);
      }
    }, stages[stageIndex]?.duration || 2000);

    return () => clearInterval(interval);
  }, [isLoading]);

  if (!isLoading) return null;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 mb-6">
      <div className="text-center">
        {/* Main Loader */}
        <div className="mb-6">
          <div className="relative w-20 h-20 mx-auto mb-4">
            {/* Outer spinning circle */}
            <div className="absolute inset-0 border-4 border-blue-200 dark:border-blue-800 rounded-full animate-spin border-t-blue-600 dark:border-t-blue-400"></div>
            {/* Inner pulsing circle */}
            <div className="absolute inset-2 bg-blue-100 dark:bg-blue-900 rounded-full animate-pulse flex items-center justify-center">
              <span className="text-2xl">🤖</span>
            </div>
          </div>

          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            AI Resume Analysis in Progress
          </h2>
          <p className="text-gray-600 dark:text-gray-300 text-sm">
            Please wait while we analyze your resume with advanced AI
          </p>
        </div>

        {/* Progress Steps */}
        <div className="space-y-4">
          {stages.map((stage, index) => (
            <div
              key={index}
              className={`flex items-center justify-center space-x-3 p-3 rounded-lg transition-all duration-500 ${
                index === currentStage
                  ? "bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700"
                  : index < currentStage
                  ? "bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-700"
                  : "bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600"
              }`}
            >
              {/* Status Icon */}
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center ${
                  index === currentStage
                    ? "bg-blue-500 animate-pulse"
                    : index < currentStage
                    ? "bg-green-500"
                    : "bg-gray-300 dark:bg-gray-600"
                }`}
              >
                {index < currentStage ? (
                  <svg
                    className="w-4 h-4 text-white"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                ) : index === currentStage ? (
                  <div className="w-2 h-2 bg-white rounded-full animate-ping"></div>
                ) : (
                  <div className="w-2 h-2 bg-white rounded-full opacity-50"></div>
                )}
              </div>

              {/* Stage Text */}
              <span
                className={`text-sm font-medium ${
                  index === currentStage
                    ? "text-blue-800 dark:text-blue-200"
                    : index < currentStage
                    ? "text-green-800 dark:text-green-200"
                    : "text-gray-500 dark:text-gray-400"
                }`}
              >
                {stage.text}
              </span>

              {/* Loading dots for current stage */}
              {index === currentStage && (
                <div className="flex space-x-1">
                  <div
                    className="w-1 h-1 bg-blue-500 rounded-full animate-bounce"
                    style={{ animationDelay: "0ms" }}
                  ></div>
                  <div
                    className="w-1 h-1 bg-blue-500 rounded-full animate-bounce"
                    style={{ animationDelay: "150ms" }}
                  ></div>
                  <div
                    className="w-1 h-1 bg-blue-500 rounded-full animate-bounce"
                    style={{ animationDelay: "300ms" }}
                  ></div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Progress Bar */}
        <div className="mt-6">
          <div className="bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div
              className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full transition-all duration-1000 ease-out"
              style={{
                width: `${((currentStage + 1) / stages.length) * 100}%`,
              }}
            ></div>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            {Math.round(((currentStage + 1) / stages.length) * 100)}% Complete
          </p>
        </div>

        {/* Estimated Time */}
        <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 rounded-lg">
          <p className="text-amber-800 dark:text-amber-200 text-sm">
            ⏱️ Estimated time:{" "}
            {Math.max(0, (stages.length - currentStage - 1) * 2)} -{" "}
            {Math.max(2, (stages.length - currentStage) * 3)} seconds
          </p>
        </div>
      </div>
    </div>
  );
};

export default AnalysisLoader;
