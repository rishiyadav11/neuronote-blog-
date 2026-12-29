import type { Post } from "../api";

const Byline = ({ post }: { post: Post }) => (
  <p className="text-sm text-muted">
    {post.author?.name ?? "Unknown author"},{" "}
    <time dateTime={post.createdAt}>
      {new Date(post.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
    </time>
  </p>
);

export default Byline;
