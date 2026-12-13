// Dedicated IndexedDB storage service for the Sodium WinUI 3 Photos app.
// Strictly separate from Photos (Legacy) (VOne_Gallery_DB).

export type PhotoMediaType = "image" | "video";
export type PhotoMediaSource = "icloud" | "local" | "imported";

export interface PhotoAdjustments {
  brightness: number; // 50 - 150 (default 100)
  contrast: number; // 50 - 150 (default 100)
  saturate: number; // 0 - 200 (default 100)
  warmth: number; // 0 - 100 (default 0, sepia tint %)
}

export interface PhotoMediaItem {
  id: string;
  title: string;
  type: PhotoMediaType;
  url: string;
  blobData?: Blob | undefined;
  thumbnailUrl?: string | undefined;
  mimeType: string;
  size: number;
  dateAdded: string; // ISO string
  dateLabel: string;
  year: number;
  dimensions: { width: number; height: number };
  aspectRatio: number;
  duration?: number | undefined; // seconds for video
  isFavorite?: boolean | undefined;
  tags?: string[] | undefined;
  description?: string | undefined;
  source: PhotoMediaSource;
  folderId?: string | null | undefined;
  albumIds?: string[] | undefined;
  adjustments?: PhotoAdjustments | undefined;
}

export interface PhotoFolder {
  id: string;
  name: string;
  iconType: "desktop" | "downloads" | "icloud" | "pictures" | "custom";
  dateCreated: string;
}

export interface PhotoAlbum {
  id: string;
  name: string;
  isShared: boolean;
  dateCreated: string;
  description?: string | undefined;
}

const DB_NAME = "Sodium_Photos_DB";
const DB_VERSION = 1;
const MEDIA_STORE = "photos_media";
const FOLDER_STORE = "photos_folders";
const ALBUM_STORE = "photos_albums";
const SEED_FLAG_KEY = "sodium_winui_photos_seeded_v1";

export const DEFAULT_PHOTO_FOLDERS: PhotoFolder[] = [
  {
    id: "folder-desktop",
    name: "Desktop",
    iconType: "desktop",
    dateCreated: "2024-01-10T08:00:00Z",
  },
  {
    id: "folder-downloads",
    name: "Downloads",
    iconType: "downloads",
    dateCreated: "2024-01-10T08:01:00Z",
  },
  {
    id: "folder-icloud",
    name: "iCloud Photos",
    iconType: "icloud",
    dateCreated: "2024-01-10T08:02:00Z",
  },
  {
    id: "folder-pictures",
    name: "Pictures",
    iconType: "pictures",
    dateCreated: "2024-01-10T08:03:00Z",
  },
];

export const DEFAULT_PHOTO_ALBUMS: PhotoAlbum[] = [
  {
    id: "album-landscapes",
    name: "Mountain & Sky Horizons",
    isShared: false,
    dateCreated: "2025-05-12T10:00:00Z",
    description: "Alpine peaks, sunrise flights, and tranquil waters.",
  },
  {
    id: "album-city-lights",
    name: "Twilight & Cityscapes",
    isShared: false,
    dateCreated: "2024-11-04T18:30:00Z",
    description: "Blue hour reflections and architectural landmarks.",
  },
  {
    id: "album-shared-highlights",
    name: "Shared Family & Weekend",
    isShared: true,
    dateCreated: "2025-08-22T09:15:00Z",
    description: "Shared memories synced across devices.",
  },
];

