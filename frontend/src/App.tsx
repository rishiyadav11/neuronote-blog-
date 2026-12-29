import { useState } from "react";
import { Toaster } from "react-hot-toast";
import { Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { clearToken, readSession, saveToken } from "./api";
import AuthPage from "./pages/AuthPage";
import EditorPage from "./pages/EditorPage";
import PostPage from "./pages/PostPage";
import PostsPage from "./pages/PostsPage";

const App = () => {
  const [session, setSession] = useState(readSession);
  const navigate = useNavigate();

  const signIn = (token: string) => {
    saveToken(token);
    setSession(readSession());
    navigate("/");
  };
  const signOut = () => {
    clearToken();
    setSession(null);
    navigate("/");
  };

  return (
    <>
      <Toaster />
      <header className="border-b border-line">
        <nav className="mx-auto flex max-w-2xl items-center gap-6 px-6 py-4">
          <Link to="/" className="mr-auto font-serif text-2xl">
            neuronotes
          </Link>
          {session ? (
            <>
              <Link to="/write" className="hover:underline">Write</Link>
              <button onClick={signOut} className="cursor-pointer text-muted hover:underline">Sign out</button>
            </>
          ) : (
            <Link to="/login" className="hover:underline">Sign in</Link>
          )}
        </nav>
      </header>
      <main className="mx-auto max-w-2xl px-6 py-10">
        <Routes>
          <Route path="/" element={<PostsPage signedIn={!!session} />} />
          <Route path="/blogs" element={<Navigate to="/" replace />} />
          <Route path="/blog/:id" element={<PostPage userId={session?.userId} />} />
          <Route path="/login" element={<AuthPage key="login" mode="login" onToken={signIn} />} />
          <Route path="/signup" element={<AuthPage key="signup" mode="signup" onToken={signIn} />} />
          <Route path="/write" element={session ? <EditorPage key="new" /> : <Navigate to="/login" replace />} />
          <Route path="/blog/:id/edit" element={session ? <EditorPage key="edit" /> : <Navigate to="/login" replace />} />
          <Route path="*" element={<p>That page doesn't exist. <Link to="/" className="text-accent underline">See all posts</Link></p>} />
        </Routes>
      </main>
    </>
  );
};

export default App;
