import React, { useEffect, useState } from 'react';
import { Bookmark, Check, ExternalLink, Play, RefreshCw, Video } from 'lucide-react';
import type {
  ComponentNode,
  RepairVideoResult,
  SavedLibraryItem,
  VehicleConfig,
} from '../types/automotive';

interface RepairVideoSectionProps {
  vehicle: VehicleConfig;
  component: ComponentNode;
  savedItems: SavedLibraryItem[];
  onSaveVideo: (video: RepairVideoResult, component: ComponentNode) => void;
  autoLoad?: boolean;
}

const ThumbnailWithFallback: React.FC<{ src: string; alt: string }> = ({ src, alt }) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#181c25] to-[#0b0d11] flex flex-col items-center justify-center p-3 text-center">
        <Video className="w-6 h-6 text-[#38bdf8] mb-1.5" />
        <span className="text-[11px] text-[#a4acb9] line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover"
    />
  );
};

export const RepairVideoSection: React.FC<RepairVideoSectionProps> = ({
  vehicle,
  component,
  savedItems,
  onSaveVideo,
  autoLoad = false,
}) => {
  const [videos, setVideos] = useState<RepairVideoResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeEmbedId, setActiveEmbedId] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const runSearch = async () => {
    setLoading(true);
    setError(null);
    setHasSearched(true);
    try {
      const res = await fetch('/api/videos/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicle: {
            year: vehicle.year,
            make: vehicle.make,
            model: vehicle.model,
            engineSize: vehicle.engineSize,
            engineCode: vehicle.engineCode,
            transmissionType: vehicle.transmissionType,
          },
          componentName: component.name,
          partCategory: component.partCategory,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          'In-app video lookup requires the Node server backend. Use the direct verified YouTube search link below.',
        );
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Video search request failed.');
      }
      setQueryAndResults(data.query || '', Array.isArray(data.videos) ? data.videos : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to retrieve verified repair videos right now.',
      );
    } finally {
      setLoading(false);
    }
  };

  const setQueryAndResults = (q: string, list: RepairVideoResult[]) => {
    setSearchQuery(q);
    setVideos(list);
    if (list.length > 0 && list[0].embedId) {
      setActiveEmbedId(list[0].embedId);
    } else {
      setActiveEmbedId(null);
    }
  };

  useEffect(() => {
    setVideos([]);
    setError(null);
    setActiveEmbedId(null);
    setHasSearched(false);
    if (autoLoad) {
      void runSearch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehicle.id, component.id, autoLoad]);

  const fallbackYouTubeQueryUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.engineSize} ${component.name} replacement`,
  )}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="font-display text-sm font-semibold text-[#eef1f6]">
            Vehicle-Specific Repair Videos
          </h4>
          <p className="text-xs text-[#a4acb9]">
            Live verified search for {vehicle.year} {vehicle.make} {vehicle.model} ({vehicle.engineCode})
          </p>
        </div>

        <button
          type="button"
          onClick={runSearch}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#2f80ed] hover:bg-[#2563eb] disabled:opacity-60 text-white text-xs font-medium min-h-[40px] whitespace-nowrap shrink-0 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Searching Videos...' : hasSearched ? 'Refresh Videos' : 'Find Repair Videos'}</span>
        </button>
      </div>

      {searchQuery && (
        <p className="text-xs text-[#6e7787] font-mono-tabular">
          Query: {searchQuery}
        </p>
      )}

      {error && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3.5 space-y-2">
          <p className="text-xs font-medium text-amber-300">
            Live Video Search Notice
          </p>
          <p className="text-xs text-[#d4d8e0]">{error}</p>
          <a
            href={fallbackYouTubeQueryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38bdf8] hover:underline"
          >
            <span>Open verified YouTube search for {component.name}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      {activeEmbedId && (
        <div className="rounded-xl overflow-hidden border border-white/10 bg-black aspect-video">
          <iframe
            title={`Repair video player for ${component.name}`}
            src={`https://www.youtube-nocookie.com/embed/${activeEmbedId}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full border-0"
          />
        </div>
      )}

      {!loading && hasSearched && !error && videos.length === 0 && (
        <div className="rounded-lg border border-white/10 bg-[#181c25] p-4 space-y-2">
          <p className="text-xs text-[#d4d8e0]">
            No directly embeddable repair videos were returned for this query. Never guess or fabricate unverified video guides.
          </p>
          <a
            href={fallbackYouTubeQueryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38bdf8] hover:underline"
          >
            <span>Search YouTube directly for {vehicle.year} {vehicle.model} {component.name}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      {videos.length > 0 && (
        <div className="space-y-3">
          {videos.map((video) => {
            const isSaved = savedItems.some(
              (s) => s.itemType === 'video' && s.targetId === video.id,
            );
            const isPlaying = activeEmbedId === video.embedId;
            return (
              <div
                key={video.id}
                className={`rounded-lg border p-3 transition-colors ${
                  isPlaying
                    ? 'border-[#38bdf8]/60 bg-[#181c25]'
                    : 'border-white/10 bg-[#12151c] hover:border-white/20'
                }`}
              >
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative w-full sm:w-40 aspect-video rounded-md overflow-hidden shrink-0 bg-[#0b0d11]">
                    <ThumbnailWithFallback src={video.thumbnailUrl} alt={video.title} />
                  </div>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <h5 className="text-sm font-semibold text-[#eef1f6] line-clamp-2">
                      {video.title}
                    </h5>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#a4acb9]">
                      <span>{video.channelName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{video.duration}</span>
                      <span aria-hidden="true">·</span>
                      <span>{video.skillLevel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#38bdf8]">{video.matchType}</span>
                    </div>
                    {video.vehicleDifferencesNote && (
                      <p className="text-xs text-amber-300/90">
                        Compatibility Note: {video.vehicleDifferencesNote}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {video.embedId && (
                        <button
                          type="button"
                          onClick={() => setActiveEmbedId(video.embedId)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#2f80ed] hover:bg-[#2563eb] text-white text-xs font-medium min-h-[36px]"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>{isPlaying ? 'Playing Above' : 'Watch Guide'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSaveVideo(video, component)}
                        disabled={isSaved}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#181c25] border border-white/10 text-[#d4d8e0] hover:text-white disabled:opacity-70 text-xs font-medium min-h-[36px]"
                      >
                        {isSaved ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Bookmark className="w-3.5 h-3.5" />}
                        <span>{isSaved ? 'Saved' : 'Save Video'}</span>
                      </button>
                      <a
                        href={video.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#a4acb9] hover:text-[#eef1f6] min-h-[36px]"
                      >
                        <span>YouTube</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
