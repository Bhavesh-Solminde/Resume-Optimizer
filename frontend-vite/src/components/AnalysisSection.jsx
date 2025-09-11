import React from "react";
import AnalysisResults from "./AnalysisResults";
import AnalysisLoader from "./AnalysisLoader";

const AnalysisSection = ({
  canAnalyze,
  analyzeResume,
  resumeFile,
  isLoading,
  setCurrentPage,
  error,
  streamingText,
  analysisResult,
}) => {
  return (
    <>
      {/* Analysis Button */}
      <div className="text-center mb-8">
        {canAnalyze ? (
          <button
            onClick={analyzeResume}
            disabled={!resumeFile || isLoading}
            className="px-8 py-4 bg-gradient-to-r from-blue-600 to-green-600 text-white font-semibold rounded-lg shadow-lg hover:from-blue-700 hover:to-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all transform hover:scale-105"
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white inline-block mr-2"></div>
                Analyzing Resume...
              </>
            ) : (
              "🎯 Analyze My Resume"
            )}
          </button>
        ) : (
          <button
            onClick={() => setCurrentPage("upgrade")}
            className="px-8 py-4 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-semibold rounded-lg shadow-lg hover:from-purple-700 hover:to-blue-700 transition-all transform hover:scale-105"
          >
            ⬆️ Upgrade to Continue Analyzing
          </button>
        )}
      </div>

      {/* Error Display */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 rounded-lg">
          <p className="text-red-800 dark:text-red-200">❌ {error}</p>
        </div>
      )}

      {/* Analysis Loader */}
      <AnalysisLoader isLoading={isLoading} />

      {/* Analysis Results */}
      {analysisResult && !isLoading && (
        <AnalysisResults analysisResult={analysisResult} streamingText={null} />
      )}
    </>
  );
};

export default AnalysisSection;