export const DEFAULT_PHOTOS_ITEMS: PhotoMediaItem[] = [
  {
    id: "winui-photo-waves-light",
    title: "Sodium Ocean Horizon Light",
    type: "image",
    url: "/__l5e/assets-v1/a019a795-0bee-4577-9bf5-17b8a18c8165/light_60c42542.jpg",
    thumbnailUrl: "/__l5e/assets-v1/a019a795-0bee-4577-9bf5-17b8a18c8165/light_60c42542.jpg",
    mimeType: "image/jpeg",
    size: 2840000,
    dateAdded: "2026-03-18T10:20:00Z",
    dateLabel: "March 18, 2026",
    year: 2026,
    dimensions: { width: 1920, height: 1080 },
    aspectRatio: 16 / 9,
    isFavorite: true,
    tags: ["Sodium", "Wallpaper", "Ocean", "Blue"],
    description: "Signature Sodium Wave horizon captured in crisp daylight tones.",
    source: "local",
    folderId: "folder-pictures",
    albumIds: ["album-landscapes"],
  },
  {
    id: "winui-photo-waves-dark",
    title: "Sodium Ocean Midnight",
    type: "image",
    url: "/__l5e/assets-v1/6d43bd8b-5d34-4864-98e6-d54db09872d0/dark_0d3ad39a.jpg",
    thumbnailUrl: "/__l5e/assets-v1/6d43bd8b-5d34-4864-98e6-d54db09872d0/dark_0d3ad39a.jpg",
    mimeType: "image/jpeg",
    size: 2950000,
    dateAdded: "2026-03-14T21:10:00Z",
    dateLabel: "March 14, 2026",
    year: 2026,
    dimensions: { width: 1920, height: 1080 },
    aspectRatio: 16 / 9,
    isFavorite: true,
    tags: ["Sodium", "Dark", "Waves", "Minimal"],
    description: "Deep azure sculpted waves in ambient twilight lighting.",
    source: "local",
    folderId: "folder-pictures",
    albumIds: ["album-landscapes"],
  },
  {
    id: "winui-photo-halong-dawn",
    title: "Ha Long Bay Mountain Peaks",
    type: "image",
    url: "https://images.unsplash.com/photo-1528127269322-539801943592?w=1600&auto=format&fit=crop&q=85",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1528127269322-539801943592?w=700&auto=format&fit=crop&q=80",
    mimeType: "image/jpeg",
    size: 3650000,
    dateAdded: "2025-11-24T06:45:00Z",
    dateLabel: "November 24, 2025",
    year: 2025,
    dimensions: { width: 1920, height: 1080 },
    aspectRatio: 16 / 9,
    isFavorite: true,
    tags: ["Vietnam", "Mountains", "Sea", "Travel"],
    description: "Morning mist drifting across emerald coastal limestone spires.",
    source: "icloud",
    folderId: "folder-icloud",
    albumIds: ["album-landscapes", "album-shared-highlights"],
  },
  {
    id: "winui-photo-lavender-flow",
    title: "Atmospheric Violet Silk Study",
    type: "image",
    url: "/__l5e/assets-v1/f32ee5e0-6360-405b-98da-cfaea3b9d78e/01-Purple_DM-4K_b8cfa939.png",
    thumbnailUrl:
      "/__l5e/assets-v1/f32ee5e0-6360-405b-98da-cfaea3b9d78e/01-Purple_DM-4K_b8cfa939.png",
    mimeType: "image/png",
    size: 4120000,
    dateAdded: "2025-09-12T15:30:00Z",
    dateLabel: "September 12, 2025",
    year: 2025,
    dimensions: { width: 1920, height: 1080 },
    aspectRatio: 16 / 9,
    isFavorite: false,
    tags: ["Abstract", "Violet", "Design"],
    description: "Layered translucent ribbon geometry tuned for Mica contrast.",
    source: "local",
    folderId: "folder-desktop",
  },
  {
    id: "winui-video-lagoon-aerial",
    title: "Coastal Cliffs & Ocean Motion (Video)",
    type: "video",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=700&auto=format&fit=crop&q=80",
    mimeType: "video/mp4",
    size: 16800000,
    dateAdded: "2025-06-18T14:20:00Z",
    dateLabel: "June 18, 2025",
    year: 2025,
    dimensions: { width: 1920, height: 1080 },
    aspectRatio: 16 / 9,
    duration: 15,
    isFavorite: true,
    tags: ["Video", "Aerial", "Mountains", "Nature"],
    description: "Smooth aerial reel gliding past alpine valleys and water reflection.",
    source: "icloud",
    folderId: "folder-icloud",
    albumIds: ["album-landscapes"],
  },
  {
    id: "winui-photo-emerald-aurora",
    title: "Emerald Glass Wave Composition",
    type: "image",
    url: "/__l5e/assets-v1/224d0957-f0f5-40cf-a813-d785fee48983/02-Green_Blue_DM-4K_ee0b7443.png",
    thumbnailUrl:
      "/__l5e/assets-v1/224d0957-f0f5-40cf-a813-d785fee48983/02-Green_Blue_DM-4K_ee0b7443.png",
    mimeType: "image/png",
    size: 3890000,
    dateAdded: "2024-11-08T19:00:00Z",
    dateLabel: "November 8, 2024",
    year: 2024,
    dimensions: { width: 1600, height: 1000 },
    aspectRatio: 1.6,
    isFavorite: false,
    tags: ["Emerald", "Glass", "4K"],
    description: "Emerald and teal volumetric bloom lighting study.",
    source: "local",
    folderId: "folder-pictures",
  },
  {
    id: "winui-photo-fuji-sakura",
    title: "Mount Fuji Spring Sakura Mirror",
    type: "image",
    url: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=1600&auto=format&fit=crop&q=85",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=700&auto=format&fit=crop&q=80",
    mimeType: "image/jpeg",
    size: 3420000,
    dateAdded: "2024-04-16T08:15:00Z",
    dateLabel: "April 16, 2024",
    year: 2024,
    dimensions: { width: 1920, height: 1080 },
    aspectRatio: 16 / 9,
    isFavorite: true,
    tags: ["Japan", "Fuji", "Mountains", "Spring"],
    description: "Snow-capped peak rising behind cherry blossom branches at sunrise.",
    source: "icloud",
    folderId: "folder-icloud",
    albumIds: ["album-landscapes"],
  },
  {
    id: "winui-photo-tokyo-neon-portrait",
    title: "Shinjuku Rain Reflections",
    type: "image",
    url: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=1200&auto=format&fit=crop&q=85",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=600&auto=format&fit=crop&q=80",
    mimeType: "image/jpeg",
    size: 2780000,
    dateAdded: "2023-10-09T21:40:00Z",
    dateLabel: "October 9, 2023",
    year: 2023,
    dimensions: { width: 900, height: 1400 },
    aspectRatio: 0.64,
    isFavorite: true,
    tags: ["Tokyo", "Street", "Night", "Rain"],
    description: "Evening street glow captured through rain droplets on urban pavement.",
    source: "icloud",
    folderId: "folder-downloads",
    albumIds: ["album-city-lights"],
  },
  {
    id: "winui-photo-aurora-fjord",
    title: "Arctic Fjord Aurora Night",
    type: "image",
    url: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=1600&auto=format&fit=crop&q=85",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=700&auto=format&fit=crop&q=80",
    mimeType: "image/jpeg",
    size: 3710000,
    dateAdded: "2023-02-19T23:10:00Z",
    dateLabel: "February 19, 2023",
    year: 2023,
    dimensions: { width: 1920, height: 1080 },
    aspectRatio: 16 / 9,
    isFavorite: true,
    tags: ["Aurora", "Night", "Norway", "Sky"],
    description: "Ribboned northern lights sweeping cleanly over still mountain water.",
    source: "local",
    folderId: "folder-pictures",
    albumIds: ["album-landscapes"],
  },
  // Cluster matching June 2022 like the reference layout
  {
    id: "winui-photo-vancouver-skyline",
    title: "Harbor Skyline & Snow Mountains",
    type: "image",
    url: "https://images.unsplash.com/photo-1559511260-66a654ae982a?w=1600&auto=format&fit=crop&q=85",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1559511260-66a654ae982a?w=700&auto=format&fit=crop&q=80",
    mimeType: "image/jpeg",
    size: 3250000,
    dateAdded: "2022-06-28T16:10:00Z",
    dateLabel: "June 28, 2022",
    year: 2022,
    dimensions: { width: 1600, height: 1000 },
    aspectRatio: 1.6,
    isFavorite: false,
    tags: ["Skyline", "Mountains", "City", "Daylight"],
    description: "Crisp afternoon vista over downtown towers toward snow-dusted ridges.",
    source: "local",
    folderId: "folder-pictures",
    albumIds: ["album-city-lights"],
  },
  {
    id: "winui-photo-sky-swing-blue",
    title: "Starflyer Against Cobalt Sky",
    type: "image",
    url: "https://images.unsplash.com/photo-1513889961551-628c1e5e2ee9?w=1600&auto=format&fit=crop&q=85",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1513889961551-628c1e5e2ee9?w=700&auto=format&fit=crop&q=80",
    mimeType: "image/jpeg",
    size: 2940000,
    dateAdded: "2022-06-25T15:05:00Z",
    dateLabel: "June 25, 2022",
    year: 2022,
    dimensions: { width: 1600, height: 980 },
    aspectRatio: 1.63,
    isFavorite: false,
    tags: ["Sky", "Fair", "Summer", "Blue"],
    description: "Looking straight up toward summer fairground swings against clear sky.",
    source: "local",
    folderId: "folder-desktop",
    albumIds: ["album-shared-highlights"],
  },
  {
    id: "winui-video-wing-clouds",
    title: "Wing View Over Pastel Clouds (Video)",
    type: "video",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1506012787146-f92b2d7d6d96?w=700&auto=format&fit=crop&q=80",
    mimeType: "video/mp4",
    size: 14500000,
    dateAdded: "2022-06-23T18:45:00Z",
    dateLabel: "June 23, 2022",
    year: 2022,
    dimensions: { width: 1600, height: 1000 },
    aspectRatio: 1.6,
    duration: 15,
    isFavorite: true,
    tags: ["Flight", "Clouds", "Sunset", "Video"],
    description: "Warm sunset flight video climbing above textured pink cotton clouds.",
    source: "icloud",
    folderId: "folder-icloud",
    albumIds: ["album-shared-highlights"],
  },
  {
    id: "winui-photo-milkyway-vertical",
    title: "Milky Way Deep Sky Vertical",
    type: "image",
    url: "https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1000&auto=format&fit=crop&q=85",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1519681393784-d120267933ba?w=500&auto=format&fit=crop&q=80",
    mimeType: "image/jpeg",
    size: 2180000,
    dateAdded: "2022-06-21T23:50:00Z",
    dateLabel: "June 21, 2022",
    year: 2022,
    dimensions: { width: 800, height: 1400 },
    aspectRatio: 0.58,
    isFavorite: true,
    tags: ["Stars", "Milky Way", "Night"],
    description: "Long exposure starry ridge under a crystal-clear summer night sky.",
    source: "local",
    folderId: "folder-downloads",
    albumIds: ["album-landscapes"],
  },
  {
    id: "winui-video-bridge-canyon",
    title: "Emerald Canyon Bridge Stream (Video)",
    type: "video",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?w=600&auto=format&fit=crop&q=80",
    mimeType: "video/mp4",
    size: 12900000,
    dateAdded: "2022-06-20T12:15:00Z",
    dateLabel: "June 20, 2022",
    year: 2022,
    dimensions: { width: 840, height: 1400 },
    aspectRatio: 0.6,
    duration: 28,
    isFavorite: false,
    tags: ["Forest", "River", "Bridge", "Video"],
    description: "Sunlight filtering down between tall evergreens over glacier water.",
    source: "icloud",
    folderId: "folder-icloud",
  },
  {
    id: "winui-photo-bluehour-station",
    title: "Blue Hour Boulevard & Lanterns",
    type: "image",
    url: "https://images.unsplash.com/photo-1514565131-fce0801e5785?w=1600&auto=format&fit=crop&q=85",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1514565131-fce0801e5785?w=700&auto=format&fit=crop&q=80",
    mimeType: "image/jpeg",
    size: 3040000,
    dateAdded: "2022-06-18T20:20:00Z",
    dateLabel: "June 18, 2022",
    year: 2022,
    dimensions: { width: 1600, height: 1000 },
    aspectRatio: 1.6,
    isFavorite: false,
    tags: ["City", "Blue Hour", "Street"],
    description: "Warm street lamps balancing deep cobalt dusk sky after sunset.",
    source: "icloud",
    folderId: "folder-icloud",
    albumIds: ["album-city-lights"],
  },
  {
    id: "winui-photo-golden-lake-sunset",
    title: "Skyline Reflection at Sunset",
    type: "image",
    url: "https://images.unsplash.com/photo-1501594907352-04cda38ebc29?w=1200&auto=format&fit=crop&q=85",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1501594907352-04cda38ebc29?w=600&auto=format&fit=crop&q=80",
    mimeType: "image/jpeg",
    size: 2560000,
    dateAdded: "2022-06-17T19:55:00Z",
    dateLabel: "June 17, 2022",
    year: 2022,
    dimensions: { width: 960, height: 1200 },
    aspectRatio: 0.8,
    isFavorite: false,
    tags: ["Sunset", "Water", "Bridge"],
    description: "Warm evening horizon glowing gently behind silhouette towers.",
    source: "icloud",
    folderId: "folder-icloud",
    albumIds: ["album-city-lights"],
  },
  {
    id: "winui-photo-tuscany-olive-hills",
    title: "Rolling Olive Grove Hills",
    type: "image",
    url: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1600&auto=format&fit=crop&q=85",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=700&auto=format&fit=crop&q=80",
    mimeType: "image/jpeg",
    size: 3390000,
    dateAdded: "2022-06-15T14:40:00Z",
    dateLabel: "June 15, 2022",
    year: 2022,
    dimensions: { width: 1600, height: 1060 },
    aspectRatio: 1.5,
    isFavorite: false,
    tags: ["Hills", "Meadow", "Summer"],
    description: "Sun-drenched countryside ridges dotted with wild green meadows.",
    source: "local",
    folderId: "folder-pictures",
    albumIds: ["album-landscapes"],
  },
  {
    id: "winui-photo-desert-wing-shadow",
    title: "Desert Floor Wing Shadow",
    type: "image",
    url: "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?w=1200&auto=format&fit=crop&q=85",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?w=600&auto=format&fit=crop&q=80",
    mimeType: "image/jpeg",
    size: 2290000,
    dateAdded: "2022-06-14T16:10:00Z",
    dateLabel: "June 14, 2022",
    year: 2022,
    dimensions: { width: 960, height: 1200 },
    aspectRatio: 0.8,
    isFavorite: false,
    tags: ["Desert", "Minimal", "Travel"],
    description: "Crisp golden sand dunes beneath an endless cobalt afternoon sky.",
    source: "icloud",
    folderId: "folder-icloud",
  },
  {
    id: "winui-photo-moraine-lake-video",
    title: "Alpine Turquoise Lake Breeze (Video)",
    type: "video",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=700&auto=format&fit=crop&q=80",
    mimeType: "video/mp4",
    size: 19400000,
    dateAdded: "2022-06-13T11:30:00Z",
    dateLabel: "June 13, 2022",
    year: 2022,
    dimensions: { width: 1600, height: 1000 },
    aspectRatio: 1.6,
    duration: 15,
    isFavorite: true,
    tags: ["Lake", "Mountains", "Video", "Turquoise"],
    description: "Glacial turquoise water lapping beneath towering granite peaks.",
    source: "local",
    folderId: "folder-pictures",
    albumIds: ["album-landscapes", "album-shared-highlights"],
  },
  {
    id: "winui-photo-harbor-sails-night",
    title: "Waterfront Sails & Dramatic Clouds",
    type: "image",
    url: "https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=1600&auto=format&fit=crop&q=85",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=700&auto=format&fit=crop&q=80",
    mimeType: "image/jpeg",
    size: 3120000,
    dateAdded: "2022-06-12T20:40:00Z",
    dateLabel: "June 12, 2022",
    year: 2022,
    dimensions: { width: 1700, height: 1000 },
    aspectRatio: 1.7,
    isFavorite: true,
    tags: ["Harbor", "Twilight", "Clouds"],
    description: "Glowing convention sails reflected calmly along twilight harbor water.",
    source: "icloud",
    folderId: "folder-icloud",
    albumIds: ["album-city-lights"],
  },
  {
    id: "winui-photo-caramel-puppy",
    title: "Curly Caramel Puppy by Window",
    type: "image",
    url: "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?w=1200&auto=format&fit=crop&q=85",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?w=600&auto=format&fit=crop&q=80",
    mimeType: "image/jpeg",
    size: 1840000,
    dateAdded: "2022-06-12T09:15:00Z",
    dateLabel: "June 12, 2022",
    year: 2022,
    dimensions: { width: 1000, height: 1200 },
    aspectRatio: 0.83,
    isFavorite: true,
    tags: ["Puppy", "Pets", "Portrait"],
    description: "Friendly curly puppy sitting in soft morning window light.",
    source: "icloud",
    folderId: "folder-icloud",
    albumIds: ["album-shared-highlights"],
  },
  {
    id: "winui-photo-fire-bloom-2021",
    title: "Warm Coral & Amber Horizon",
    type: "image",
    url: "/__l5e/assets-v1/2c108608-55cb-41a9-a59b-78aae9df8baa/04-Pink_Orange_LM-4K_2ba4977f.png",
    thumbnailUrl:
      "/__l5e/assets-v1/2c108608-55cb-41a9-a59b-78aae9df8baa/04-Pink_Orange_LM-4K_2ba4977f.png",
    mimeType: "image/png",
    size: 3560000,
    dateAdded: "2021-09-08T17:15:00Z",
    dateLabel: "September 8, 2021",
    year: 2021,
    dimensions: { width: 1920, height: 1080 },
    aspectRatio: 16 / 9,
    isFavorite: false,
    tags: ["Coral", "Sunset", "Abstract"],
    description: "Warm sunset gradient layers blending peach and amber glow.",
    source: "local",
    folderId: "folder-pictures",
  },
  {
    id: "winui-photo-fluent-home-2020",
    title: "Nebula & Scenic Home Preview",
    type: "image",
    url: "/home-fluent.jpg",
    thumbnailUrl: "/home-fluent.jpg",
    mimeType: "image/jpeg",
    size: 1920000,
    dateAdded: "2020-11-12T13:00:00Z",
    dateLabel: "November 12, 2020",
    year: 2020,
    dimensions: { width: 1600, height: 1000 },
    aspectRatio: 1.6,
    isFavorite: false,
    tags: ["Sodium", "Home", "Fluent"],
    description: "Classic Sodium backdrop preserved in local desktop archive.",
    source: "local",
    folderId: "folder-desktop",
  },
];

