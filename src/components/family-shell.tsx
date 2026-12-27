"use client";

import {
  ChevronDown,
  Layers,
  Maximize2,
  Minimize2,
  Minus,
  Network,
  Plus,
  Search,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { buildArchiveIndex, formatDisplayName } from "@/lib/genealogy";
import type { Artifact, FamilyArchive } from "@/lib/types";

import { AddModal } from "./add-modal";
import { ArtifactLightbox } from "./artifact-lightbox";
import { ArtifactsView } from "./artifacts-view";
import { ChatView } from "./chat-view";
import { FanChart } from "./fan-chart";
import { PedigreeView } from "./pedigree-view";
import { PersonDrawer } from "./person-drawer";
import { PlacesView } from "./places-view";
import { SearchDialog } from "./search-dialog";
import { SummaryView } from "./summary-view";
import { TimelineView } from "./timeline-view";

type ActiveView =
  | "tree"
  | "artifacts"
  | "timeline"
  | "places"
  | "summary"
  | "chat";
type TreeMode = "fan" | "pedigree";
type RootPreset = "sather" | "custom";

const VIEW_ROUTES: ReadonlyArray<readonly [ActiveView, string, string]> = [
  ["tree", "Tree", "/"],
  ["artifacts", "Artifacts", "/artifacts"],
  ["timeline", "Timeline", "/timeline"],
  ["places", "Places", "/places"],
  ["summary", "Summary", "/summary"],
  ["chat", "Ask", "/ask"],
];

function pathnameToView(pathname: string): ActiveView {
  if (pathname.startsWith("/artifacts") || pathname.startsWith("/artifact/")) {
    return "artifacts";
  }
  if (pathname.startsWith("/timeline")) return "timeline";
  if (pathname.startsWith("/places")) return "places";
  if (pathname.startsWith("/summary")) return "summary";
  if (pathname.startsWith("/ask") || pathname.startsWith("/chat"))
    return "chat";
  return "tree";
}

function extractRouteId(pathname: string, prefix: string): string | null {
  if (!pathname.startsWith(prefix)) return null;
  const raw = pathname.slice(prefix.length).split("/")[0];
  return raw ? decodeURIComponent(raw) : null;
}

interface FamilyShellProps {
  initialArchive: FamilyArchive;
}

export function FamilyShell({ initialArchive }: FamilyShellProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const activeView = pathnameToView(pathname);
  const [archive, setArchive] = useState<FamilyArchive>(initialArchive);
  const [artifactsMode, setArtifactsMode] = useState<"gallery" | "index">(
    "gallery",
  );
  const index = useMemo(() => buildArchiveIndex(archive), [archive]);

  const routePersonId = extractRouteId(pathname, "/people/");
  const routeArtifactId = extractRouteId(pathname, "/artifact/");
  const selectedPersonId = searchParams.get("person") ?? routePersonId;
  const selectedArtifactId = searchParams.get("artifact") ?? routeArtifactId;
  const treeColorMode: "lineage" | "confidence" =
    searchParams.get("view") === "verification" ? "confidence" : "lineage";
  const treeMode: TreeMode =
    searchParams.get("chart") === "pedigree" ? "pedigree" : "fan";
  const urlRootId = searchParams.get("root");
  const rootPreset: RootPreset =
    urlRootId && index.byId.has(urlRootId) ? "custom" : "sather";
  const rootId =
    rootPreset === "custom" && urlRootId ? urlRootId : "william-sather";

  const updateUrlParams = useCallback(
    (
      mutator: (params: URLSearchParams) => void,
      options?: { push?: boolean; targetPath?: string },
    ) => {
      const next = new URLSearchParams(searchParams.toString());
      mutator(next);
      const basePath = options?.targetPath ?? pathname;
      const qs = next.toString();
      const href = qs ? `${basePath}?${qs}` : basePath;
      if (options?.push) {
        router.push(href, { scroll: false });
      } else {
        router.replace(href, { scroll: false });
      }
    },
    [pathname, router, searchParams],
  );

  const setSelectedPersonId = useCallback(
    (personId: string | null) => {
      const targetPath = !personId && routePersonId ? "/" : undefined;
      updateUrlParams(
        (params) => {
          if (personId) {
            params.set("person", personId);
          } else {
            params.delete("person");
          }
        },
        { push: true, targetPath },
      );
    },
    [routePersonId, updateUrlParams],
  );

  const setSelectedArtifact = useCallback(
    (artifact: Artifact | null) => {
      const targetPath =
        !artifact && routeArtifactId ? "/artifacts" : undefined;
      updateUrlParams(
        (params) => {
          if (artifact) {
            params.set("artifact", artifact.id);
          } else {
            params.delete("artifact");
          }
        },
        { push: true, targetPath },
      );
    },
    [routeArtifactId, updateUrlParams],
  );

  const handleSelectPersonFromArtifact = useCallback(
    (personId: string) => {
      updateUrlParams(
        (params) => {
          params.delete("artifact");
          params.set("person", personId);
        },
        {
          push: true,
          targetPath: routeArtifactId ? "/artifacts" : undefined,
        },
      );
    },
    [routeArtifactId, updateUrlParams],
  );

  const setTreeColorMode = useCallback(
    (mode: "lineage" | "confidence") => {
      updateUrlParams((params) => {
        if (mode === "confidence") {
          params.set("view", "verification");
        } else {
          params.delete("view");
        }
      });
    },
    [updateUrlParams],
  );

  const setTreeMode = useCallback(
    (mode: TreeMode) => {
      updateUrlParams((params) => {
        if (mode === "pedigree") {
          params.set("chart", "pedigree");
        } else {
          params.delete("chart");
        }
      });
    },
    [updateUrlParams],
  );

  const maxAvailableGenerations = useMemo(() => {
    const depth = (id: string, seen = new Set<string>()): number => {
      if (seen.has(id)) return 0;
      seen.add(id);
      const parents = index.parentsOf.get(id) ?? [];
      if (parents.length === 0) return 0;
      return 1 + Math.max(...parents.map((p) => depth(p.id, new Set(seen))));
    };
    const combinedMax = Math.max(
      depth("william-sather"),
      depth("allison-sather"),
      8,
    );
    return combinedMax;
  }, [index]);

  const [maxGenerations, setMaxGenerations] = useState<number>(
    maxAvailableGenerations,
  );
  const [fanZoom, setFanZoom] = useState<number>(0.48);
  const [searchOpen, setSearchOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [rootMenuOpen, setRootMenuOpen] = useState(false);
  const [genMenuOpen, setGenMenuOpen] = useState(false);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const selectedPerson = selectedPersonId
    ? (index.byId.get(selectedPersonId) ?? null)
    : null;
  const selectedArtifact = useMemo(
    () =>
      selectedArtifactId
        ? (archive.artifacts.find((a) => a.id === selectedArtifactId) ?? null)
        : null,
    [archive.artifacts, selectedArtifactId],
  );
  const anyOverlayOpen = Boolean(selectedArtifact || searchOpen || addOpen);

  useEffect(() => {
    const lock = anyOverlayOpen || Boolean(selectedPerson);
    if (!lock) return;
    const prevHtml = document.documentElement.style.overflow;
    const prevBody = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prevHtml;
      document.body.style.overflow = prevBody;
    };
  }, [anyOverlayOpen, selectedPerson]);

  const refreshArchive = useCallback(async () => {
    const res = await fetch("/api/archive", { cache: "no-store" });
    if (res.ok) {
      const fresh = (await res.json()) as FamilyArchive;
      setArchive(fresh);
    }
  }, []);

  // global keyboard shortcuts (cmd+k for search)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // close dropdown popovers on outside click
  useEffect(() => {
    const close = () => {
      setRootMenuOpen(false);
      setGenMenuOpen(false);
      setModeMenuOpen(false);
    };
    if (rootMenuOpen || genMenuOpen || modeMenuOpen) {
      window.addEventListener("click", close);
      return () => window.removeEventListener("click", close);
    }
  }, [rootMenuOpen, genMenuOpen, modeMenuOpen]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // fullscreen api unavailable in some embedded browsers
    }
  };

  const selectPreset = (preset: RootPreset, customId?: string) => {
    if (preset === "sather") {
      setMaxGenerations(maxAvailableGenerations);
      updateUrlParams((params) => {
        params.delete("root");
      });
    } else if (customId) {
      updateUrlParams((params) => {
        params.set("root", customId);
      });
    }
    setRootMenuOpen(false);
  };

  const handleShowInTree = (personId: string) => {
    const isDefaultCouple =
      personId === "william-sather" || personId === "allison-sather";
    if (isDefaultCouple) {
      setMaxGenerations(maxAvailableGenerations);
    }
    updateUrlParams(
      (params) => {
        params.set("person", personId);
        if (isDefaultCouple) {
          params.delete("root");
        } else {
          params.set("root", personId);
        }
      },
      { push: true, targetPath: "/" },
    );
  };

  const setClampedFanZoom = (val: number) => {
    setFanZoom(Math.min(2.6, Math.max(0.28, Number(val.toFixed(2)))));
  };

  const rootLabel =
    rootPreset === "sather"
      ? "Sather"
      : `${index.byId.get(rootId)?.firstName ?? "Sather"}`;

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-parchment-100">
      {/* MAIN CONTENT VIEW */}
      <main
        className={`h-full w-full ${
          anyOverlayOpen
            ? "pointer-events-none overflow-hidden"
            : selectedPerson
              ? "max-sm:pointer-events-none max-sm:overflow-hidden"
              : ""
        }`}
      >
        {activeView === "tree" &&
          (treeMode === "fan" ? (
            <FanChart
              archive={archive}
              index={index}
              rootId={rootId}
              combinedSpouseId={
                rootPreset === "sather" ? "allison-sather" : null
              }
              maxGenerations={maxGenerations}
              colorMode={treeColorMode}
              selectedPersonId={selectedPersonId}
              zoom={fanZoom}
              onZoomChange={setFanZoom}
              onSelectPerson={setSelectedPersonId}
            />
          ) : (
            <PedigreeView
              index={index}
              rootId={rootId}
              maxGenerations={maxGenerations}
              colorMode={treeColorMode}
              selectedPersonId={selectedPersonId}
              onSelectPerson={setSelectedPersonId}
            />
          ))}

        {activeView === "artifacts" && (
          <ArtifactsView
            artifacts={archive.artifacts}
            peopleById={index.byId}
            mode={artifactsMode}
            onModeChange={setArtifactsMode}
            onSelectArtifact={setSelectedArtifact}
            onSelectPerson={setSelectedPersonId}
          />
        )}

        {activeView === "timeline" && (
          <TimelineView
            archive={archive}
            peopleById={index.byId}
            onSelectPerson={setSelectedPersonId}
          />
        )}

        {activeView === "places" && (
          <PlacesView archive={archive} onSelectPerson={setSelectedPersonId} />
        )}

        {activeView === "summary" && (
          <SummaryView
            archive={archive}
            index={index}
            onSelectPerson={setSelectedPersonId}
            onRefreshArchive={refreshArchive}
          />
        )}

        {activeView === "chat" && (
          <ChatView
            archive={archive}
            index={index}
            onSelectPerson={setSelectedPersonId}
            onSelectArtifact={setSelectedArtifact}
          />
        )}
      </main>

      {/* UNIFIED FLOATING TOP BAR (ZERO OVERLAP ON MOBILE) */}
      {!anyOverlayOpen && (
        <header className="pointer-events-none fixed inset-x-3 top-3 z-30 flex items-center justify-between gap-2 sm:inset-x-4 sm:top-4">
          {/* TOP LEFT: "Sather v" PILL */}
          <div className="pointer-events-auto relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setRootMenuOpen((v) => !v);
              }}
              className="archival-pill flex items-center gap-1.5 rounded-full px-3.5 py-2 text-ink transition-colors hover:bg-white sm:gap-2 sm:px-4"
            >
              <span className="font-serif text-base italic leading-none sm:text-lg">
                {rootLabel}
              </span>
              <ChevronDown className="size-3.5 text-ink-muted" />
            </button>

            {rootMenuOpen && (
              <div
                role="menu"
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setRootMenuOpen(false);
                }}
                className="archival-card absolute top-full left-0 mt-2 w-64 overflow-hidden rounded-2xl p-1.5"
              >
                <div className="px-3 py-1.5 font-medium text-[10px] text-ink-subtle uppercase">
                  Family Tree
                </div>
                <button
                  type="button"
                  onClick={() => selectPreset("sather")}
                  className={`flex w-full flex-col rounded-xl px-3 py-2 text-left transition-colors ${
                    rootPreset === "sather"
                      ? "bg-parchment-200 text-ink"
                      : "hover:bg-parchment-100"
                  }`}
                >
                  <span className="font-serif text-ink text-sm">
                    Sather Family
                  </span>
                  <span className="text-[11px] text-ink-muted">
                    Will &amp; Allison — full combined lineages
                  </span>
                </button>
                <div className="mt-1 border-ink/8 border-t pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPersonId("william-sather");
                      setRootMenuOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-ink-muted text-xs hover:bg-parchment-100 hover:text-ink"
                  >
                    <span>Open Will&apos;s profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPersonId("allison-sather");
                      setRootMenuOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-ink-muted text-xs hover:bg-parchment-100 hover:text-ink"
                  >
                    <span>Open Allison&apos;s profile</span>
                  </button>
                </div>
                {(() => {
                  const focused =
                    rootPreset === "custom" ? index.byId.get(rootId) : null;
                  return focused ? (
                    <div className="mt-1 border-ink/8 border-t px-3 py-2 text-[11px] text-ink-muted">
                      Focused on{" "}
                      <strong className="font-serif text-ink">
                        {formatDisplayName(focused)}
                      </strong>
                    </div>
                  ) : null;
                })()}
              </div>
            )}
          </div>

          {/* TOP CENTER (DESKTOP): CONTEXTUAL ARTIFACTS GALLERY / INDEX SWITCH */}
          {activeView === "artifacts" && (
            <div className="pointer-events-auto hidden md:block">
              <div className="archival-pill flex items-center gap-1 rounded-full p-1">
                {(
                  [
                    ["gallery", "Gallery"],
                    ["index", "Index"],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setArtifactsMode(k)}
                    className={`rounded-full px-4 py-1.5 font-medium text-xs transition-colors ${
                      artifactsMode === k
                        ? "bg-parchment-200 text-ink"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* TOP RIGHT: SEARCH & ADD PILLS */}
          {!selectedPerson ? (
            <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search family archive"
                className="archival-pill flex size-9 items-center justify-center rounded-full font-medium text-ink text-xs transition-colors hover:bg-white sm:size-auto sm:gap-2.5 sm:px-4 sm:py-2"
              >
                <Search className="size-3.5 text-ink-muted" />
                <span className="hidden sm:inline">Search</span>
                <kbd className="hidden rounded bg-parchment-200 px-1.5 py-0.5 font-sans text-[10px] text-ink-muted sm:inline-block">
                  ⌘K
                </kbd>
              </button>
              <button
                type="button"
                onClick={() => setAddOpen(true)}
                aria-label="Add person or upload artifact"
                className="archival-pill flex size-9 items-center justify-center rounded-full text-ink transition-colors hover:bg-white"
              >
                <Plus className="size-4" />
              </button>
            </div>
          ) : (
            <div className="w-9 sm:w-0" />
          )}
        </header>
      )}

      {/* BOTTOM LEFT: PRIMARY 6-TAB NAVIGATION PILL */}
      <nav
        aria-label="Primary archive views"
        className={`fixed bottom-3 left-3 z-30 max-w-[calc(100vw-1.5rem)] sm:bottom-4 sm:left-4 sm:max-w-[calc(100vw-2rem)] ${
          anyOverlayOpen || selectedPerson ? "max-sm:hidden" : ""
        }`}
      >
        <div className="archival-pill no-scrollbar flex items-center gap-0.5 overflow-x-auto rounded-full p-1 sm:gap-1">
          {VIEW_ROUTES.map(([id, label, href]) => (
            <Link
              key={id}
              href={href}
              aria-current={activeView === id ? "page" : undefined}
              className={`shrink-0 rounded-full px-2.5 py-1.5 font-medium text-xs transition-colors sm:px-3.5 ${
                activeView === id
                  ? "bg-parchment-200 text-ink"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              {label}
            </Link>
          ))}
        </div>
      </nav>

      {/* mobile: compact lineage / verification pill */}
      {!selectedPerson && activeView === "tree" && (
        <div className="fixed right-3 bottom-16 z-30 md:hidden">
          <div className="archival-pill flex items-center gap-0.5 rounded-full p-1">
            {(
              [
                ["lineage", "Lineage"],
                ["confidence", "Verification"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                aria-pressed={treeColorMode === k}
                onClick={() => setTreeColorMode(k)}
                className={`rounded-full px-2.5 py-1 font-medium text-[11px] transition-colors ${
                  treeColorMode === k
                    ? "bg-parchment-200 text-ink"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* bottom right: tree controls */}
      {!selectedPerson && activeView === "tree" && (
        <div className="fixed right-4 bottom-4 z-30 hidden items-center gap-2 md:flex">
          {/* lineage / verification toggle */}
          <div className="archival-pill flex items-center gap-0.5 rounded-full p-1">
            {(
              [
                ["lineage", "Lineage"],
                ["confidence", "Verification"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                aria-pressed={treeColorMode === k}
                onClick={() => setTreeColorMode(k)}
                className={`rounded-full px-3 py-1 font-medium text-xs transition-colors ${
                  treeColorMode === k
                    ? "bg-parchment-200 text-ink"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* generations selector */}
          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setGenMenuOpen((v) => !v);
                setModeMenuOpen(false);
              }}
              className="archival-pill flex items-center gap-2 rounded-full px-3.5 py-2 font-medium text-ink text-xs tabular-nums hover:bg-white"
            >
              <Layers className="size-3.5 text-ink-muted" />
              <span>{maxGenerations} generations</span>
              <ChevronDown className="size-3 text-ink-muted" />
            </button>
            {genMenuOpen && (
              <div
                role="menu"
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setGenMenuOpen(false);
                }}
                className="archival-card absolute right-0 bottom-full mb-2 w-40 rounded-2xl p-1.5"
              >
                {Array.from(
                  { length: Math.max(maxAvailableGenerations - 2, 6) },
                  (_, idx) => idx + 3,
                ).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      setMaxGenerations(g);
                      setGenMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-xs tabular-nums ${
                      maxGenerations === g
                        ? "bg-parchment-200 font-medium text-ink"
                        : "text-ink-muted hover:bg-parchment-100 hover:text-ink"
                    }`}
                  >
                    <span>{g} generations</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* chart mode selector */}
          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setModeMenuOpen((v) => !v);
                setGenMenuOpen(false);
              }}
              className="archival-pill flex items-center gap-2 rounded-full px-3.5 py-2 font-medium text-ink text-xs hover:bg-white"
            >
              <Network className="size-3.5 text-ink-muted" />
              <span>{treeMode === "fan" ? "Fan chart" : "Pedigree"}</span>
              <ChevronDown className="size-3 text-ink-muted" />
            </button>
            {modeMenuOpen && (
              <div
                role="menu"
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setModeMenuOpen(false);
                }}
                className="archival-card absolute right-0 bottom-full mb-2 w-40 rounded-2xl p-1.5"
              >
                {(
                  [
                    ["fan", "Fan chart"],
                    ["pedigree", "Pedigree"],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setTreeMode(m);
                      setModeMenuOpen(false);
                    }}
                    className={`block w-full rounded-xl px-3 py-1.5 text-left text-xs ${
                      treeMode === m
                        ? "bg-parchment-200 font-medium text-ink"
                        : "text-ink-muted hover:bg-parchment-100 hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* zoom pill */}
          {treeMode === "fan" && (
            <div className="archival-pill flex items-center gap-1 rounded-full px-2 py-1 text-ink text-xs tabular-nums">
              <button
                type="button"
                onClick={() => setClampedFanZoom(fanZoom - 0.15)}
                aria-label="Zoom out"
                className="flex size-7 items-center justify-center rounded-full text-ink-muted hover:bg-parchment-200 hover:text-ink"
              >
                <Minus className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setClampedFanZoom(0.48)}
                className="min-w-[44px] text-center font-medium"
                title="Reset zoom"
              >
                {Math.round(fanZoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setClampedFanZoom(fanZoom + 0.15)}
                aria-label="Zoom in"
                className="flex size-7 items-center justify-center rounded-full text-ink-muted hover:bg-parchment-200 hover:text-ink"
              >
                <Plus className="size-3.5" />
              </button>
            </div>
          )}

          {/* fullscreen pill */}
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            className="archival-pill flex size-9 items-center justify-center rounded-full text-ink-muted hover:bg-white hover:text-ink"
          >
            {isFullscreen ? (
              <Minimize2 className="size-3.5" />
            ) : (
              <Maximize2 className="size-3.5" />
            )}
          </button>
        </div>
      )}

      {/* PERSON DETAIL FLOATING DRAWER */}
      <PersonDrawer
        archive={archive}
        index={index}
        person={selectedPerson}
        rootId={rootId}
        onClose={() => setSelectedPersonId(null)}
        onSelectPerson={setSelectedPersonId}
        onShowInTree={handleShowInTree}
        onSelectArtifact={setSelectedArtifact}
        onRefreshArchive={refreshArchive}
      />

      {/* ARTIFACT LIGHTBOX WITH PARSED TEXT, TRANSLATION & ANALYSIS */}
      <ArtifactLightbox
        artifact={selectedArtifact}
        peopleById={index.byId}
        onClose={() => setSelectedArtifact(null)}
        onSelectPerson={handleSelectPersonFromArtifact}
        onRefreshArchive={refreshArchive}
      />

      {/* COMMAND PALETTE SEARCH */}
      <SearchDialog
        open={searchOpen}
        archive={archive}
        onClose={() => setSearchOpen(false)}
        onSelectPerson={setSelectedPersonId}
        onSelectArtifact={setSelectedArtifact}
      />

      {/* ADD PERSON / UPLOAD ARTIFACT MODAL */}
      <AddModal
        open={addOpen}
        people={archive.people}
        onClose={() => setAddOpen(false)}
        onRefreshArchive={refreshArchive}
      />
    </div>
  );
}
