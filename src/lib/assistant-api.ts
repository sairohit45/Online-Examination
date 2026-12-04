/**
 * src/lib/assistant-api.ts
 * Frontend REST client for GNITS AI Learning Assistant & Contact Enquiries.
 * Never embeds webhook URLs, Ollama endpoints, or API secrets.
 */
import { BASE_SERVER_URL } from '@/lib/api';

export interface AssistantRelatedTopic {
  title: string;
  subjectTitle: string;
  url: string;
  subjectUrl: string;
}

export interface AssistantChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  relatedTopics?: AssistantRelatedTopic[];
  isError?: boolean;
}

export interface AssistantStatusResponse {
  configured: boolean;
  provider: string;
  model: string;
  capabilities?: string[];
}

export interface AssistantChatResponse {
  error?: boolean;
  message?: string;
  sessionId?: string;
  configured?: boolean;
  provider?: string;
  model?: string;
  reply?: string;
  relatedTopics?: AssistantRelatedTopic[];
  suggestedFollowUps?: string[];
}

function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('studentToken') : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const assistantAPI = {
  async getStatus(): Promise<AssistantStatusResponse> {
    try {
      const res = await fetch(`${BASE_SERVER_URL}/api/assistant/status`);
      if (!res.ok) return { configured: false, provider: 'offline', model: 'qwen2.5:7b' };
      return await res.json();
    } catch {
      return { configured: false, provider: 'offline', model: 'qwen2.5:7b' };
    }
  },

  async sendMessage(payload: {
    sessionId: string;
    message: string;
    history: { role: 'user' | 'assistant'; content: string }[];
    mode?: string;
  }): Promise<AssistantChatResponse> {
    try {
      const res = await fetch(`${BASE_SERVER_URL}/api/assistant/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({ error: true, message: 'Invalid response from server' }));
      if (!res.ok) {
        return { error: true, message: data?.message || 'Unable to generate response right now.' };
      }
      return data;
    } catch {
      return { error: true, message: 'Network error connecting to GNITS backend.' };
    }
  },

  async clearSession(sessionId: string): Promise<void> {
    try {
      await fetch(`${BASE_SERVER_URL}/api/assistant/history/${encodeURIComponent(sessionId)}`, {
        method: 'DELETE',
        headers: { ...getAuthHeaders() },
      });
    } catch {
      // Non-blocking cleanup
    }
  },

  async submitContactEnquiry(payload: {
    name: string;
    email: string;
    topic: string;
    subject: string;
    message: string;
  }): Promise<{ error?: boolean; success?: boolean; message: string }> {
    try {
      const res = await fetch(`${BASE_SERVER_URL}/api/contact/enquiry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({ error: true, message: 'Failed to submit enquiry' }));
      if (!res.ok) return { error: true, message: data?.message || 'Enquiry submission failed' };
      return data;
    } catch {
      return { error: true, message: 'Network error sending enquiry. Please use direct email if backend is offline.' };
    }
  },
};
