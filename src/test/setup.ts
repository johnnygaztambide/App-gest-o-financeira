import "@testing-library/jest-dom";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// Cleanup automatico apos cada teste
afterEach(() => {
  cleanup();
});

// Mock de window.matchMedia
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});

// Mock global de react-router-dom (usado por TagInput e outros componentes)
vi.mock("react-router-dom", () => ({
  useNavigate: vi.fn(() => vi.fn()),
  BrowserRouter: "div",
  MemoryRouter: "div",
  Routes: "div",
  Route: "div",
  Link: "a",
  Navigate: () => null,
  Outlet: () => null,
}));

// Mock do Supabase client para TODOS os testes
vi.mock("@/integrations/supabase/client", () => {
  const mockSupabase = {
    from: vi.fn((table: string) => ({
      select: vi.fn((columns?: string) => ({
        order: vi.fn(() => Promise.resolve({ data: [], error: null })),
        eq: vi.fn(() => Promise.resolve({ data: [], error: null })),
        in: vi.fn(() => Promise.resolve({ data: [], error: null })),
        gte: vi.fn(() => ({
          lte: vi.fn(() => Promise.resolve({ data: [], error: null })),
        })),
        single: vi.fn(() => Promise.resolve({ data: null, error: null })),
        maybeSingle: vi.fn(() => Promise.resolve({ data: null, error: null })),
      })),
      insert: vi.fn((data: unknown) => ({
        select: vi.fn(() => ({
          single: vi.fn(() => Promise.resolve({ data: data as any, error: null })),
        })),
      })),
      update: vi.fn((data: unknown) => ({
        eq: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn(() => Promise.resolve({ data: data as any, error: null })),
          })),
        })),
      })),
      delete: vi.fn(() => ({
        eq: vi.fn(() => Promise.resolve({ data: null, error: null })),
        in: vi.fn(() => Promise.resolve({ data: null, error: null })),
      })),
      upsert: vi.fn((data: unknown) => ({
        select: vi.fn(() => ({
          single: vi.fn(() => Promise.resolve({ data: data as any, error: null })),
        })),
      })),
    })),
    rpc: vi.fn((fn: string, params?: unknown) =>
      Promise.resolve({ data: null, error: null })
    ),
    auth: {
      getSession: vi.fn(() => Promise.resolve({ data: { session: null }, error: null })),
      onAuthStateChange: vi.fn(() => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      })),
      signOut: vi.fn(() => Promise.resolve({ error: null })),
      signUp: vi.fn(() => Promise.resolve({ data: null, error: null })),
      signInWithPassword: vi.fn(() => Promise.resolve({ data: null, error: null })),
    },
  };

  return { supabase: mockSupabase };
});

// Mock do AuthContext para fornecer usuario mock
vi.mock("@/contexts/AuthContext", () => {
  const mockUser = {
    id: "test-user-001",
    email: "test@example.com",
    app_metadata: {},
    user_metadata: {},
    aud: "authenticated",
    created_at: "2024-01-01T00:00:00.000Z",
  };

  return {
    useAuth: vi.fn(() => ({
      session: null,
      user: mockUser,
      loading: false,
      signUp: vi.fn(),
      signIn: vi.fn(),
      signOut: vi.fn(),
    })),
    AuthProvider: ({ children }: { children: React.ReactNode }) => children,
  };
});
