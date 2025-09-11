import React from "react";

const ResumeEditor = ({ editableResumeText, setEditableResumeText }) => {
  if (!editableResumeText) return null;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
      <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
        📝 Your Resume Content
      </h2>
      <textarea
        value={editableResumeText}
        onChange={(e) => setEditableResumeText(e.target.value)}
        className="w-full h-64 p-4 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
        placeholder="Your resume content will appear here after upload..."
      />
      <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
        💡 You can edit your resume content here and see real-time improvements
      </p>
    </div>
  );
};

export default ResumeEditor;
