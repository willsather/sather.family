"use client";

import { Upload, UserPlus, X } from "lucide-react";
import { useState } from "react";

import { formatDisplayName } from "@/lib/genealogy";
import type { Person } from "@/lib/types";

interface AddModalProps {
  open: boolean;
  people: Person[];
  onClose: () => void;
  onRefreshArchive: () => Promise<void>;
}

export function AddModal({
  open,
  people,
  onClose,
  onRefreshArchive,
}: AddModalProps) {
  const [mode, setMode] = useState<"person" | "artifact">("person");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // person fields
  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [lastName, setLastName] = useState("");
  const [maidenName, setMaidenName] = useState("");
  const [sex, setSex] = useState<"Male" | "Female" | "Unknown">("Unknown");
  const [birthYear, setBirthYear] = useState("");
  const [birthPlace, setBirthPlace] = useState("");
  const [deathYear, setDeathYear] = useState("");
  const [familySide, setFamilySide] = useState<
    "sather" | "juve" | "sparks" | "koopman" | "rutar" | "shared"
  >("sather");
  const [childOfId, setChildOfId] = useState("");
  const [parentOfId, setParentOfId] = useState("");
  const [spouseId, setSpouseId] = useState("");
  const [story, setStory] = useState("");

  // artifact fields
  const [file, setFile] = useState<File | null>(null);
  const [artTitle, setArtTitle] = useState("");
  const [artType, setArtType] = useState("photo");
  const [artYear, setArtYear] = useState("");
  const [artPlace, setArtPlace] = useState("");
  const [artPersonId, setArtPersonId] = useState("");
  const [artDescription, setArtDescription] = useState("");
  const [artTranscription, setArtTranscription] = useState("");

  if (!open) return null;

  const sortedPeople = [...people].sort((a, b) =>
    formatDisplayName(a).localeCompare(formatDisplayName(b)),
  );

  const handleCreatePerson = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/people", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: firstName.trim(),
          middleName: middleName.trim() || null,
          lastName: lastName.trim(),
          maidenName: maidenName.trim() || null,
          sex,
          isLiving: !deathYear.trim(),
          birthYear: birthYear ? Number.parseInt(birthYear, 10) : null,
          birthPlace: birthPlace.trim() || null,
          deathYear: deathYear ? Number.parseInt(deathYear, 10) : null,
          familySide,
          story: story.trim() || null,
          parentIds: childOfId ? [childOfId] : [],
          childIds: parentOfId ? [parentOfId] : [],
          spouseId: spouseId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to create person");
        return;
      }
      await onRefreshArchive();
      onClose();
    } catch {
      setErrorMsg("Network error while saving person");
    } finally {
      setSaving(false);
    }
  };

  const handleUploadArtifact = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const fd = new FormData();
      if (file) fd.append("file", file);
      fd.append("title", artTitle.trim());
      fd.append("artifactType", artType);
      if (artYear) fd.append("year", artYear);
      if (artPlace) fd.append("place", artPlace);
      if (artDescription) fd.append("description", artDescription);
      if (artTranscription) fd.append("transcription", artTranscription);
      if (artPersonId) fd.append("personIds", artPersonId);

      const res = await fetch("/api/artifacts", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to upload artifact");
        return;
      }
      if (data.warning) {
        setErrorMsg(data.warning);
        return;
      }
      await onRefreshArchive();
      onClose();
    } catch {
      setErrorMsg("Network error while uploading artifact");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Add to family archive"
    >
      <button
        type="button"
        aria-label="Close modal backdrop"
        onClick={onClose}
        className="fixed inset-0 cursor-default touch-none"
      />
      <div className="archival-card relative z-10 max-h-[88dvh] w-full max-w-lg touch-pan-y overflow-y-auto overscroll-contain rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl text-ink">Add to Archive</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add modal"
            className="flex size-8 items-center justify-center rounded-full bg-parchment-200 text-ink-muted hover:text-ink"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-1 rounded-full bg-parchment-200 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("person");
              setErrorMsg(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-full py-1.5 font-medium text-xs ${
              mode === "person"
                ? "bg-white text-ink shadow-sm"
                : "text-ink-muted"
            }`}
          >
            <UserPlus className="size-3.5" />
            Person
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("artifact");
              setErrorMsg(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-full py-1.5 font-medium text-xs ${
              mode === "artifact"
                ? "bg-white text-ink shadow-sm"
                : "text-ink-muted"
            }`}
          >
            <Upload className="size-3.5" />
            Photo / Document
          </button>
        </div>

        {errorMsg && (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-amber-900 text-xs">
            {errorMsg}
          </div>
        )}

        {mode === "person" ? (
          <form onSubmit={handleCreatePerson} className="mt-5 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                placeholder="First name *"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="rounded-xl border border-ink/12 bg-parchment-100 px-3 py-2 text-ink text-xs outline-none focus:border-ink"
              />
              <input
                type="text"
                placeholder="Middle name"
                value={middleName}
                onChange={(e) => setMiddleName(e.target.value)}
                className="rounded-xl border border-ink/12 bg-parchment-100 px-3 py-2 text-ink text-xs outline-none focus:border-ink"
              />
              <input
                type="text"
                required
                placeholder="Last name *"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="rounded-xl border border-ink/12 bg-parchment-100 px-3 py-2 text-ink text-xs outline-none focus:border-ink"
              />
              <input
                type="text"
                placeholder="Maiden name"
                value={maidenName}
                onChange={(e) => setMaidenName(e.target.value)}
                className="rounded-xl border border-ink/12 bg-parchment-100 px-3 py-2 text-ink text-xs outline-none focus:border-ink"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <select
                value={sex}
                onChange={(e) =>
                  setSex(e.target.value as "Male" | "Female" | "Unknown")
                }
                className="rounded-xl border border-ink/12 bg-parchment-100 px-3 py-2 text-ink text-xs"
              >
                <option value="Unknown">Sex</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
              <input
                type="number"
                placeholder="Birth year"
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
                className="rounded-xl border border-ink/12 bg-parchment-100 px-3 py-2 text-ink text-xs outline-none focus:border-ink"
              />
              <input
                type="number"
                placeholder="Death year"
                value={deathYear}
                onChange={(e) => setDeathYear(e.target.value)}
                className="rounded-xl border border-ink/12 bg-parchment-100 px-3 py-2 text-ink text-xs outline-none focus:border-ink"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                placeholder="Birth place (City, State / Country)"
                value={birthPlace}
                onChange={(e) => setBirthPlace(e.target.value)}
                className="rounded-xl border border-ink/12 bg-parchment-100 px-3 py-2 text-ink text-xs outline-none focus:border-ink"
              />
              <select
                value={familySide}
                onChange={(e) =>
                  setFamilySide(
                    e.target.value as
                      | "sather"
                      | "juve"
                      | "sparks"
                      | "koopman"
                      | "rutar"
                      | "shared",
                  )
                }
                className="rounded-xl border border-ink/12 bg-parchment-100 px-3 py-2 text-ink text-xs"
              >
                <option value="sather">Sather &amp; Garden line</option>
                <option value="juve">Juve &amp; Morken line</option>
                <option value="sparks">Sparks line</option>
                <option value="koopman">Koopman &amp; Jasper line</option>
                <option value="rutar">Rutar &amp; Panichi line</option>
              </select>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <select
                value={parentOfId}
                onChange={(e) => setParentOfId(e.target.value)}
                className="rounded-xl border border-ink/12 bg-parchment-100 px-2.5 py-2 text-ink text-xs"
              >
                <option value="">Parent of...</option>
                {sortedPeople.map((p) => (
                  <option key={p.id} value={p.id}>
                    {formatDisplayName(p)}
                  </option>
                ))}
              </select>
              <select
                value={childOfId}
                onChange={(e) => setChildOfId(e.target.value)}
                className="rounded-xl border border-ink/12 bg-parchment-100 px-2.5 py-2 text-ink text-xs"
              >
                <option value="">Child of...</option>
                {sortedPeople.map((p) => (
                  <option key={p.id} value={p.id}>
                    {formatDisplayName(p)}
                  </option>
                ))}
              </select>
              <select
                value={spouseId}
                onChange={(e) => setSpouseId(e.target.value)}
                className="rounded-xl border border-ink/12 bg-parchment-100 px-2.5 py-2 text-ink text-xs"
              >
                <option value="">Spouse of...</option>
                {sortedPeople.map((p) => (
                  <option key={p.id} value={p.id}>
                    {formatDisplayName(p)}
                  </option>
                ))}
              </select>
            </div>

            <textarea
              rows={3}
              placeholder="Biography or family story"
              value={story}
              onChange={(e) => setStory(e.target.value)}
              className="w-full rounded-xl border border-ink/12 bg-parchment-100 px-3 py-2 text-ink text-xs outline-none focus:border-ink"
            />

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-full bg-ink py-2.5 font-medium text-white text-xs disabled:opacity-50"
            >
              {saving ? "Saving..." : "Add person"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleUploadArtifact} className="mt-5 space-y-3">
            <input
              type="text"
              required
              placeholder="Artifact title *"
              value={artTitle}
              onChange={(e) => setArtTitle(e.target.value)}
              className="w-full rounded-xl border border-ink/12 bg-parchment-100 px-3 py-2 text-ink text-xs outline-none focus:border-ink"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={artType}
                onChange={(e) => setArtType(e.target.value)}
                className="rounded-xl border border-ink/12 bg-parchment-100 px-3 py-2 text-ink text-xs"
              >
                <option value="photo">Photograph</option>
                <option value="document">Document</option>
                <option value="obituary">Obituary</option>
                <option value="gravestone">Gravestone</option>
                <option value="marriage_record">Marriage Record</option>
                <option value="ship_manifest">Ship Manifest</option>
                <option value="newspaper">Newspaper</option>
              </select>
              <input
                type="number"
                placeholder="Year"
                value={artYear}
                onChange={(e) => setArtYear(e.target.value)}
                className="rounded-xl border border-ink/12 bg-parchment-100 px-3 py-2 text-ink text-xs outline-none focus:border-ink"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                placeholder="Place"
                value={artPlace}
                onChange={(e) => setArtPlace(e.target.value)}
                className="rounded-xl border border-ink/12 bg-parchment-100 px-3 py-2 text-ink text-xs outline-none focus:border-ink"
              />
              <select
                value={artPersonId}
                onChange={(e) => setArtPersonId(e.target.value)}
                className="rounded-xl border border-ink/12 bg-parchment-100 px-3 py-2 text-ink text-xs"
              >
                <option value="">Link to person...</option>
                {sortedPeople.map((p) => (
                  <option key={p.id} value={p.id}>
                    {formatDisplayName(p)}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="w-full rounded-xl border border-ink/20 border-dashed bg-parchment-100 px-3 py-2.5 text-ink-muted text-xs"
            />
            <textarea
              rows={2}
              placeholder="Caption or description"
              value={artDescription}
              onChange={(e) => setArtDescription(e.target.value)}
              className="w-full rounded-xl border border-ink/12 bg-parchment-100 px-3 py-2 text-ink text-xs outline-none focus:border-ink"
            />
            <textarea
              rows={2}
              placeholder="Parsed text / transcription (optional)"
              value={artTranscription}
              onChange={(e) => setArtTranscription(e.target.value)}
              className="w-full rounded-xl border border-ink/12 bg-parchment-100 px-3 py-2 text-ink text-xs outline-none focus:border-ink"
            />
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-full bg-ink py-2.5 font-medium text-white text-xs disabled:opacity-50"
            >
              {saving ? "Uploading..." : "Upload to Vercel Blob & Save"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
