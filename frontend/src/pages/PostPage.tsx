import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, messageOf, type Post } from "../api";
import Byline from "../components/Byline";

const PostPage = ({ userId }: { userId?: string }) => {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState<Post | null>(null);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    api.post(id).then(setPost, (e) => setError(messageOf(e)));
  }, [id]);

  const remove = async () => {
    try {
      await api.remove(id);
      toast.success("Post deleted");
      navigate("/");
    } catch (e) {
      toast.error(messageOf(e));
    }
  };

  if (error) return <p role="alert">{error}</p>;
  if (!post) return <p className="text-muted">Loading post…</p>;

  return (
    <article>
      <h1 className="mb-3 font-serif text-4xl leading-tight break-words">{post.title}</h1>
      <Byline post={post} />
      {userId === post.authorId && (
        <div className="mt-3 flex gap-5 text-sm">
          <Link to={`/blog/${id}/edit`} className="text-accent underline">Edit</Link>
          {confirming ? (
            <>
              <button onClick={remove} className="cursor-pointer text-red-700 underline">Delete for good</button>
              <button onClick={() => setConfirming(false)} className="cursor-pointer underline">Keep it</button>
            </>
          ) : (
            <button onClick={() => setConfirming(true)} className="cursor-pointer text-red-700 underline">Delete</button>
          )}
        </div>
      )}
      {post.media && <img src={post.media} alt="" className="mt-8 w-full rounded-md" />}
      <div className="mt-8 font-serif text-lg leading-relaxed break-words whitespace-pre-wrap">{post.content}</div>
    </article>
  );
};

export default PostPage;
