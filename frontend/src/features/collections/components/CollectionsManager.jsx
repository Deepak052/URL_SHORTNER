import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchCollections,
  createCollection,
  updateCollection,
  deleteCollection,
} from "../collectionsSlice.js";
import { useNotification } from "../../../context/useNotification.js";
import Modal from "../../../components/common/Modal.jsx";
import Input from "../../../components/common/Input.jsx";
import Button from "../../../components/common/Button.jsx";
import Alert from "../../../components/common/Alert.jsx";
import {
  LayoutGrid,
  Plus,
  ExternalLink,
  Copy,
  Edit2,
  Trash2,
  Eye,
  Lock,
  Globe,
  Check,
} from "lucide-react";

const THEMES = [
  { id: "indigo", label: "Indigo", swatch: "bg-indigo-500" },
  { id: "emerald", label: "Emerald", swatch: "bg-emerald-500" },
  { id: "rose", label: "Rose", swatch: "bg-rose-500" },
  { id: "amber", label: "Amber", swatch: "bg-amber-500" },
  { id: "sky", label: "Sky", swatch: "bg-sky-500" },
];

export default function CollectionsManager({ onLoginPrompt }) {
  const dispatch = useDispatch();
  const { showNotification } = useNotification();
  const { user } = useSelector((state) => state.auth);
  const { items: collections, loading } = useSelector((state) => state.collections);
  const { items: userLinks } = useSelector((state) => state.urls);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [bio, setBio] = useState("");
  const [theme, setTheme] = useState("indigo");
  const [isPublic, setIsPublic] = useState(true);
  const [selectedLinkIds, setSelectedLinkIds] = useState([]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (user) {
      dispatch(fetchCollections());
    }
  }, [user, dispatch]);

  const openCreate = () => {
    setEditing(null);
    setSlug("");
    setTitle("");
    setBio("");
    setTheme("indigo");
    setIsPublic(true);
    setSelectedLinkIds([]);
    setFormError("");
    setIsModalOpen(true);
  };

  const openEdit = (col) => {
    setEditing(col);
    setSlug(col.slug);
    setTitle(col.title);
    setBio(col.bio || "");
    setTheme(col.theme || "indigo");
    setIsPublic(col.isPublic);
    setSelectedLinkIds((col.linkIds || []).map(String));
    setFormError("");
    setIsModalOpen(true);
  };

  const toggleLinkSelection = (id) => {
    const str = String(id);
    setSelectedLinkIds((prev) =>
      prev.includes(str) ? prev.filter((item) => item !== str) : [...prev, str]
    );
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!title.trim() || !slug.trim()) {
      setFormError("Title and slug are required.");
      return;
    }

    setSaving(true);
    setFormError("");

    const payload = {
      title: title.trim(),
      slug: slug.trim().toLowerCase(),
      bio: bio.trim(),
      theme,
      isPublic,
      linkIds: selectedLinkIds,
    };

    const actionPromise = editing
      ? dispatch(updateCollection({ id: editing.id, ...payload }))
      : dispatch(createCollection(payload));

    actionPromise.then((action) => {
      setSaving(false);
      if (action.type.endsWith("fulfilled")) {
        showNotification(
          editing ? "Bio page updated!" : "Bio page created!",
          "success"
        );
        setIsModalOpen(false);
      } else {
        setFormError(action.payload || "Could not save bio page.");
      }
    });
  };

  const handleDelete = (col) => {
    if (!window.confirm(`Delete bio page "${col.title}" (/bio/${col.slug})?`)) return;
    dispatch(deleteCollection(col.id)).then((action) => {
      if (action.type.endsWith("fulfilled")) {
        showNotification("Bio page deleted.", "success");
      }
    });
  };

  const getBioUrl = (col) => `${window.location.origin}/bio/${col.slug}`;

  if (!user) {
    return (
      <div className="bg-slate-900/40 border border-slate-900 rounded-3xl p-10 text-center space-y-4">
        <div className="inline-flex p-3.5 bg-indigo-500/15 rounded-2xl text-indigo-400">
          <Lock className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-bold text-slate-100">Link-in-Bio & Collections</h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Group your shortened links into custom shareable bio pages (like <span className="text-indigo-300 font-mono">/bio/your-name</span>) with custom themes and view tracking.
        </p>
        <Button variant="primary" onClick={onLoginPrompt}>
          Sign In to Create Bio Pages
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/40 border border-slate-900 rounded-3xl p-6">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center space-x-2">
            <LayoutGrid className="h-5 w-5 text-indigo-400" />
            <span>Link-in-Bio Pages</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Bundle your Trimly links into sleek public pages shareable on social profiles.
          </p>
        </div>
        <Button variant="primary" onClick={openCreate} className="shrink-0">
          <Plus className="h-4 w-4" />
          <span>New Bio Page</span>
        </Button>
      </div>

      {loading && collections.length === 0 ? (
        <div className="py-16 flex justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500" />
        </div>
      ) : collections.length === 0 ? (
        <div className="bg-slate-900/20 border border-dashed border-slate-800 rounded-3xl p-12 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-300">No bio pages created yet</p>
          <p className="text-xs text-slate-500">
            Click "New Bio Page" above to build your first link collection.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {collections.map((col) => {
            const bioUrl = getBioUrl(col);
            return (
              <div
                key={col.id}
                className="bg-slate-900/35 border border-slate-800/80 rounded-2xl p-5 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-slate-100 truncate">{col.title}</h3>
                      <p className="text-xs text-indigo-400 font-mono truncate">/bio/{col.slug}</p>
                    </div>
                    <span
                      className={`inline-flex items-center space-x-1 text-[9px] font-bold uppercase px-2 py-0.5 rounded-full shrink-0 ${
                        col.isPublic
                          ? "bg-emerald-500/10 text-emerald-400"
                          : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {col.isPublic ? (
                        <>
                          <Globe className="h-2.5 w-2.5" />
                          <span>Public</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-2.5 w-2.5" />
                          <span>Private</span>
                        </>
                      )}
                    </span>
                  </div>

                  {col.bio && (
                    <p className="text-xs text-slate-400 line-clamp-2">{col.bio}</p>
                  )}

                  <div className="flex items-center space-x-4 text-[10px] font-semibold text-slate-500 pt-1">
                    <span>{col.links?.length || 0} links</span>
                    <span className="inline-flex items-center space-x-1">
                      <Eye className="h-3 w-3" />
                      <span>{col.views || 0} views</span>
                    </span>
                    <span className="capitalize">Theme: {col.theme}</span>
                  </div>
                </div>

                <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-800/70">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(bioUrl);
                      showNotification("Bio page URL copied!", "success");
                    }}
                    className="p-2 rounded-xl bg-slate-950/70 border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
                    title="Copy bio link"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <a
                    href={`/bio/${col.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-xl bg-slate-950/70 border border-slate-800 text-slate-400 hover:text-indigo-400 cursor-pointer"
                    title="Open public page"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => openEdit(col)}
                    className="p-2 rounded-xl bg-slate-950/70 border border-slate-800 text-slate-400 hover:text-indigo-400 cursor-pointer"
                    title="Edit"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(col)}
                    className="p-2 rounded-xl bg-slate-950/70 border border-slate-800 text-slate-400 hover:text-rose-400 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editing ? "Edit Bio Page" : "Create Bio Page"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <Alert type="error" onClose={() => setFormError("")}>
              {formError}
            </Alert>
          )}

          <Input
            label="Page Title"
            required
            placeholder="e.g. Alex's Links"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <Input
            label="Public URL Slug"
            required
            placeholder="e.g. alex-dev"
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, ""))}
            helperText={`Shareable URL: ${window.location.origin}/bio/${slug || "your-slug"}`}
          />

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-400 tracking-wider">
              Bio Description
            </label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={280}
              placeholder="A short bio displayed under your page title..."
              className="w-full bg-slate-950/60 border border-slate-800 rounded-xl p-3 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-400 tracking-wider">
              Theme Color
            </span>
            <div className="flex items-center space-x-3">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id)}
                  className={`h-8 w-8 rounded-full ${t.swatch} cursor-pointer transition-transform ${
                    theme === t.id
                      ? "ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-110"
                      : "opacity-75 hover:opacity-100"
                  }`}
                  title={t.label}
                />
              ))}
            </div>
          </div>

          <label className="flex items-center space-x-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="rounded border-slate-700 bg-slate-950 text-indigo-500"
            />
            <span className="text-xs font-semibold text-slate-300">
              Publicly visible (uncheck to hide temporarily)
            </span>
          </label>

          <div className="space-y-2 pt-2 border-t border-slate-800">
            <span className="block text-xs font-semibold text-slate-400 tracking-wider">
              Featured Links ({selectedLinkIds.length} selected)
            </span>
            {userLinks.length === 0 ? (
              <p className="text-xs text-slate-500 italic">
                Create some shortened links first to feature them here.
              </p>
            ) : (
              <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                {userLinks.map((link) => {
                  const checked = selectedLinkIds.includes(String(link.id));
                  return (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => toggleLinkSelection(link.id)}
                      className={`w-full text-left p-2.5 rounded-xl border text-xs flex items-center justify-between transition-all cursor-pointer ${
                        checked
                          ? "bg-indigo-500/15 border-indigo-500/40 text-indigo-100"
                          : "bg-slate-950/50 border-slate-800 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="font-semibold truncate">
                          {link.title || `/${link.shortCode}`}
                        </div>
                        <div className="text-[10px] opacity-70 truncate">/{link.shortCode}</div>
                      </div>
                      {checked && <Check className="h-4 w-4 text-indigo-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex justify-end space-x-2.5 pt-3 border-t border-slate-800">
            <Button variant="secondary" onClick={() => setIsModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {editing ? "Save Changes" : "Create Bio Page"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
