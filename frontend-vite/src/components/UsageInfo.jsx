import React from "react";

const UsageInfo = ({ isAuthenticated, usage, user, setCurrentPage }) => {
  if (!isAuthenticated || !usage) return null;

  return (
    <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700 rounded-lg">
      <div className="flex justify-between items-center">
        <div>
          <span className="text-blue-800 dark:text-blue-200 font-medium">
            {user.isPremium
              ? "Premium User - Unlimited analyses"
              : `Analyses remaining today: ${usage.remainingAnalyses}`}
          </span>
          <p className="text-sm text-blue-600 dark:text-blue-300 mt-1">
            Total used: {usage.totalUsed} | Premium:{" "}
            {user.isPremium ? "Yes" : "No"}
          </p>
        </div>
        {!user.isPremium && (
          <button
            onClick={() => setCurrentPage("upgrade")}
            className="px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white text-sm rounded-lg hover:from-purple-700 hover:to-blue-700"
          >
            Upgrade Now
          </button>
        )}
      </div>
    </div>
  );
};

export default UsageInfo;
