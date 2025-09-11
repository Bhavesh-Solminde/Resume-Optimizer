import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";

const SettingsPage = ({ onBack, onNavigate }) => {
  const { user, usage, logout } = useAuth();
  const [activeTab, setActiveTab] = useState("account");

  const handleLogout = async () => {
    await logout();
    onBack();
  };

  const tabs = [
    { id: "account", label: "Account", icon: "👤" },
    { id: "usage", label: "Usage", icon: "📊" },
    { id: "privacy", label: "Privacy", icon: "🔒" },
    { id: "about", label: "About", icon: "ℹ️" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={onBack}
            className="flex items-center text-white hover:text-purple-400 transition-colors"
          >
            <svg
              className="w-5 h-5 mr-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
            Back to Dashboard
          </button>
          <h1 className="text-3xl font-bold text-white">Settings</h1>
        </div>

        <div className="max-w-4xl mx-auto">
          {/* Tab Navigation */}
          <div className="flex space-x-1 bg-slate-800 p-1 rounded-lg mb-8">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center py-3 px-4 rounded-md text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? "bg-purple-600 text-white"
                    : "text-slate-300 hover:text-white hover:bg-slate-700"
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="bg-slate-800 rounded-lg p-8 border border-slate-700">
            {activeTab === "account" && (
              <div>
                <h2 className="text-2xl font-bold text-white mb-6">
                  Account Information
                </h2>
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Full Name
                      </label>
                      <div className="bg-slate-700 rounded-lg p-3 text-white">
                        {user?.name || "Not set"}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Email Address
                      </label>
                      <div className="bg-slate-700 rounded-lg p-3 text-white">
                        {user?.email || "Not set"}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Account Type
                      </label>
                      <div className="bg-slate-700 rounded-lg p-3">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                            user?.isPremium
                              ? "bg-purple-100 text-purple-800"
                              : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {user?.isPremium ? "👑 Premium" : "🆓 Free"}
                        </span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Member Since
                      </label>
                      <div className="bg-slate-700 rounded-lg p-3 text-white">
                        {user?.createdAt
                          ? new Date(user.createdAt).toLocaleDateString()
                          : "Unknown"}
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-slate-700 pt-6">
                    <h3 className="text-lg font-semibold text-white mb-4">
                      Account Actions
                    </h3>
                    <div className="space-y-3">
                      <button
                        onClick={() => onNavigate("change-password")}
                        className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition-colors"
                      >
                        Change Password
                      </button>
                      <button
                        onClick={() => onNavigate("update-profile")}
                        className="w-full md:w-auto bg-slate-600 hover:bg-slate-700 text-white px-6 py-2 rounded-lg transition-colors ml-0 md:ml-3"
                      >
                        Update Profile
                      </button>
                      <button
                        onClick={handleLogout}
                        className="w-full md:w-auto bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg transition-colors ml-0 md:ml-3"
                      >
                        Sign Out
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "usage" && (
              <div>
                <h2 className="text-2xl font-bold text-white mb-6">
                  Usage Statistics
                </h2>
                <div className="space-y-6">
                  {/* Current Usage */}
                  <div className="bg-slate-700 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-white mb-4">
                      Current Usage
                    </h3>
                    {user?.isPremium ? (
                      <div className="text-center py-8">
                        <div className="text-4xl mb-4">♾️</div>
                        <h4 className="text-xl font-bold text-white mb-2">
                          Unlimited Analyses
                        </h4>
                        <p className="text-slate-300">
                          You have unlimited resume analyses with your Premium
                          account.
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-slate-600 rounded-lg p-4">
                          <h4 className="text-sm font-medium text-slate-300 mb-2">
                            {usage?.type === "initial"
                              ? "Initial Analyses"
                              : "Daily Analyses"}
                          </h4>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-2xl font-bold text-white">
                              {usage?.remaining || 0}
                            </span>
                            <span className="text-sm text-slate-400">
                              remaining
                            </span>
                          </div>
                          <div className="w-full bg-slate-500 rounded-full h-2">
                            <div
                              className="bg-purple-500 h-2 rounded-full transition-all duration-300"
                              style={{
                                width: `${
                                  usage
                                    ? (usage.remaining / usage.total) * 100
                                    : 0
                                }%`,
                              }}
                            ></div>
                          </div>
                          <p className="text-xs text-slate-400 mt-2">
                            {usage?.total || 0} total per{" "}
                            {usage?.type === "initial" ? "account" : "day"}
                          </p>
                        </div>
                        <div className="bg-slate-600 rounded-lg p-4">
                          <h4 className="text-sm font-medium text-slate-300 mb-2">
                            Total Analyses Used
                          </h4>
                          <div className="text-2xl font-bold text-white">
                            {user?.analysisCount || 0}
                          </div>
                          <p className="text-xs text-slate-400 mt-2">
                            Since account creation
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Usage Tips */}
                  <div className="bg-slate-700 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-white mb-4">
                      💡 Usage Tips
                    </h3>
                    <ul className="space-y-2 text-slate-300">
                      <li className="flex items-start">
                        <span className="text-purple-400 mr-2">•</span>
                        Daily limits reset at midnight (your local time)
                      </li>
                      <li className="flex items-start">
                        <span className="text-purple-400 mr-2">•</span>
                        Premium members get unlimited analyses and priority
                        processing
                      </li>
                      <li className="flex items-start">
                        <span className="text-purple-400 mr-2">•</span>
                        Each analysis provides detailed feedback and actionable
                        suggestions
                      </li>
                      <li className="flex items-start">
                        <span className="text-purple-400 mr-2">•</span>
                        Save your resume analyses for future reference
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "privacy" && (
              <div>
                <h2 className="text-2xl font-bold text-white mb-6">
                  Privacy & Security
                </h2>
                <div className="space-y-6">
                  <div className="bg-slate-700 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-white mb-4">
                      🔒 Data Security
                    </h3>
                    <ul className="space-y-3 text-slate-300">
                      <li className="flex items-start">
                        <svg
                          className="w-5 h-5 text-green-500 mr-3 mt-0.5"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                        Your resume content is not permanently stored on our
                        servers
                      </li>
                      <li className="flex items-start">
                        <svg
                          className="w-5 h-5 text-green-500 mr-3 mt-0.5"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                        All data transmission is encrypted with SSL/TLS
                      </li>
                      <li className="flex items-start">
                        <svg
                          className="w-5 h-5 text-green-500 mr-3 mt-0.5"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                        We comply with GDPR and other privacy regulations
                      </li>
                      <li className="flex items-start">
                        <svg
                          className="w-5 h-5 text-green-500 mr-3 mt-0.5"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                        Your personal information is never shared with third
                        parties
                      </li>
                    </ul>
                  </div>

                  <div className="bg-slate-700 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-white mb-4">
                      🛡️ Account Security
                    </h3>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-medium text-white">
                            Two-Factor Authentication
                          </h4>
                          <p className="text-sm text-slate-400">
                            Add an extra layer of security to your account
                          </p>
                        </div>
                        <button className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm transition-colors">
                          Enable
                        </button>
                      </div>
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-medium text-white">
                            Login Notifications
                          </h4>
                          <p className="text-sm text-slate-400">
                            Get notified of new login attempts
                          </p>
                        </div>
                        <button className="bg-slate-600 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm transition-colors">
                          Enabled
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-700 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-white mb-4">
                      🗑️ Data Management
                    </h3>
                    <div className="space-y-3">
                      <button className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition-colors">
                        Download My Data
                      </button>
                      <button className="w-full md:w-auto bg-yellow-600 hover:bg-yellow-700 text-white px-6 py-2 rounded-lg transition-colors ml-0 md:ml-3">
                        Delete Account
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "about" && (
              <div>
                <h2 className="text-2xl font-bold text-white mb-6">
                  About AI Resume Co-Pilot
                </h2>
                <div className="space-y-6">
                  <div className="text-center py-8">
                    <div className="text-6xl mb-4">🚀</div>
                    <h3 className="text-2xl font-bold text-white mb-2">
                      AI Resume Co-Pilot
                    </h3>
                    <p className="text-slate-300 mb-4">Version 1.0.0</p>
                    <p className="text-slate-400 max-w-2xl mx-auto">
                      Powered by advanced AI technology to help you create
                      compelling resumes that stand out to employers and pass
                      through Applicant Tracking Systems.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-slate-700 rounded-lg p-6">
                      <h4 className="font-semibold text-white mb-3">
                        🎯 Features
                      </h4>
                      <ul className="space-y-2 text-slate-300 text-sm">
                        <li>• AI-powered resume analysis</li>
                        <li>• Real-time improvement suggestions</li>
                        <li>• ATS compatibility checking</li>
                        <li>• Skill gap analysis</li>
                        <li>• Professional formatting</li>
                      </ul>
                    </div>
                    <div className="bg-slate-700 rounded-lg p-6">
                      <h4 className="font-semibold text-white mb-3">
                        🤖 Technology
                      </h4>
                      <ul className="space-y-2 text-slate-300 text-sm">
                        <li>• OpenAI GPT-4o</li>
                        <li>• React & Vite</li>
                        <li>• Node.js & Express</li>
                        <li>• MongoDB</li>
                        <li>• TailwindCSS</li>
                      </ul>
                    </div>
                  </div>

                  <div className="bg-slate-700 rounded-lg p-6">
                    <h4 className="font-semibold text-white mb-3">
                      📞 Support
                    </h4>
                    <p className="text-slate-300 mb-4">
                      Need help? We're here to assist you in optimizing your
                      resume and advancing your career.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm transition-colors">
                        📧 Contact Support
                      </button>
                      <button className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm transition-colors">
                        📚 Help Center
                      </button>
                      <button className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm transition-colors">
                        💬 Community
                      </button>
                    </div>
                  </div>

                  <div className="text-center text-slate-400 text-sm">
                    <p>
                      © 2025 AI Resume Co-Pilot. Built with ❤️ for job seekers
                      everywhere.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
