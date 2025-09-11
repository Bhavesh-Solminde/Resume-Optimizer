import React from "react";

const ResumeUploader = ({ resumeFile, handleFileChange }) => {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
      <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
        📄 Upload Your Resume
      </h2>
      <input
        type="file"
        accept=".pdf"
        onChange={handleFileChange}
        className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      />
      {resumeFile && (
        <p className="mt-2 text-green-600 dark:text-green-400">
          ✓ {resumeFile.name} uploaded
        </p>
      )}
      <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
        💡 Upload your PDF resume for AI-powered analysis and optimization
      </p>
    </div>
  );
};

export default ResumeUploader;
