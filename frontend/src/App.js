import React, { useState, useCallback, useEffect } from "react";
// import ReactDiffViewer from 'react-diff-viewer-continued';
import pdf from "pdf-parse/lib/pdf-parse";

function App() {
  // State management
  const [resumeFile, setResumeFile] = useState(null);
  const [jobDescription, setJobDescription] = useState("");
  const [analysisResult, setAnalysisResult] = useState(null);
  const [streamingText, setStreamingText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [editableResumeText, setEditableResumeText] = useState("");
  const [liveScore, setLiveScore] = useState(0);

  // Debounced score update
  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      if (editableResumeText && jobDescription && analysisResult) {
        handleScoreUpdate();
      }
    }, 1000);

    return () => clearTimeout(debounceTimer);
  }, [editableResumeText, jobDescription]);

  // Handle file upload and PDF parsing
  const handleFileChange = useCallback(async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      setError("Please upload a PDF file");
      return;
    }

    setResumeFile(file);
    setError("");

    try {
      const arrayBuffer = await file.arrayBuffer();
      const data = await pdf(arrayBuffer);
      setEditableResumeText(data.text);
    } catch (err) {
      setError("Failed to parse PDF. Please try another file.");
      console.error("PDF parsing error:", err);
    }
  }, []);

  // Handle live score updates
  const handleScoreUpdate = useCallback(async () => {
    try {
      const response = await fetch("http://localhost:8080/api/score", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          resumeText: editableResumeText,
          jobDescriptionText: jobDescription,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setLiveScore(data.score);
      }
    } catch (err) {
      console.error("Score update failed:", err);
    }
  }, [editableResumeText, jobDescription]);

  // Main analysis function
  const handleAnalyzeClick = useCallback(async () => {
    if (!editableResumeText || !jobDescription) {
      setError("Please upload a resume and enter a job description");
      return;
    }

    setIsLoading(true);
    setStreamingText("");
    setAnalysisResult(null);
    setError("");

    try {
      // First, make a POST request to initiate the analysis
      const response = await fetch("http://localhost:8080/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          resumeText: editableResumeText,
          jobDescriptionText: jobDescription,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to start analysis");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulatedText = "";

      // Read the stream
      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);

            if (data.trim() === "") continue;

            try {
              const parsed = JSON.parse(data);

              if (parsed.event === "done") {
                // Analysis complete - extract JSON from accumulated text
                setIsLoading(false);
                extractJsonFromText(accumulatedText);
                return;
              }

              if (parsed.error) {
                setError(parsed.error);
                setIsLoading(false);
                return;
              }

              if (parsed.text) {
                accumulatedText += parsed.text;
                setStreamingText((prev) => prev + parsed.text);
              }
            } catch (parseError) {
              console.error("Error parsing SSE data:", parseError);
            }
          }
        }
      }
    } catch (err) {
      setError("Analysis failed. Please try again.");
      setIsLoading(false);
      console.error("Analysis error:", err);
    }
  }, [editableResumeText, jobDescription]);

  // Extract JSON from streamed text
  const extractJsonFromText = (text) => {
    try {
      // Look for JSON object in the text
      const jsonStart = text.lastIndexOf("{");
      const jsonEnd = text.lastIndexOf("}") + 1;

      if (jsonStart !== -1 && jsonEnd > jsonStart) {
        const jsonStr = text.substring(jsonStart, jsonEnd);
        const parsed = JSON.parse(jsonStr);
        setAnalysisResult(parsed);
        setLiveScore(parsed.review?.score || 0);
      }
    } catch (err) {
      console.error("Failed to extract JSON from response:", err);
      setError("Analysis completed but failed to parse results");
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <div className="gradient-bg py-6">
        <div className="max-w-7xl mx-auto px-4">
          <h1 className="text-4xl font-bold text-center text-white mb-2">
            🚀 AI Resume Co-Pilot
          </h1>
          <p className="text-center text-gray-300">
            Get instant, AI-powered feedback on your resume with actionable
            improvements
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Main Grid Layout */}
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left Column - Inputs */}
          <div className="space-y-6">
            <div className="bg-gray-800 rounded-lg p-6">
              <h2 className="text-xl font-semibold mb-4">📄 Upload Resume</h2>
              <div className="space-y-4">
                <input
                  type="file"
                  accept=".pdf"
                  onChange={handleFileChange}
                  className="block w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-green-600 file:text-white hover:file:bg-green-700"
                />
                {resumeFile && (
                  <p className="text-sm text-green-400">
                    ✅ {resumeFile.name} uploaded successfully
                  </p>
                )}
              </div>
            </div>

            <div className="bg-gray-800 rounded-lg p-6">
              <h2 className="text-xl font-semibold mb-4">💼 Job Description</h2>
              <textarea
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the job description here..."
                rows="12"
                className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-green-500 focus:outline-none resize-none"
              />
            </div>

            <button
              onClick={handleAnalyzeClick}
              disabled={isLoading || !editableResumeText || !jobDescription}
              className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-lg transition duration-200 flex items-center justify-center"
            >
              {isLoading ? (
                <>
                  <div className="spinner mr-2"></div>
                  Analyzing...
                </>
              ) : (
                "🎯 Analyze Resume"
              )}
            </button>

            {error && (
              <div className="bg-red-900 border border-red-600 text-red-300 px-4 py-3 rounded-lg">
                {error}
              </div>
            )}
          </div>

          {/* Right Column - Outputs */}
          <div className="space-y-6">
            {isLoading && (
              <div className="bg-gray-800 rounded-lg p-6 text-center">
                <div className="animate-pulse">
                  <div className="text-xl font-semibold mb-2">
                    🤖 Analyzing your resume...
                  </div>
                  <div className="text-gray-400">
                    Please wait while our AI provides detailed feedback
                  </div>
                </div>
              </div>
            )}

            {streamingText && (
              <div className="bg-gray-800 rounded-lg p-6">
                <h2 className="text-xl font-semibold mb-4">💭 AI Analysis</h2>
                <div className="bg-gray-900 p-4 rounded-lg max-h-96 overflow-y-auto">
                  <pre className="text-sm text-gray-300 whitespace-pre-wrap streaming-text">
                    {streamingText}
                  </pre>
                </div>
              </div>
            )}

            {analysisResult && (
              <div className="space-y-6">
                {/* Live Score Section */}
                <div className="bg-gray-800 rounded-lg p-6">
                  <h2 className="text-xl font-semibold mb-4">
                    📊 Live Resume Score
                  </h2>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">
                        Edit your resume:
                      </label>
                      <textarea
                        value={editableResumeText}
                        onChange={(e) => setEditableResumeText(e.target.value)}
                        rows="8"
                        className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:border-green-500 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col items-center justify-center">
                      <div className="relative w-32 h-32 mb-4">
                        <div
                          className="score-circle w-full h-full rounded-full flex items-center justify-center"
                          style={{ "--score-percent": `${liveScore * 3.6}deg` }}
                        >
                          <div className="bg-gray-800 w-24 h-24 rounded-full flex items-center justify-center">
                            <span className="text-3xl font-bold text-green-400">
                              {liveScore}
                            </span>
                          </div>
                        </div>
                      </div>
                      <p className="text-center text-gray-400">
                        {analysisResult.review?.atsFriendly
                          ? "✅ ATS-Friendly"
                          : "❌ ATS Issues"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Visual Diff View */}
                {analysisResult.diffView && (
                  <div className="bg-gray-800 rounded-lg p-6">
                    <h2 className="text-xl font-semibold mb-4">
                      🔄 Suggested Improvements
                    </h2>
                    <div className="bg-white rounded-lg overflow-hidden">
                      <ReactDiffViewer
                        oldValue={analysisResult.diffView.originalText}
                        newValue={analysisResult.diffView.suggestedText}
                        splitView={true}
                        leftTitle="Original"
                        rightTitle="Improved"
                        styles={{
                          variables: {
                            dark: {
                              diffViewerBackground: "#1f2937",
                              diffViewerColor: "#f9fafb",
                              addedBackground: "#10b981",
                              removedBackground: "#ef4444",
                            },
                          },
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* Skill Analysis */}
                {analysisResult.skillAnalysis && (
                  <div className="bg-gray-800 rounded-lg p-6">
                    <h2 className="text-xl font-semibold mb-4">
                      🎯 Skill Gap Analysis
                    </h2>
                    <div className="grid md:grid-cols-2 gap-6">
                      <div>
                        <h3 className="text-lg font-medium mb-3 text-green-400">
                          ✅ Matched Skills
                        </h3>
                        <div className="space-y-2">
                          {analysisResult.skillAnalysis.matchedSkills?.map(
                            (skill, index) => (
                              <div
                                key={index}
                                className="bg-green-900 bg-opacity-30 text-green-300 px-3 py-1 rounded-full text-sm"
                              >
                                {skill}
                              </div>
                            )
                          )}
                        </div>
                      </div>
                      <div>
                        <h3 className="text-lg font-medium mb-3 text-red-400">
                          ❌ Missing Skills
                        </h3>
                        <div className="space-y-3">
                          {analysisResult.skillAnalysis.missingSkills?.map(
                            (item, index) => (
                              <div
                                key={index}
                                className="bg-red-900 bg-opacity-30 p-3 rounded-lg"
                              >
                                <div className="font-medium text-red-300 mb-1">
                                  {item.skill}
                                </div>
                                <a
                                  href={item.recommendation.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-400 hover:text-blue-300 text-sm underline"
                                >
                                  📚 {item.recommendation.name}
                                </a>
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Actionable Feedback */}
                {analysisResult.actionableFeedback && (
                  <div className="bg-gray-800 rounded-lg p-6">
                    <h2 className="text-xl font-semibold mb-4">
                      💡 Actionable Feedback
                    </h2>
                    <div className="space-y-4">
                      {analysisResult.actionableFeedback.map(
                        (feedback, index) => (
                          <div
                            key={index}
                            className="bg-gray-700 p-4 rounded-lg"
                          >
                            <div className="font-semibold text-blue-400 mb-2">
                              {feedback.area}
                            </div>
                            <div className="text-gray-300">
                              {feedback.suggestion}
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
