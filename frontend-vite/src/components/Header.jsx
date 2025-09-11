import React from "react";
import DarkModeToggle from "./DarkModeToggle";
import UserProfile from "./UserProfile";

const Header = ({
  currentPage,
  setCurrentPage,
  showProfile,
  setShowProfile,
  darkMode,
  setDarkMode,
  user,
  navigateTo,
}) => {
  return (
    <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo/Navigation */}
          <div className="flex items-center space-x-8">
            <button
              onClick={() => setCurrentPage("dashboard")}
              className={`text-lg font-semibold ${
                currentPage === "dashboard"
                  ? "text-blue-600 dark:text-blue-400"
                  : "text-gray-900 dark:text-gray-100 hover:text-blue-600 dark:hover:text-blue-400"
              }`}
            >
              🏠 Dashboard
            </button>
            <button
              onClick={() => setCurrentPage("upgrade")}
              className={`text-lg font-semibold ${
                currentPage === "upgrade"
                  ? "text-blue-600 dark:text-blue-400"
                  : "text-gray-900 dark:text-gray-100 hover:text-blue-600 dark:hover:text-blue-400"
              }`}
            >
              ⬆️ Upgrade
            </button>
            <button
              onClick={() => setCurrentPage("settings")}
              className={`text-lg font-semibold ${
                currentPage === "settings"
                  ? "text-blue-600 dark:text-blue-400"
                  : "text-gray-900 dark:text-gray-100 hover:text-blue-600 dark:hover:text-blue-400"
              }`}
            >
              ⚙️ Settings
            </button>
          </div>

          {/* Dark Mode Toggle and User Profile */}
          <div className="flex items-center space-x-4">
            <DarkModeToggle darkMode={darkMode} setDarkMode={setDarkMode} />

            {/* User Profile */}
            <div className="relative">
              <button
                onClick={() => setShowProfile(!showProfile)}
                className="flex items-center space-x-3 bg-gray-100 dark:bg-gray-700 rounded-lg px-4 py-2 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                  <span className="text-sm font-semibold text-white">
                    {user?.name?.charAt(0)?.toUpperCase() || "U"}
                  </span>
                </div>
                <div className="text-left">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {user?.name || "User"}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {user?.isPremium ? "Premium" : "Free Plan"}
                  </p>
                </div>
                <svg
                  className="w-4 h-4 text-gray-400 dark:text-gray-500"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>

              <UserProfile
                isOpen={showProfile}
                onClose={() => setShowProfile(false)}
                onNavigate={navigateTo}
              />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
