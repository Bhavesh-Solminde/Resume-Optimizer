/**
 * Email validation
 * @param {string} email - Email to validate
 * @returns {Object} - Validation result
 */
const validateEmail = (email) => {
  if (!email) {
    return {
      isValid: false,
      error: "Email is required",
    };
  }

  if (typeof email !== "string") {
    return {
      isValid: false,
      error: "Email must be a string",
    };
  }

  const trimmedEmail = email.trim();

  if (trimmedEmail.length === 0) {
    return {
      isValid: false,
      error: "Email cannot be empty",
    };
  }

  if (trimmedEmail.length > 254) {
    return {
      isValid: false,
      error: "Email is too long (maximum 254 characters)",
    };
  }

  // RFC 5322 compliant email regex (simplified)
  const emailRegex =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

  if (!emailRegex.test(trimmedEmail)) {
    return {
      isValid: false,
      error: "Please enter a valid email address",
    };
  }

  // Check for common invalid patterns
  const invalidPatterns = [
    /\.{2,}/, // Multiple consecutive dots
    /^\./, // Starting with dot
    /\.$/, // Ending with dot
    /@\./, // @ followed by dot
    /\.@/, // Dot followed by @
  ];

  for (const pattern of invalidPatterns) {
    if (pattern.test(trimmedEmail)) {
      return {
        isValid: false,
        error: "Please enter a valid email address",
      };
    }
  }

  return {
    isValid: true,
    value: trimmedEmail.toLowerCase(),
  };
};

/**
 * Password validation
 * @param {string} password - Password to validate
 * @returns {Object} - Validation result
 */
const validatePassword = (password) => {
  if (!password) {
    return {
      isValid: false,
      error: "Password is required",
    };
  }

  if (typeof password !== "string") {
    return {
      isValid: false,
      error: "Password must be a string",
    };
  }

  if (password.length < 8) {
    return {
      isValid: false,
      error: "Password must be at least 8 characters long",
    };
  }

  if (password.length > 128) {
    return {
      isValid: false,
      error: "Password is too long (maximum 128 characters)",
    };
  }

  // Check for at least one lowercase letter
  if (!/[a-z]/.test(password)) {
    return {
      isValid: false,
      error: "Password must contain at least one lowercase letter",
    };
  }

  // Check for at least one uppercase letter
  if (!/[A-Z]/.test(password)) {
    return {
      isValid: false,
      error: "Password must contain at least one uppercase letter",
    };
  }

  // Check for at least one number
  if (!/\d/.test(password)) {
    return {
      isValid: false,
      error: "Password must contain at least one number",
    };
  }

  // Check for at least one special character
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    return {
      isValid: false,
      error: "Password must contain at least one special character (!@#$%^&*)",
    };
  }

  // Check for common weak passwords
  const commonWeakPasswords = [
    "password",
    "password123",
    "12345678",
    "qwerty123",
    "admin123",
    "letmein123",
    "welcome123",
    "Password1",
  ];

  if (commonWeakPasswords.includes(password.toLowerCase())) {
    return {
      isValid: false,
      error: "Password is too common. Please choose a stronger password",
    };
  }

  return {
    isValid: true,
    value: password,
  };
};

/**
 * Resume title validation
 * @param {string} title - Resume title to validate
 * @returns {Object} - Validation result
 */
