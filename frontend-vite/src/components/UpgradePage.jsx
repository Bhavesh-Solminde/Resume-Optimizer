import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";

const UpgradePage = ({ onBack }) => {
  const { user, usage, upgradeToPremium, loading } = useAuth();
  const [upgrading, setUpgrading] = useState(false);

  const handleUpgrade = async () => {
    setUpgrading(true);
    const result = await upgradeToPremium();
    if (result.success) {
      // Show success message or redirect
      setTimeout(() => {
        onBack();
      }, 2000);
    }
    setUpgrading(false);
  };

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
          <h1 className="text-3xl font-bold text-white">Upgrade to Premium</h1>
        </div>

        <div className="max-w-4xl mx-auto">
          {/* Current Usage Status */}
          {!user?.isPremium && (
            <div className="bg-slate-800 rounded-lg p-6 mb-8 border border-slate-700">
              <h2 className="text-xl font-semibold text-white mb-4">
                Current Usage
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-700 rounded-lg p-4">
                  <h3 className="text-sm font-medium text-slate-300 mb-2">
                    {usage?.type === "initial"
                      ? "Initial Analyses"
                      : "Daily Analyses"}
                  </h3>
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold text-white">
                      {usage?.remaining || 0} / {usage?.total || 0}
                    </span>
                    <span className="text-sm text-slate-400">remaining</span>
                  </div>
                  <div className="w-full bg-slate-600 rounded-full h-2 mt-2">
                    <div
                      className="bg-purple-500 h-2 rounded-full transition-all duration-300"
                      style={{
                        width: `${
                          usage ? (usage.remaining / usage.total) * 100 : 0
                        }%`,
                      }}
                    ></div>
                  </div>
                </div>
                <div className="bg-slate-700 rounded-lg p-4">
                  <h3 className="text-sm font-medium text-slate-300 mb-2">
                    Account Type
                  </h3>
                  <span className="text-2xl font-bold text-white">Free</span>
                  <p className="text-sm text-slate-400 mt-2">
                    {usage?.type === "initial"
                      ? `${usage?.remaining || 0} initial analyses left`
                      : `${usage?.remaining || 0} analyses left today`}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Premium Benefits */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Free Plan */}
            <div className="bg-slate-800 rounded-lg p-8 border border-slate-700">
              <div className="text-center mb-6">
                <h3 className="text-2xl font-bold text-white mb-2">
                  Free Plan
                </h3>
                <div className="text-3xl font-bold text-slate-400">$0</div>
                <div className="text-slate-400">per month</div>
              </div>
              <ul className="space-y-3 mb-8">
                <li className="flex items-center text-slate-300">
                  <svg
                    className="w-5 h-5 text-green-500 mr-3"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                  5 initial resume analyses
                </li>
                <li className="flex items-center text-slate-300">
                  <svg
                    className="w-5 h-5 text-green-500 mr-3"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                  3 analyses per day after initial limit
                </li>
                <li className="flex items-center text-slate-300">
                  <svg
                    className="w-5 h-5 text-green-500 mr-3"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Basic AI analysis
                </li>
                <li className="flex items-center text-slate-300">
                  <svg
                    className="w-5 h-5 text-green-500 mr-3"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Resume improvement suggestions
                </li>
              </ul>
              <div className="text-center">
                <div className="bg-slate-700 text-slate-400 py-2 px-4 rounded-lg">
                  Current Plan
                </div>
              </div>
            </div>

            {/* Premium Plan */}
            <div className="bg-gradient-to-br from-purple-600 to-blue-600 rounded-lg p-8 border-2 border-purple-400 relative">
              <div className="absolute top-4 right-4">
                <span className="bg-yellow-400 text-black px-3 py-1 rounded-full text-xs font-bold">
                  RECOMMENDED
                </span>
              </div>
              <div className="text-center mb-6">
                <h3 className="text-2xl font-bold text-white mb-2">
                  Premium Plan
                </h3>
                <div className="text-3xl font-bold text-white">$9.99</div>
                <div className="text-purple-200">per month</div>
              </div>
              <ul className="space-y-3 mb-8">
                <li className="flex items-center text-white">
                  <svg
                    className="w-5 h-5 text-yellow-400 mr-3"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Unlimited resume analyses
                </li>
                <li className="flex items-center text-white">
                  <svg
                    className="w-5 h-5 text-yellow-400 mr-3"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Advanced AI analysis with GPT-4o
                </li>
                <li className="flex items-center text-white">
                  <svg
                    className="w-5 h-5 text-yellow-400 mr-3"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Real-time streaming analysis
                </li>
                <li className="flex items-center text-white">
                  <svg
                    className="w-5 h-5 text-yellow-400 mr-3"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Priority support
                </li>
                <li className="flex items-center text-white">
                  <svg
                    className="w-5 h-5 text-yellow-400 mr-3"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Export to multiple formats
                </li>
                <li className="flex items-center text-white">
                  <svg
                    className="w-5 h-5 text-yellow-400 mr-3"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Early access to new features
                </li>
              </ul>
              <div className="text-center">
                <button
                  onClick={handleUpgrade}
                  disabled={upgrading || loading || user?.isPremium}
                  className="w-full bg-white text-purple-600 font-bold py-3 px-6 rounded-lg hover:bg-purple-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {user?.isPremium
                    ? "✓ Premium Active"
                    : upgrading
                    ? "Upgrading..."
                    : "Upgrade Now"}
                </button>
              </div>
            </div>
          </div>

          {user?.isPremium && (
            <div className="mt-8 text-center">
              <div className="inline-flex items-center bg-green-100 text-green-800 px-4 py-2 rounded-lg">
                <svg
                  className="w-5 h-5 mr-2"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
                You are already a Premium member! Enjoy unlimited analyses.
              </div>
            </div>
          )}

          {/* FAQ Section */}
          <div className="mt-12 bg-slate-800 rounded-lg p-8 border border-slate-700">
            <h3 className="text-2xl font-bold text-white mb-6">
              Frequently Asked Questions
            </h3>
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold text-white mb-2">
                  What happens after I use my free analyses?
                </h4>
                <p className="text-slate-300">
                  After using your initial 5 analyses, you'll get 3 analyses per
                  day. Upgrade to Premium for unlimited access.
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-white mb-2">
                  Can I cancel my Premium subscription anytime?
                </h4>
                <p className="text-slate-300">
                  Yes, you can cancel your subscription at any time. You'll
                  continue to have Premium access until the end of your billing
                  cycle.
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-white mb-2">
                  Is my resume data secure?
                </h4>
                <p className="text-slate-300">
                  Absolutely! We use enterprise-grade encryption and never store
                  your resume content permanently. Your privacy is our priority.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UpgradePage;
