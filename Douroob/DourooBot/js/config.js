// DourooBot configuration
// IMPORTANT: This file is loaded by the browser. Anything here is PUBLIC when hosted (e.g. GitHub Pages).
// For production, move the API call to a backend/proxy and keep secrets server-side.
window.DOUROOB_CONFIG = {
  // Groq API
  groqApiKey: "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",
  groqChatModel: "qwen/qwen3.8-27b",
  groqTtsModel: "canopylabs/orpheus-arabic-saudi",
  groqChatUrl: "https://api.groq.com/openai/v1/chat/completions",
  groqTtsUrl: "https://api.groq.com/openai/v1/audio/speech",

  // Default voice (can be overridden by localStorage: douroob_orpheus_voice)
  defaultVoice: "abdullah",

  // Local assets
  assets: {
    logo: "../../assets/DourooBot/logo.png",
    logoWelcome: "../../assets/DourooBot/logo-welcome.png"
  }
};