const validateResumeTitle = (title) => {
  if (!title) {
    return {
      isValid: false,
      error: "Resume title is required",
    };
  }

  if (typeof title !== "string") {
    return {
      isValid: false,
      error: "Resume title must be a string",
    };
  }

  const trimmedTitle = title.trim();

  if (trimmedTitle.length === 0) {
    return {
      isValid: false,
      error: "Resume title cannot be empty",
    };
  }

  if (trimmedTitle.length < 3) {
    return {
      isValid: false,
      error: "Resume title must be at least 3 characters long",
    };
  }

  if (trimmedTitle.length > 100) {
    return {
      isValid: false,
      error: "Resume title cannot exceed 100 characters",
    };
  }

  // Check for invalid characters
  const invalidChars = /[<>:"/\\|?*\x00-\x1f]/;
  if (invalidChars.test(trimmedTitle)) {
    return {
      isValid: false,
      error: "Resume title contains invalid characters",
    };
  }

  return {
    isValid: true,
    value: trimmedTitle,
  };
};

/**
 * Name validation
 * @param {string} name - Name to validate
 * @returns {Object} - Validation result
 */
const validateName = (name) => {
  if (!name) {
    return {
      isValid: false,
      error: "Name is required",
    };
  }

  if (typeof name !== "string") {
    return {
      isValid: false,
      error: "Name must be a string",
    };
  }

  const trimmedName = name.trim();

  if (trimmedName.length === 0) {
    return {
      isValid: false,
      error: "Name cannot be empty",
    };
  }

  if (trimmedName.length < 2) {
    return {
      isValid: false,
      error: "Name must be at least 2 characters long",
    };
  }

  if (trimmedName.length > 50) {
    return {
      isValid: false,
      error: "Name cannot exceed 50 characters",
    };
  }

  // Allow letters, spaces, hyphens, apostrophes, and periods
  const nameRegex = /^[a-zA-Z\s\-'.]+$/;
  if (!nameRegex.test(trimmedName)) {
    return {
      isValid: false,
      error:
        "Name can only contain letters, spaces, hyphens, apostrophes, and periods",
    };
  }

  // Check for excessive special characters
  const specialCharCount = (trimmedName.match(/[\-'.]/g) || []).length;
  if (specialCharCount > trimmedName.length / 3) {
    return {
      isValid: false,
      error: "Name contains too many special characters",
    };
  }

  return {
    isValid: true,
    value: trimmedName,
  };
};

/**
 * Job description validation
 * @param {string} jobDescription - Job description to validate
 * @returns {Object} - Validation result
 */
const validateJobDescription = (jobDescription) => {
  if (!jobDescription) {
    return {
      isValid: false,
      error: "Job description is required",
    };
  }

  if (typeof jobDescription !== "string") {
    return {
      isValid: false,
      error: "Job description must be a string",
    };
  }

  const trimmedDescription = jobDescription.trim();

  if (trimmedDescription.length === 0) {
    return {
      isValid: false,
      error: "Job description cannot be empty",
    };
  }

  if (trimmedDescription.length < 50) {
    return {
      isValid: false,
      error: "Job description must be at least 50 characters long",
    };
  }

  if (trimmedDescription.length > 10000) {
    return {
      isValid: false,
      error: "Job description cannot exceed 10,000 characters",
    };
  }

  return {
    isValid: true,
    value: trimmedDescription,
  };
};

/**
 * Resume content validation
 * @param {string} content - Resume content to validate
 * @returns {Object} - Validation result
 */
const validateResumeContent = (content) => {
  if (!content) {
    return {
      isValid: false,
      error: "Resume content is required",
    };
  }

  if (typeof content !== "string") {
    return {
      isValid: false,
      error: "Resume content must be a string",
    };
  }

  const trimmedContent = content.trim();

  if (trimmedContent.length === 0) {
    return {
      isValid: false,
      error: "Resume content cannot be empty",
    };
  }

  if (trimmedContent.length < 100) {
    return {
      isValid: false,
      error: "Resume content must be at least 100 characters long",
    };
  }

  if (trimmedContent.length > 50000) {
    return {
      isValid: false,
      error: "Resume content cannot exceed 50,000 characters",
    };
  }

  return {
    isValid: true,
    value: trimmedContent,
  };
};

/**
 * Rating validation (1-5 scale)
 * @param {number} rating - Rating to validate
 * @returns {Object} - Validation result
 */
const validateRating = (rating) => {
  if (rating === undefined || rating === null) {
    return {
      isValid: false,
      error: "Rating is required",
    };
  }

  const numRating = Number(rating);

  if (isNaN(numRating)) {
    return {
      isValid: false,
      error: "Rating must be a number",
    };
  }

  if (!Number.isInteger(numRating)) {
    return {
      isValid: false,
      error: "Rating must be a whole number",
    };
  }

  if (numRating < 1 || numRating > 5) {
    return {
      isValid: false,
      error: "Rating must be between 1 and 5",
    };
  }

  return {
    isValid: true,
    value: numRating,
  };
};

/**
 * Pagination parameters validation
 * @param {Object} params - Pagination parameters
 * @returns {Object} - Validation result
 */
const validatePagination = (params = {}) => {
  const { page = 1, limit = 10 } = params;

  const pageNum = Number(page);
  const limitNum = Number(limit);

  if (isNaN(pageNum) || pageNum < 1) {
    return {
      isValid: false,
      error: "Page must be a positive number",
    };
  }

  if (isNaN(limitNum) || limitNum < 1) {
    return {
      isValid: false,
      error: "Limit must be a positive number",
    };
  }

  if (limitNum > 100) {
    return {
      isValid: false,
      error: "Limit cannot exceed 100",
    };
  }

  return {
    isValid: true,
    value: {
      page: Math.floor(pageNum),
      limit: Math.floor(limitNum),
    },
  };
};

/**
 * Sanitize string input
 * @param {string} input - Input to sanitize
 * @returns {string} - Sanitized input
 */
const sanitizeString = (input) => {
  if (typeof input !== "string") {
    return "";
  }

  return input
    .trim()
    .replace(/[<>]/g, "") // Remove potential HTML tags
    .replace(/javascript:/gi, "") // Remove javascript: protocol
    .replace(/on\w+=/gi, "") // Remove event handlers
    .substring(0, 5000); // Limit length
};

/**
 * Validate array of strings
 * @param {Array} array - Array to validate
 * @param {Object} options - Validation options
 * @returns {Object} - Validation result
 */
const validateStringArray = (array, options = {}) => {
  const { maxLength = 10, minItemLength = 1, maxItemLength = 50 } = options;

  if (!Array.isArray(array)) {
    return {
      isValid: false,
      error: "Value must be an array",
    };
  }

  if (array.length > maxLength) {
    return {
      isValid: false,
      error: `Array cannot contain more than ${maxLength} items`,
    };
  }

  const validItems = [];

  for (const item of array) {
    if (typeof item !== "string") {
      continue; // Skip non-string items
    }

    const trimmedItem = item.trim();

    if (
      trimmedItem.length < minItemLength ||
      trimmedItem.length > maxItemLength
    ) {
      continue; // Skip items that are too short or too long
    }

    validItems.push(sanitizeString(trimmedItem));
  }

  return {
    isValid: true,
    value: validItems,
  };
};

module.exports = {
  validateEmail,
  validatePassword,
  validateResumeTitle,
  validateName,
  validateJobDescription,
  validateResumeContent,
  validateRating,
  validatePagination,
  sanitizeString,
  validateStringArray,
};
