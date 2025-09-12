# 🔐 Security Notice

**IMPORTANT**: This repository contains a `.env` file with placeholder values.

## Before running the application:

1. **Update your local `.env` file** with real values:

   - Get an OpenAI API key from https://platform.openai.com/
   - Generate secure JWT and session secrets
   - Configure your MongoDB connection

2. **Never commit real credentials** to version control:
   - The `.env` file is excluded via `.gitignore`
   - Use `.env.example` as a template
   - Keep sensitive data local only

## Environment Variables Required:

```env
OPENAI_API_KEY=sk-proj-your-real-key-here
JWT_SECRET=your-super-secure-secret
SESSION_SECRET=another-secure-secret
```

## Production Deployment:

- Use environment variable management (Vercel/Netlify/Railway)
- Never hardcode secrets in source code
- Rotate keys regularly
