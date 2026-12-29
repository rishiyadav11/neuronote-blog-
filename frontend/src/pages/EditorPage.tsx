import { type ChangeEvent, type FormEvent, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useNavigate, useParams } from "react-router-dom";
import { api, messageOf, uploadImage } from "../api";

const EditorPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [media, setMedia] = useState<string | null>(null);
  const [busy, setBusy] = useState(!!id);

  useEffect(() => {
    if (!id) return;
    api
      .post(id)
      .then((post) => {
        setTitle(post.title);
        setContent(post.content);
        setMedia(post.media);
        setBusy(false);
      })
      .catch((e) => toast.error(messageOf(e)));
  }, [id]);

  const attach = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      setMedia(await uploadImage(file));
    } catch (e) {
      toast.error(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      const post = { title, content, media };
      const saved = id ? await api.update(id, post) : await api.create(post);
      navigate(`/blog/${saved.id}`);
    } catch (e) {
      toast.error(messageOf(e));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-6">
      <input
        aria-label="Title"
        placeholder="Title"
        required
        maxLength={200}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="w-full border-b border-line py-2 font-serif text-4xl"
      />
      {media && <img src={media} alt="Attached to this post" className="w-full rounded-md" />}
      <textarea
        aria-label="Post"
        placeholder="Write your post"
        required
        value={content}
        onChange={(e) => setContent(e.target.value)}
        className="min-h-72 w-full resize-y py-2 font-serif text-lg leading-relaxed"
      />
      <div className="flex items-center justify-between">
        <label className="cursor-pointer text-accent underline focus-within:outline-2">
          {media ? "Replace image" : "Add an image"}
          <input type="file" accept="image/jpeg,image/png,image/gif" onChange={attach} disabled={busy} className="sr-only" />
        </label>
        <button disabled={busy} className="button">{id ? "Save changes" : "Publish"}</button>
      </div>
    </form>
  );
};

export default EditorPage;
