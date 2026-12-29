const API_URL = import.meta.env.VITE_BASE_URL || "http://localhost:8787";
const TOKEN_KEY = "token";

export interface Post {
  id: string;
  title: string;
  content: string;
  media: string | null;
  createdAt: string;
  authorId: string;
  author?: { name: string | null };
}

export type PostInput = Pick<Post, "title" | "content" | "media">;
type Session = { token: string; userId: string };

/** Reads the token's contents for the UI only. The API is what verifies it. */
export const readSession = (): Session | null => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { id, exp } = JSON.parse(atob(part));
    if (exp && exp * 1000 < Date.now()) return null;
    return { token, userId: id };
  } catch {
    return null;
  }
};

export const saveToken = (token: string) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

const request = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
  const session = readSession();
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/v1${path}`, {
      method,
      headers: {
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(session && { Authorization: `Bearer ${session.token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("Couldn't reach the server. Try again.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error ?? "Something went wrong. Try again.");
  return data as T;
};

export const api = {
  signup: (data: { name: string; email: string; password: string }) =>
    request<{ jwt: string }>("POST", "/user/signup", data),
  signin: (data: { email: string; password: string }) =>
    request<{ jwt: string }>("POST", "/user/signin", data),
  posts: () => request<Post[]>("GET", "/book/bulk"),
  post: (id: string) => request<Post>("GET", `/book/${id}`),
  create: (data: PostInput) => request<{ id: string }>("POST", "/book/add", data),
  update: (id: string, data: PostInput) => request<{ id: string }>("PUT", `/book/${id}`, data),
  remove: (id: string) => request<{ id: string }>("DELETE", `/book/${id}`),
};

export const uploadImage = async (file: File): Promise<string> => {
  if (!["image/jpeg", "image/png", "image/gif"].includes(file.type)) {
    throw new Error("Use a JPEG, PNG or GIF.");
  }
  if (file.size > 5 * 1024 * 1024) throw new Error("Use an image under 5 MB.");

  const form = new FormData();
  form.append("file", file);
  form.append("upload_preset", import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET);
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`,
    { method: "POST", body: form }
  );
  if (!response.ok) throw new Error("The image didn't upload. Try again.");
  return (await response.json()).secure_url;
};

export const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong. Try again.";