export function formatPhotoDateLabel(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function formatVideoDuration(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function formatStorageBytes(bytes: number): string {
  if (bytes <= 0) return "0 MB";
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) return `${gb.toFixed(2)} GB`;
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  const kb = bytes / 1024;
  return `${Math.max(1, Math.round(kb))} KB`;
}

export async function readPhotoFileMetadata(
  file: File,
): Promise<{ width: number; height: number; duration?: number; thumbnailUrl?: string }> {
  if (file.type.startsWith("image/")) {
    return new Promise((resolve) => {
      const img = new Image();
      const objUrl = URL.createObjectURL(file);
      img.onload = () => {
        const width = img.naturalWidth || 1200;
        const height = img.naturalHeight || 900;
        URL.revokeObjectURL(objUrl);
        resolve({ width, height });
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve({ width: 1200, height: 900 });
      };
      img.src = objUrl;
    });
  }

  if (file.type.startsWith("video/")) {
    return new Promise((resolve) => {
      const video = document.createElement("video");
      const objUrl = URL.createObjectURL(file);
      let settled = false;
      const finish = (result: {
        width: number;
        height: number;
        duration?: number;
        thumbnailUrl?: string;
      }) => {
        if (settled) return;
        settled = true;
        URL.revokeObjectURL(objUrl);
        resolve(result);
      };

      video.preload = "metadata";
      video.muted = true;
      video.playsInline = true;

      video.onloadedmetadata = () => {
        const width = video.videoWidth || 1280;
        const height = video.videoHeight || 720;
        const duration = Number.isFinite(video.duration) ? Math.round(video.duration) : 0;

        // Seek briefly to capture a crisp poster thumbnail
        const targetTime = duration > 1 ? Math.min(1, duration * 0.2) : 0;
        video.currentTime = targetTime;

        const captureFrame = () => {
          try {
            const maxDim = 480;
            const scale = Math.min(1, maxDim / Math.max(width, height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(160, Math.round(width * scale));
            canvas.height = Math.max(90, Math.round(height * scale));
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const thumb = canvas.toDataURL("image/jpeg", 0.78);
              finish({ width, height, duration, thumbnailUrl: thumb });
              return;
            }
          } catch {
            // Fallback without thumbnail
          }
          finish({ width, height, duration });
        };

        video.onseeked = captureFrame;
        setTimeout(() => {
          finish({ width, height, duration });
        }, 1200);
      };

      video.onerror = () => {
        finish({ width: 1280, height: 720, duration: 0 });
      };

      video.src = objUrl;
    });
  }

  return { width: 1200, height: 900 };
}

class PhotosDatabase {
  private dbPromise: Promise<IDBDatabase> | null = null;
  private listeners: Set<() => void> = new Set();
  private blobUrlCache: Map<string, string> = new Map();

  private openDB(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(MEDIA_STORE)) {
          const store = db.createObjectStore(MEDIA_STORE, { keyPath: "id" });
          store.createIndex("dateAdded", "dateAdded", { unique: false });
          store.createIndex("type", "type", { unique: false });
          store.createIndex("isFavorite", "isFavorite", { unique: false });
        }
        if (!db.objectStoreNames.contains(FOLDER_STORE)) {
          db.createObjectStore(FOLDER_STORE, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(ALBUM_STORE)) {
          db.createObjectStore(ALBUM_STORE, { keyPath: "id" });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    return this.dbPromise;
  }

  public subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  private notify(): void {
    this.listeners.forEach((cb) => {
      try {
        cb();
      } catch (err) {
        console.error(err);
      }
    });
  }

  private hydrateItemUrl(item: PhotoMediaItem): PhotoMediaItem {
    if (item.blobData instanceof Blob) {
      let cached = this.blobUrlCache.get(item.id);
      if (!cached) {
        cached = URL.createObjectURL(item.blobData);
        this.blobUrlCache.set(item.id, cached);
      }
      return {
        ...item,
        url: cached,
        thumbnailUrl: item.type === "image" ? cached : item.thumbnailUrl,
      };
    }
    return item;
  }

  public async ensureSeeded(): Promise<void> {
    try {
      const db = await this.openDB();
      const txCheck = db.transaction([MEDIA_STORE, FOLDER_STORE, ALBUM_STORE], "readonly");
      const mediaReq = txCheck.objectStore(MEDIA_STORE).count();
      const folderReq = txCheck.objectStore(FOLDER_STORE).count();
      const albumReq = txCheck.objectStore(ALBUM_STORE).count();

      const [mediaCount, folderCount, albumCount] = await Promise.all([
        new Promise<number>((res) => {
          mediaReq.onsuccess = () => res(mediaReq.result || 0);
          mediaReq.onerror = () => res(0);
        }),
        new Promise<number>((res) => {
          folderReq.onsuccess = () => res(folderReq.result || 0);
          folderReq.onerror = () => res(0);
        }),
        new Promise<number>((res) => {
          albumReq.onsuccess = () => res(albumReq.result || 0);
          albumReq.onerror = () => res(0);
        }),
      ]);

      const alreadySeeded = localStorage.getItem(SEED_FLAG_KEY) === "true";

      if (folderCount === 0 || albumCount === 0 || (!alreadySeeded && mediaCount === 0)) {
        const txWrite = db.transaction([MEDIA_STORE, FOLDER_STORE, ALBUM_STORE], "readwrite");
        if (folderCount === 0) {
          for (const f of DEFAULT_PHOTO_FOLDERS) txWrite.objectStore(FOLDER_STORE).put(f);
        }
        if (albumCount === 0) {
          for (const a of DEFAULT_PHOTO_ALBUMS) txWrite.objectStore(ALBUM_STORE).put(a);
        }
        if (!alreadySeeded && mediaCount === 0) {
          for (const item of DEFAULT_PHOTOS_ITEMS) txWrite.objectStore(MEDIA_STORE).put(item);
          localStorage.setItem(SEED_FLAG_KEY, "true");
        }
        await new Promise<void>((res, rej) => {
          txWrite.oncomplete = () => res();
          txWrite.onerror = () => rej(txWrite.error);
        });
      }

      // Migrate away any legacy OneDrive folders/sources stored in previously seeded DBs
      if (localStorage.getItem("sodium_winui_photos_no_onedrive_v1") !== "true") {
        const txMigrate = db.transaction([MEDIA_STORE, FOLDER_STORE], "readwrite");
        const folderStore = txMigrate.objectStore(FOLDER_STORE);
        const mediaStore = txMigrate.objectStore(MEDIA_STORE);

        folderStore.delete("folder-onedrive-pictures");
        const picturesFolder = DEFAULT_PHOTO_FOLDERS.find((f) => f.id === "folder-pictures");
        if (picturesFolder) {
          const checkPicReq = folderStore.get("folder-pictures");
          checkPicReq.onsuccess = () => {
            if (!checkPicReq.result) {
              folderStore.put(picturesFolder);
            }
          };
        }

        const allMediaReq = mediaStore.getAll();
        allMediaReq.onsuccess = () => {
          const entries = (allMediaReq.result as PhotoMediaItem[]) || [];
          for (const entry of entries) {
            let changed = false;
            const next = { ...entry };
            if (next.folderId === "folder-onedrive-pictures") {
              next.folderId = "folder-pictures";
              changed = true;
            }
            if ((next.source as string) === "onedrive") {
              next.source = "local";
              changed = true;
            }
            if (changed) {
              mediaStore.put(next);
            }
          }
        };

        await new Promise<void>((res, rej) => {
          txMigrate.oncomplete = () => res();
          txMigrate.onerror = () => rej(txMigrate.error);
        });
        localStorage.setItem("sodium_winui_photos_no_onedrive_v1", "true");
      }
    } catch (err) {
      console.warn("Failed ensuring Photos seed data:", err);
    }
  }

  public async getAll(): Promise<PhotoMediaItem[]> {
    try {
      await this.ensureSeeded();
      const db = await this.openDB();
      const tx = db.transaction(MEDIA_STORE, "readonly");
      const req = tx.objectStore(MEDIA_STORE).getAll();
      const raw: PhotoMediaItem[] = await new Promise((res, rej) => {
        req.onsuccess = () => res((req.result as PhotoMediaItem[]) || []);
        req.onerror = () => rej(req.error);
      });
      return raw
        .map((item) => this.hydrateItemUrl(item))
        .sort((a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime());
    } catch (err) {
      console.warn("Photos DB read failed:", err);
      return [...DEFAULT_PHOTOS_ITEMS];
    }
  }

  public async getFolders(): Promise<PhotoFolder[]> {
    try {
      await this.ensureSeeded();
      const db = await this.openDB();
      const tx = db.transaction(FOLDER_STORE, "readonly");
      const req = tx.objectStore(FOLDER_STORE).getAll();
      const folders: PhotoFolder[] = await new Promise((res, rej) => {
        req.onsuccess = () => res((req.result as PhotoFolder[]) || []);
        req.onerror = () => rej(req.error);
      });
      return folders.sort((a, b) => a.name.localeCompare(b.name));
    } catch {
      return [...DEFAULT_PHOTO_FOLDERS];
    }
  }

  public async getAlbums(): Promise<PhotoAlbum[]> {
    try {
      await this.ensureSeeded();
      const db = await this.openDB();
      const tx = db.transaction(ALBUM_STORE, "readonly");
      const req = tx.objectStore(ALBUM_STORE).getAll();
      const albums: PhotoAlbum[] = await new Promise((res, rej) => {
        req.onsuccess = () => res((req.result as PhotoAlbum[]) || []);
        req.onerror = () => rej(req.error);
      });
      return albums.sort((a, b) => a.name.localeCompare(b.name));
    } catch {
      return [...DEFAULT_PHOTO_ALBUMS];
    }
  }

  public async add(item: PhotoMediaItem): Promise<void> {
    const db = await this.openDB();
    const tx = db.transaction(MEDIA_STORE, "readwrite");
    tx.objectStore(MEDIA_STORE).put(item);
    await new Promise<void>((res, rej) => {
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
    localStorage.setItem(SEED_FLAG_KEY, "true");
    this.notify();
  }

  public async importFiles(
    files: File[],
    options?: { folderId?: string | null; albumId?: string | null },
  ): Promise<PhotoMediaItem[]> {
    const validFiles = files.filter(
      (f) => f.type.startsWith("image/") || f.type.startsWith("video/"),
    );
    const created: PhotoMediaItem[] = [];

    for (const file of validFiles) {
      const isVideo = file.type.startsWith("video/");
      const meta = await readPhotoFileMetadata(file);
      const now = new Date(file.lastModified || Date.now());
      const id = `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const blobUrl = URL.createObjectURL(file);
      this.blobUrlCache.set(id, blobUrl);

      const cleanTitle = file.name.replace(/\.[^/.]+$/, "") || file.name;
      const item: PhotoMediaItem = {
        id,
        title: cleanTitle,
        type: isVideo ? "video" : "image",
        url: blobUrl,
        blobData: file,
        thumbnailUrl: isVideo ? meta.thumbnailUrl : blobUrl,
        mimeType: file.type || (isVideo ? "video/mp4" : "image/jpeg"),
        size: file.size || 0,
        dateAdded: now.toISOString(),
        dateLabel: formatPhotoDateLabel(now),
        year: now.getFullYear(),
        dimensions: { width: meta.width, height: meta.height },
        aspectRatio: meta.height > 0 ? meta.width / meta.height : 1.5,
        duration: meta.duration,
        isFavorite: false,
        tags: [isVideo ? "Video" : "Photo", "Imported"],
        description: `Imported ${file.name} (${meta.width}x${meta.height})`,
        source: "imported",
        folderId: options?.folderId ?? "folder-pictures",
        albumIds: options?.albumId ? [options.albumId] : [],
      };
      await this.add(item);
      created.push(item);
    }

    return created;
  }

  private async patchItems(ids: string[], patch: (item: PhotoMediaItem) => void): Promise<void> {
    const db = await this.openDB();
    const tx = db.transaction(MEDIA_STORE, "readwrite");
    const store = tx.objectStore(MEDIA_STORE);
    for (const id of ids) {
      const req = store.get(id);
      req.onsuccess = () => {
        const item = req.result as PhotoMediaItem | undefined;
        if (item) {
          patch(item);
          store.put(item);
        }
      };
    }
    await new Promise<void>((res, rej) => {
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
    this.notify();
  }

  public async toggleFavorite(id: string): Promise<boolean> {
    let nextState = false;
    await this.patchItems([id], (item) => {
      item.isFavorite = !item.isFavorite;
      nextState = item.isFavorite;
    });
    return nextState;
  }

  public async setFavorites(ids: string[], favorite: boolean): Promise<void> {
    await this.patchItems(ids, (item) => {
      item.isFavorite = favorite;
    });
  }

  public async updateItemDetails(
    id: string,
    updates: Partial<Pick<PhotoMediaItem, "title" | "description" | "tags" | "adjustments">>,
  ): Promise<void> {
    await this.patchItems([id], (item) => {
      if (updates.title !== undefined) item.title = updates.title;
      if (updates.description !== undefined) item.description = updates.description;
      if (updates.tags !== undefined) item.tags = updates.tags;
      if (updates.adjustments !== undefined) item.adjustments = updates.adjustments;
    });
  }

  public async moveToFolder(ids: string[], folderId: string | null): Promise<void> {
    await this.patchItems(ids, (item) => {
      item.folderId = folderId;
    });
  }

  public async addToAlbum(ids: string[], albumId: string): Promise<void> {
    await this.patchItems(ids, (item) => {
      const existing = Array.isArray(item.albumIds) ? item.albumIds : [];
      if (!existing.includes(albumId)) {
        item.albumIds = [...existing, albumId];
      }
    });
  }

  public async removeFromAlbum(ids: string[], albumId: string): Promise<void> {
    await this.patchItems(ids, (item) => {
      const existing = Array.isArray(item.albumIds) ? item.albumIds : [];
      item.albumIds = existing.filter((aid) => aid !== albumId);
    });
  }

  public async deleteMany(ids: string[]): Promise<void> {
    const db = await this.openDB();
    const tx = db.transaction(MEDIA_STORE, "readwrite");
    const store = tx.objectStore(MEDIA_STORE);
    for (const id of ids) {
      store.delete(id);
      const cachedUrl = this.blobUrlCache.get(id);
      if (cachedUrl) {
        URL.revokeObjectURL(cachedUrl);
        this.blobUrlCache.delete(id);
      }
    }
    await new Promise<void>((res, rej) => {
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
    localStorage.setItem(SEED_FLAG_KEY, "true");
    this.notify();
  }

  public async createFolder(name: string): Promise<PhotoFolder> {
    const folder: PhotoFolder = {
      id: `folder-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim(),
      iconType: "custom",
      dateCreated: new Date().toISOString(),
    };
    const db = await this.openDB();
    const tx = db.transaction(FOLDER_STORE, "readwrite");
    tx.objectStore(FOLDER_STORE).put(folder);
    await new Promise<void>((res, rej) => {
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
    this.notify();
    return folder;
  }

  public async renameFolder(id: string, name: string): Promise<void> {
    const db = await this.openDB();
    const tx = db.transaction(FOLDER_STORE, "readwrite");
    const store = tx.objectStore(FOLDER_STORE);
    const req = store.get(id);
    req.onsuccess = () => {
      if (req.result) {
        store.put({ ...(req.result as PhotoFolder), name: name.trim() });
      }
    };
    await new Promise<void>((res, rej) => {
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
    this.notify();
  }

  public async deleteFolder(id: string): Promise<void> {
    const items = await this.getAll();
    const affected = items.filter((it) => it.folderId === id).map((it) => it.id);
    if (affected.length > 0) {
      await this.moveToFolder(affected, null);
    }
    const db = await this.openDB();
    const tx = db.transaction(FOLDER_STORE, "readwrite");
    tx.objectStore(FOLDER_STORE).delete(id);
    await new Promise<void>((res, rej) => {
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
    this.notify();
  }

  public async createAlbum(name: string, isShared = false): Promise<PhotoAlbum> {
    const album: PhotoAlbum = {
      id: `album-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim(),
      isShared,
      dateCreated: new Date().toISOString(),
    };
    const db = await this.openDB();
    const tx = db.transaction(ALBUM_STORE, "readwrite");
    tx.objectStore(ALBUM_STORE).put(album);
    await new Promise<void>((res, rej) => {
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
    this.notify();
    return album;
  }

  public async renameAlbum(id: string, name: string): Promise<void> {
    const db = await this.openDB();
    const tx = db.transaction(ALBUM_STORE, "readwrite");
    const store = tx.objectStore(ALBUM_STORE);
    const req = store.get(id);
    req.onsuccess = () => {
      if (req.result) {
        store.put({ ...(req.result as PhotoAlbum), name: name.trim() });
      }
    };
    await new Promise<void>((res, rej) => {
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
    this.notify();
  }

  public async deleteAlbum(id: string): Promise<void> {
    const items = await this.getAll();
    const affected = items
      .filter((it) => Array.isArray(it.albumIds) && it.albumIds.includes(id))
      .map((it) => it.id);
    if (affected.length > 0) {
      await this.removeFromAlbum(affected, id);
    }
    const db = await this.openDB();
    const tx = db.transaction(ALBUM_STORE, "readwrite");
    tx.objectStore(ALBUM_STORE).delete(id);
    await new Promise<void>((res, rej) => {
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
    this.notify();
  }

  public async restoreSamples(): Promise<void> {
    const db = await this.openDB();
    const tx = db.transaction([MEDIA_STORE, FOLDER_STORE, ALBUM_STORE], "readwrite");
    const mediaStore = tx.objectStore(MEDIA_STORE);
    const folderStore = tx.objectStore(FOLDER_STORE);
    const albumStore = tx.objectStore(ALBUM_STORE);
    for (const f of DEFAULT_PHOTO_FOLDERS) folderStore.put(f);
    for (const a of DEFAULT_PHOTO_ALBUMS) albumStore.put(a);
    for (const item of DEFAULT_PHOTOS_ITEMS) mediaStore.put(item);
    await new Promise<void>((res, rej) => {
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
    localStorage.setItem(SEED_FLAG_KEY, "true");
    this.notify();
  }

  public async clearAll(): Promise<void> {
    const db = await this.openDB();
    const tx = db.transaction(MEDIA_STORE, "readwrite");
    tx.objectStore(MEDIA_STORE).clear();
    await new Promise<void>((res, rej) => {
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
    for (const url of this.blobUrlCache.values()) {
      URL.revokeObjectURL(url);
    }
    this.blobUrlCache.clear();
    localStorage.setItem(SEED_FLAG_KEY, "true");
    this.notify();
  }
}

export const photosDB = new PhotosDatabase();
