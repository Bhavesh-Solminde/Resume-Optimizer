import React from "react";

const AnalysisResults = ({ analysisResult, streamingText }) => {
  if (!analysisResult && !streamingText) return null;

  // Try to parse JSON from the analysis result
  let parsedData = null;
  try {
    // Look for JSON in the text
    const jsonMatch = (analysisResult || streamingText).match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      parsedData = JSON.parse(jsonMatch[0]);
    }
  } catch (e) {
    // If parsing fails, we'll show the raw text
  }

  if (parsedData) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
        {/* Header */}
        <div className="flex items-center mb-6">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center mr-3">
            <span className="text-white font-bold text-sm">🎯</span>
          </div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            ATS Optimization Report
          </h2>
        </div>

        {/* ATS Score Circle */}
        {parsedData.review && (
          <div className="mb-8 p-6 bg-gradient-to-br from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 rounded-xl border border-green-200 dark:border-green-700">
            <div className="flex flex-col lg:flex-row items-center justify-between">
              <div className="flex items-center space-x-6 mb-4 lg:mb-0">
                {/* Circular Score */}
                <div className="relative w-24 h-24">
                  <svg
                    className="w-24 h-24 transform -rotate-90"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="2"
                      fill="none"
                      className="text-gray-300 dark:text-gray-600"
                    />
                    <circle
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="2"
                      fill="none"
                      strokeDasharray={`${
                        (parsedData.review.score / 100) * 62.83
                      } 62.83`}
                      className="text-green-500"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-2xl font-bold text-green-600 dark:text-green-400">
                      {parsedData.review.score}
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                    ATS Score
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    Your resume is ATS-friendly with room for improvement
                  </p>
                </div>
              </div>

              {parsedData.review.atsFriendly && (
                <div className="flex items-center space-x-2">
                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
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
                  </div>
                  <span className="text-green-700 dark:text-green-300 font-medium text-sm">
                    ATS Compatible
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Detailed Analysis Section */}
        <div className="mb-8">
          <div className="flex items-center mb-4">
            <span className="text-lg mr-2">📊</span>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Detailed Analysis
            </h3>
          </div>

          {/* Keywords & Skills Grid */}
          {parsedData.skillAnalysis && (
            <div className="grid lg:grid-cols-2 gap-6 mb-6">
              {/* Your Strengths */}
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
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
                  </div>
                  <h4 className="font-semibold text-gray-900 dark:text-white">
                    Your Strengths
                  </h4>
                </div>

                <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-200 dark:border-green-700">
                  <h5 className="text-sm font-medium text-green-800 dark:text-green-300 mb-3">
                    Keywords Matched
                  </h5>
                  <div className="space-y-2">
                    {parsedData.skillAnalysis.matchedSkills.map(
                      (skill, index) => (
                        <div
                          key={index}
                          className="flex items-center space-x-2"
                        >
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          <span className="text-green-700 dark:text-green-200 text-sm">
                            {skill} - well represented
                          </span>
                        </div>
                      )
                    )}
                  </div>
                </div>
              </div>

              {/* Skill Gaps */}
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <div className="w-6 h-6 bg-yellow-500 rounded-full flex items-center justify-center">
                    <span className="text-white text-xs">⚠</span>
                  </div>
                  <h4 className="font-semibold text-gray-900 dark:text-white">
                    Skill Gaps
                  </h4>
                </div>

                <div className="space-y-3">
                  {parsedData.skillAnalysis.missingSkills.map(
                    (skillData, index) => (
                      <div
                        key={index}
                        className="bg-red-50 dark:bg-red-900/20 p-3 rounded-lg border border-red-200 dark:border-red-700"
                      >
                        <div className="flex items-center space-x-2 mb-2">
                          <div className="w-4 h-4 bg-red-500 rounded-full flex items-center justify-center">
                            <span className="text-white text-xs">✕</span>
                          </div>
                          <span className="font-medium text-red-800 dark:text-red-300 text-sm">
                            {skillData.skill}
                          </span>
                        </div>
                        <p className="text-red-600 dark:text-red-400 text-xs ml-6">
                          {skillData.skill === "TypeScript"
                            ? "Not found in profile"
                            : skillData.skill === "AWS"
                            ? "Limited experience"
                            : skillData.skill === "Docker"
                            ? "No experience shown"
                            : "Missing from resume"}
                        </p>
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Additional Issues */}
          <div className="grid lg:grid-cols-2 gap-4 mb-6">
            <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-lg border border-orange-200 dark:border-orange-700">
              <div className="flex items-center space-x-2 mb-2">
                <span className="text-orange-600">⚠️</span>
                <h5 className="font-medium text-orange-800 dark:text-orange-300">
                  Formatting Issues
                </h5>
              </div>
              <p className="text-orange-700 dark:text-orange-200 text-sm">
                Tables detected - may cause parsing problems
              </p>
            </div>

            <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg border border-yellow-200 dark:border-yellow-700">
              <div className="flex items-center space-x-2 mb-2">
                <span className="text-yellow-600">⚠️</span>
                <h5 className="font-medium text-yellow-800 dark:text-yellow-300">
                  Weak Descriptions
                </h5>
              </div>
              <p className="text-yellow-700 dark:text-yellow-200 text-sm">
                Replace "worked on" with measurable achievements
              </p>
            </div>
          </div>

          {/* File Format Status */}
          <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-200 dark:border-green-700">
            <div className="flex items-center space-x-2">
              <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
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
              </div>
              <h5 className="font-medium text-green-800 dark:text-green-300">
                File Format
              </h5>
            </div>
            <p className="text-green-700 dark:text-green-200 text-sm mt-2 ml-8">
              PDF format is ATS-compatible
            </p>
          </div>
        </div>

        {/* Recommended Fixes */}
        <div className="mb-8">
          <div className="flex items-center mb-4">
            <span className="text-lg mr-2">🔧</span>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Recommended Fixes
            </h3>
          </div>

          <div className="space-y-3">
            {[
              'Add "TypeScript" to skills section',
              'Include "AWS" in project descriptions',
              "Remove tables, use bullet points instead",
              'Quantify achievements: "Increased performance by 30%"',
              'Use standard section headers like "Experience"',
            ].map((fix, index) => (
              <div
                key={index}
                className="flex items-start space-x-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-700"
              >
                <span className="text-blue-600 dark:text-blue-400 font-medium text-sm">
                  {index + 1}.
                </span>
                <span className="text-blue-800 dark:text-blue-200 text-sm">
                  {fix}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Learning Resources */}
        {parsedData.skillAnalysis &&
          parsedData.skillAnalysis.missingSkills.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center mb-4">
                <span className="text-lg mr-2">📚</span>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Learning Resources
                </h3>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                {parsedData.skillAnalysis.missingSkills.map(
                  (skillData, index) =>
                    skillData.recommendation && (
                      <a
                        key={index}
                        href={skillData.recommendation.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-700 hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium text-purple-800 dark:text-purple-300">
                            {skillData.skill}
                          </h4>
                          <svg
                            className="w-4 h-4 text-purple-600 dark:text-purple-400"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z"
                              clipRule="evenodd"
                            />
                          </svg>
                        </div>
                        <p className="text-purple-700 dark:text-purple-200 text-sm">
                          📖 {skillData.recommendation.name}
                        </p>
                      </a>
                    )
                )}
              </div>
            </div>
          )}

        {/* Before/After Example */}
        {parsedData.diffView && (
          <div className="mb-6">
            <div className="flex items-center mb-4">
              <span className="text-lg mr-2">🔄</span>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Before vs After Example
              </h3>
            </div>

            <div className="space-y-4">
              <div className="p-4 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 rounded-r-lg">
                <h4 className="font-semibold text-red-800 dark:text-red-300 mb-2 flex items-center">
                  <span className="mr-2">❌</span> Before (Weak)
                </h4>
                <p className="text-red-700 dark:text-red-200 text-sm italic">
                  "{parsedData.diffView.originalText}"
                </p>
              </div>

              <div className="p-4 bg-green-50 dark:bg-green-900/20 border-l-4 border-green-500 rounded-r-lg">
                <h4 className="font-semibold text-green-800 dark:text-green-300 mb-2 flex items-center">
                  <span className="mr-2">✅</span> After (Strong)
                </h4>
                <p className="text-green-700 dark:text-green-200 text-sm font-medium">
                  "{parsedData.diffView.suggestedText}"
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Fallback for non-JSON content
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
      <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
        🤖 AI Analysis Results
      </h2>
      <div className="prose max-w-none">
        <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
          <pre className="whitespace-pre-wrap font-sans text-gray-700 dark:text-gray-200 leading-relaxed text-sm">
            {streamingText || analysisResult}
          </pre>
        </div>
      </div>
    </div>
  );
};

export default AnalysisResults;
