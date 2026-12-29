import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, messageOf, type Post } from "../api";
import Byline from "../components/Byline";

const PostsPage = ({ signedIn }: { signedIn: boolean }) => {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.posts().then(setPosts, (e) => setError(messageOf(e)));
  }, []);

  if (error) return <p role="alert">{error}</p>;
  if (!posts) return <p className="text-muted">Loading posts…</p>;
  if (posts.length === 0) {
    return (
      <>
        <p className="mb-5">Nothing published yet. Yours could be the first.</p>
        <Link to={signedIn ? "/write" : "/signup"} className="button">
          {signedIn ? "Write a post" : "Create an account"}
        </Link>
      </>
    );
  }

  return (
    <ul className="divide-y divide-line">
      {posts.map((post) => (
        <li key={post.id} className="flex gap-6 py-7 first:pt-0">
          <div className="min-w-0 flex-1">
            <h2 className="font-serif text-2xl leading-snug break-words">
              <Link to={`/blog/${post.id}`} className="hover:underline">{post.title}</Link>
            </h2>
            <p className="my-2 line-clamp-2 text-muted">{post.content}</p>
            <Byline post={post} />
          </div>
          {post.media && <img src={post.media} alt="" className="h-24 w-24 shrink-0 rounded-md object-cover sm:w-36" />}
        </li>
      ))}
    </ul>
  );
};

export default PostsPage;
