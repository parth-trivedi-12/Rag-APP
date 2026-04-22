import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("access_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Handle 401 responses by redirecting to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("access_token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// ─── Auth API ────────────────────────────────────────────────
export const authAPI = {
  register: (data: { email: string; password: string; full_name: string }) =>
    api.post("/auth/register", data),

  login: (data: { email: string; password: string }) =>
    api.post("/auth/login", data),

  getMe: () => api.get("/auth/me"),
};

// ─── Documents API ──────────────────────────────────────────
export const documentsAPI = {
  upload: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return api.post("/documents/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  list: () => api.get("/documents/list"),

  delete: (id: number) => api.delete(`/documents/${id}`),
};

// ─── Chat API ───────────────────────────────────────────────
export const chatAPI = {
  query: async (
    question: string,
    sessionId: number | null,
    onToken: (token: string) => void,
    onSources: (sources: Source[]) => void,
    onSessionId: (id: number) => void,
    onDone: () => void
  ) => {
    const token = localStorage.getItem("access_token");
    const response = await fetch(`${API_URL}/chat/query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ question, session_id: sessionId }),
    });

    if (!response.ok) throw new Error("Chat query failed");

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();

    if (!reader) throw new Error("No response body");

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const text = decoder.decode(value, { stream: true });
      const lines = text.split("\n");

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          try {
            const data = JSON.parse(line.slice(6));
            switch (data.type) {
              case "session":
                onSessionId(data.session_id);
                break;
              case "token":
                onToken(data.content);
                break;
              case "sources":
                onSources(data.sources);
                break;
              case "done":
                onDone();
                break;
            }
          } catch {
            // Skip malformed JSON
          }
        }
      }
    }
  },

  getSessions: () => api.get("/chat/history"),

  getSessionMessages: (sessionId: number) =>
    api.get(`/chat/history/${sessionId}`),

  createSession: (title?: string) =>
    api.post("/chat/sessions", { title: title || "New Chat" }),
};

// ─── Types ──────────────────────────────────────────────────
export interface Source {
  filename: string;
  chunk_index: number;
  text_preview: string;
  score: number;
}

export interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  created_at: string;
}

export interface ChatSession {
  id: number;
  title: string;
  created_at: string;
  message_count: number;
}

export interface Document {
  id: number;
  filename: string;
  file_type: string;
  file_size: number;
  chunk_count: number;
  status: string;
  uploaded_at: string;
}

export interface User {
  id: number;
  email: string;
  full_name: string;
  created_at: string;
}

export default api;
