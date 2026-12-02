import { canViewVisibility, filterByPrivacyCurtain } from "@/modules/auth/privacy";
import type { BucketCategory, BucketItem } from "@/modules/bucket-map/types";
import type { GiftIdea, GiftStatus } from "@/modules/gifts/types";
import type {
  HerCareCycle,
  HerProfileCategory,
  HerProfileItem,
} from "@/modules/her-profile/types";
import { getTodayIsoVietnam } from "@/modules/journey/counters";
import type {
  Chapter,
  ChapterStage,
  CoupleSettings,
  Milestone,
} from "@/modules/journey/types";
import type { LetterItem } from "@/modules/letters/types";
import type { MemoryMood, MemoryWithMedia } from "@/modules/memories/types";
import type { BuildArchiveBundleInput, CoupleArchiveBundle } from "./types";

const DEFAULT_SPACE_TITLE = "Hành Trình Của Chúng Mình";

const CHAPTER_STAGE_LABELS: Record<ChapterStage, string> = {
  getting_to_know: "Mới quen",
  dating: "Đang yêu",
  engaged: "Đính hôn",
  married: "Về chung nhà",
  custom: "Chương riêng",
};

const MOOD_LABELS: Record<MemoryMood, string> = {
  happy: "Vui vẻ",
  romantic: "Lãng mạn",
  cozy: "Ấm áp",
  emotional: "Xúc động",
  funny: "Hài hước",
};

const HER_PROFILE_CATEGORY_LABELS: Record<HerProfileCategory, string> = {
  food_drink: "Món ăn & Đồ uống",
  sizes_style: "Kích cỡ & Phong cách",
  habits: "Thói quen",
  dislikes_allergies: "Không thích & Dị ứng",
  care_tips: "Mẹo chăm sóc",
  secret_notes: "Ghi chú bí mật",
};

const BUCKET_CATEGORY_LABELS: Record<BucketCategory, string> = {
  travel: "Du lịch",
  food: "Ẩm thực",
  experience: "Trải nghiệm",
  before_wedding: "Trước ngày cưới",
  other: "Khác",
};

const GIFT_STATUS_LABELS: Record<GiftStatus, string> = {
  wishlist: "Mong muốn",
  planned: "Đã lên kế hoạch",
  gifted: "Đã tặng",
};

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function isSafeHttpUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  return /^https?:\/\//i.test(url.trim());
}

function formatIsoDateVietnam(value: string): string {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return trimmed;
  }
  return getTodayIsoVietnam(parsed);
}

/**
 * Builds a privacy-filtered JSON-serializable archive bundle for the couple space.
 */
export function buildArchiveBundle(
  input: BuildArchiveBundleInput
): CoupleArchiveBundle {
  const { role, curtainEnabled } = input;

  const milestones = filterByPrivacyCurtain(
    input.milestones,
    role,
    curtainEnabled
  );
  const memories = filterByPrivacyCurtain(input.memories, role, curtainEnabled);
  const herProfileItems = filterByPrivacyCurtain(
    input.herProfileItems,
    role,
    curtainEnabled
  );
  const giftIdeas = filterByPrivacyCurtain(
    input.giftIdeas,
    role,
    curtainEnabled
  );
  const letters = filterByPrivacyCurtain(input.letters, role, curtainEnabled).map(
    (letter) => (letter.isLocked ? { ...letter, body: null } : { ...letter })
  );
  const bucketItems = filterByPrivacyCurtain(
    input.bucketItems,
    role,
    curtainEnabled
  );

  const careCycle =
    input.careCycle &&
    canViewVisibility(role, input.careCycle.visibility, curtainEnabled)
      ? { ...input.careCycle }
      : null;

  return {
    exportedAt: input.exportedAt ?? getTodayIsoVietnam(),
    spaceTitle: input.settings?.spaceTitle?.trim() || DEFAULT_SPACE_TITLE,
    settings: input.settings ? { ...input.settings } : null,
    chapters: [...input.chapters],
    milestones,
    memories,
    herProfileItems,
    careCycle,
    giftIdeas,
    letters,
    bucketItems,
  };
}

function renderDateBadges(settings: CoupleSettings | null): string {
  if (!settings) return "";
  const entries: Array<[string, string | null]> = [
    ["Ngày gặp nhau", settings.metDate],
    ["Ngày chính thức yêu", settings.datingStartDate],
    ["Ngày đính hôn", settings.engagedDate],
    ["Ngày về chung nhà", settings.marriedDate],
  ];
  const visible = entries.filter(([, date]) => Boolean(date));
  if (visible.length === 0) return "";

  return `<div class="meta-grid">${visible
    .map(
      ([label, date]) =>
        `<div class="meta-pill"><span class="meta-label">${escapeHtml(label)}</span><strong>${escapeHtml(date!)}</strong></div>`
    )
    .join("")}</div>`;
}

function renderMilestonesSection(milestones: Milestone[]): string {
  if (milestones.length === 0) {
    return `<section class="section"><h2 class="section-title">Cột mốc đáng nhớ</h2><p class="empty-note">Chưa có cột mốc nào trong bản lưu này.</p></section>`;
  }

  const sorted = [...milestones].sort((a, b) =>
    a.eventDate.localeCompare(b.eventDate)
  );
  const cards = sorted
    .map((m) => {
      const recurringBadge = m.isAnnualRecurring
        ? `<span class="badge badge-gold">Kỷ niệm hằng năm</span>`
        : "";
      const desc = m.description
        ? `<p class="card-body">${escapeHtml(m.description)}</p>`
        : "";
      return `<article class="card">
        <div class="card-head">
          <span class="date-tag">${escapeHtml(m.eventDate)}</span>
          ${recurringBadge}
        </div>
        <h3 class="card-title">${escapeHtml(m.title)}</h3>
        ${desc}
      </article>`;
    })
    .join("");

  return `<section class="section">
    <h2 class="section-title">Cột mốc đáng nhớ</h2>
    <div class="stack">${cards}</div>
  </section>`;
}

function renderMemoryCard(memory: MemoryWithMedia): string {
  const location = memory.locationName
    ? `<span class="meta-dot">•</span><span>${escapeHtml(memory.locationName)}</span>`
    : "";
  const mood = memory.mood
    ? `<span class="badge badge-accent">${escapeHtml(MOOD_LABELS[memory.mood] ?? memory.mood)}</span>`
    : "";
  const tags =
    memory.tags.length > 0
      ? `<div class="tag-row">${memory.tags
          .map((tag) => `<span class="tag">#${escapeHtml(tag)}</span>`)
          .join("")}</div>`
      : "";
  const mediaHtml =
    memory.media.length > 0
      ? `<div class="media-list">${memory.media
          .map((item) => {
            const caption = item.caption
              ? `<span class="media-caption">${escapeHtml(item.caption)}</span>`
              : "";
            const url = item.signedUrl ?? item.externalUrl;
            if (item.mediaType === "image" && isSafeHttpUrl(url)) {
              return `<figure class="media-figure"><img src="${escapeHtml(url)}" alt="${escapeHtml(item.caption ?? memory.title)}" />${caption}</figure>`;
            }
            if (isSafeHttpUrl(url)) {
              return `<div class="media-link"><a href="${escapeHtml(url)}">${escapeHtml(item.caption ?? url)}</a></div>`;
            }
            return caption ? `<div class="media-link">${caption}</div>` : "";
          })
          .join("")}</div>`
      : "";

  return `<article class="card memory-card">
    <div class="card-head">
      <div class="card-meta">
        <span class="date-tag">${escapeHtml(formatIsoDateVietnam(memory.happenedAt))}</span>
        ${location}
      </div>
      ${mood}
    </div>
    <h4 class="card-title">${escapeHtml(memory.title)}</h4>
    <p class="card-body pre-wrap">${escapeHtml(memory.content)}</p>
    ${tags}
    ${mediaHtml}
  </article>`;
}

function renderMemoriesByChapterSection(
  chapters: Chapter[],
  memories: MemoryWithMedia[]
): string {
  if (chapters.length === 0 && memories.length === 0) {
    return `<section class="section"><h2 class="section-title">Các chương kỷ niệm</h2><p class="empty-note">Chưa có kỷ niệm nào được ghi lại.</p></section>`;
  }

  const sortedChapters = [...chapters].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.startDate.localeCompare(b.startDate)
  );
  const chapterIds = new Set(sortedChapters.map((c) => c.id));

  const memoriesByChapter = new Map<string, MemoryWithMedia[]>();
  const uncategorized: MemoryWithMedia[] = [];

  for (const memory of memories) {
    if (memory.chapterId && chapterIds.has(memory.chapterId)) {
      const list = memoriesByChapter.get(memory.chapterId) ?? [];
      list.push(memory);
      memoriesByChapter.set(memory.chapterId, list);
    } else {
      uncategorized.push(memory);
    }
  }

  const sortMemoriesAsc = (items: MemoryWithMedia[]) =>
    [...items].sort((a, b) => {
      const timeA = Date.parse(a.happenedAt);
      const timeB = Date.parse(b.happenedAt);
      if (Number.isFinite(timeA) && Number.isFinite(timeB) && timeA !== timeB) {
        return timeA - timeB;
      }
      return a.happenedAt.localeCompare(b.happenedAt);
    });

  const chapterBlocks = sortedChapters
    .map((chapter, index) => {
      const chapterMemories = sortMemoriesAsc(
        memoriesByChapter.get(chapter.id) ?? []
      );
      const stageLabel = CHAPTER_STAGE_LABELS[chapter.stage] ?? chapter.stage;
      const dateRange = chapter.endDate
        ? `${chapter.startDate} → ${chapter.endDate}`
        : `Từ ${chapter.startDate}`;
      const subtitle = chapter.subtitle
        ? `<p class="chapter-subtitle">${escapeHtml(chapter.subtitle)}</p>`
        : "";
      const body =
        chapterMemories.length > 0
          ? `<div class="stack">${chapterMemories.map(renderMemoryCard).join("")}</div>`
          : `<p class="empty-note">Chưa có kỷ niệm nào trong chương này.</p>`;

      return `<div class="chapter-block">
        <div class="chapter-header">
          <div class="chapter-eyebrow">Chương ${index + 1} • ${escapeHtml(stageLabel)} • ${escapeHtml(dateRange)}</div>
          <h3 class="chapter-title">${escapeHtml(chapter.title)}</h3>
          ${subtitle}
        </div>
        ${body}
      </div>`;
    })
    .join("");

  const uncategorizedBlock =
    uncategorized.length > 0
      ? `<div class="chapter-block">
          <div class="chapter-header">
            <div class="chapter-eyebrow">Lưu giữ rời</div>
            <h3 class="chapter-title">Kỷ niệm chưa phân chương</h3>
          </div>
          <div class="stack">${sortMemoriesAsc(uncategorized).map(renderMemoryCard).join("")}</div>
        </div>`
      : "";

  return `<section class="section page-break">
    <h2 class="section-title">Các chương kỷ niệm</h2>
    ${chapterBlocks}
    ${uncategorizedBlock}
  </section>`;
}

function renderHerProfileSection(
  items: HerProfileItem[],
  careCycle: HerCareCycle | null
): string {
  if (items.length === 0 && !careCycle) {
    return `<section class="section"><h2 class="section-title">Hồ sơ của em</h2><p class="empty-note">Chưa có ghi chú nào trong bản lưu này.</p></section>`;
  }

  const cards = items
    .map((item) => {
      const catLabel =
        HER_PROFILE_CATEGORY_LABELS[item.category] ?? item.category;
      const notes = item.notes
        ? `<p class="card-muted">${escapeHtml(item.notes)}</p>`
        : "";
      return `<article class="card">
        <div class="card-head">
          <span class="badge badge-gold">${escapeHtml(catLabel)}</span>
        </div>
        <h3 class="card-title">${escapeHtml(item.label)}: ${escapeHtml(item.value)}</h3>
        ${notes}
      </article>`;
    })
    .join("");

  const cycleBlock = careCycle
    ? `<article class="card care-card">
        <div class="card-head">
          <span class="badge badge-accent">Chu kỳ &amp; Chăm sóc</span>
          <span class="date-tag">Kỳ gần nhất: ${escapeHtml(careCycle.lastPeriodStart)}</span>
        </div>
        <p class="card-body">Chu kỳ trung bình ${escapeHtml(String(careCycle.averageCycleDays))} ngày • Hành kinh ${escapeHtml(String(careCycle.averagePeriodDays))} ngày</p>
        ${
          careCycle.comfortNotes
            ? `<p class="card-muted">${escapeHtml(careCycle.comfortNotes)}</p>`
            : ""
        }
      </article>`
    : "";

  return `<section class="section page-break">
    <h2 class="section-title">Hồ sơ của em</h2>
    <div class="stack">${cards}${cycleBlock}</div>
  </section>`;
}

function renderLettersSection(letters: LetterItem[]): string {
  if (letters.length === 0) {
    return `<section class="section"><h2 class="section-title">Hộp thư &amp; Viên nang thời gian</h2><p class="empty-note">Chưa có bức thư nào trong bản lưu này.</p></section>`;
  }

  const sorted = [...letters].sort(
    (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)
  );

  const cards = sorted
    .map((letter) => {
      const typeLabel =
        letter.letterType === "time_capsule"
          ? "Viên nang thời gian"
          : "Thư tâm sự";
      const createdDate = formatIsoDateVietnam(letter.createdAt);

      if (letter.isLocked) {
        const unlockHint = letter.unlockAt
          ? `Mở khóa vào ${escapeHtml(formatIsoDateVietnam(letter.unlockAt))}`
          : "Chờ đến chương tương ứng";
        return `<article class="card letter-card letter-locked">
          <div class="card-head">
            <span class="badge badge-gold">${escapeHtml(typeLabel)}</span>
            <span class="date-tag">${escapeHtml(createdDate)}</span>
          </div>
          <h3 class="card-title">${escapeHtml(letter.title)}</h3>
          <p class="sealed-notice">Phong bì đang được niêm phong — ${unlockHint}. Nội dung được giữ kín cho đến thời điểm mở khóa.</p>
        </article>`;
      }

      return `<article class="card letter-card">
        <div class="card-head">
          <span class="badge badge-accent">${escapeHtml(typeLabel)}</span>
          <span class="date-tag">${escapeHtml(createdDate)}</span>
        </div>
        <h3 class="card-title">${escapeHtml(letter.title)}</h3>
        <p class="card-body pre-wrap">${escapeHtml(letter.body ?? "")}</p>
      </article>`;
    })
    .join("");

  return `<section class="section page-break">
    <h2 class="section-title">Hộp thư &amp; Viên nang thời gian</h2>
    <div class="stack">${cards}</div>
  </section>`;
}

function renderBucketListSection(bucketItems: BucketItem[]): string {
  if (bucketItems.length === 0) {
    return `<section class="section"><h2 class="section-title">Bucket List cùng nhau</h2><p class="empty-note">Chưa có mục tiêu nào trong danh sách.</p></section>`;
  }

  const completed = bucketItems.filter((item) => item.status === "completed");
  const pending = bucketItems.filter((item) => item.status === "pending");

  const renderItem = (item: BucketItem) => {
    const categoryLabel =
      BUCKET_CATEGORY_LABELS[item.category] ?? item.category;
    const isDone = item.status === "completed";
    const statusBadge = isDone
      ? `<span class="badge badge-gold">Đã hoàn thành</span>`
      : `<span class="badge badge-accent">Đang ấp ủ</span>`;
    const dateInfo = isDone && item.completedAt
      ? `<span class="date-tag">Hoàn thành: ${escapeHtml(item.completedAt)}</span>`
      : item.targetDate
        ? `<span class="date-tag">Mục tiêu: ${escapeHtml(item.targetDate)}</span>`
        : "";
    const desc = item.description
      ? `<p class="card-body">${escapeHtml(item.description)}</p>`
      : "";

    return `<article class="card">
      <div class="card-head">
        <div class="card-meta">
          ${statusBadge}
          <span class="badge badge-outline">${escapeHtml(categoryLabel)}</span>
        </div>
        ${dateInfo}
      </div>
      <h3 class="card-title">${escapeHtml(item.title)}</h3>
      ${desc}
    </article>`;
  };

  return `<section class="section page-break">
    <h2 class="section-title">Bucket List cùng nhau</h2>
    <div class="stack">
      ${completed.map(renderItem).join("")}
      ${pending.map(renderItem).join("")}
    </div>
  </section>`;
}

function renderGiftIdeasSection(giftIdeas: GiftIdea[]): string {
  if (giftIdeas.length === 0) return "";

  const cards = giftIdeas
    .map((gift) => {
      const statusLabel = GIFT_STATUS_LABELS[gift.status] ?? gift.status;
      const occasion = gift.occasion
        ? `<span class="date-tag">${escapeHtml(gift.occasion)}</span>`
        : "";
      const desc = gift.description
        ? `<p class="card-body">${escapeHtml(gift.description)}</p>`
        : "";
      const reaction = gift.herReaction
        ? `<p class="card-muted">Cảm nhận của em: ${escapeHtml(gift.herReaction)}</p>`
        : "";

      return `<article class="card">
        <div class="card-head">
          <span class="badge badge-gold">${escapeHtml(statusLabel)}</span>
          ${occasion}
        </div>
        <h3 class="card-title">${escapeHtml(gift.title)}</h3>
        ${desc}
        ${reaction}
      </article>`;
    })
    .join("");

  return `<section class="section">
    <h2 class="section-title">Ghi chú quà tặng</h2>
    <div class="stack">${cards}</div>
  </section>`;
}

/**
 * Renders a self-contained Warm Romantic Editorial HTML5 keepsake book ready for printing or saving as PDF.
 */
export function buildKeepsakeHtml(bundle: CoupleArchiveBundle): string {
  const title = escapeHtml(bundle.spaceTitle || DEFAULT_SPACE_TITLE);
  const exportedAt = escapeHtml(bundle.exportedAt || getTodayIsoVietnam());

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title} — Sách Kỷ Niệm</title>
  <style>
    :root {
      --paper: #FAF6F0;
      --ink: #2D2622;
      --muted: #786B63;
      --accent: #C86D5B;
      --gold: #C49A45;
      --border: #EAE0D5;
      --card: #FFFFFF;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 32px 20px 64px;
      background-color: var(--paper);
      color: var(--ink);
      font-family: "Be Vietnam Pro", "Segoe UI", system-ui, -apple-system, sans-serif;
      line-height: 1.65;
      -webkit-font-smoothing: antialiased;
    }
    .book {
      max-width: 820px;
      margin: 0 auto;
    }
    .cover {
      background: var(--card);
      border: 1px solid var(--border);
      border-top: 4px solid var(--accent);
      border-radius: 16px;
      padding: 40px 32px;
      text-align: center;
      margin-bottom: 32px;
    }
    .cover-eyebrow {
      color: var(--gold);
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      margin-bottom: 10px;
    }
    h1, h2, h3, h4 {
      font-family: "Lora", Georgia, "Times New Roman", serif;
      color: var(--ink);
      margin: 0;
    }
    .cover-title {
      font-size: 32px;
      line-height: 1.25;
      margin-bottom: 10px;
    }
    .cover-subtitle {
      color: var(--muted);
      font-size: 14px;
      margin: 0 0 20px;
    }
    .stats-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 10px;
      margin-top: 16px;
    }
    .stat-chip {
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: 999px;
      padding: 6px 14px;
      font-size: 13px;
      color: var(--ink);
    }
    .meta-grid {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 12px;
      margin-top: 18px;
    }
    .meta-pill {
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 8px 14px;
      font-size: 13px;
    }
    .meta-label {
      display: block;
      font-size: 11px;
      color: var(--muted);
    }
    .section {
      margin-bottom: 36px;
    }
    .section-title {
      font-size: 22px;
      padding-bottom: 8px;
      border-bottom: 2px solid var(--border);
      margin-bottom: 18px;
      color: var(--ink);
    }
    .chapter-block {
      margin-bottom: 28px;
    }
    .chapter-header {
      border-left: 3px solid var(--gold);
      padding-left: 14px;
      margin-bottom: 14px;
    }
    .chapter-eyebrow {
      font-size: 12px;
      font-weight: 600;
      color: var(--accent);
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    .chapter-title {
      font-size: 20px;
      margin-top: 2px;
    }
    .chapter-subtitle {
      margin: 4px 0 0;
      color: var(--muted);
      font-size: 14px;
    }
    .stack {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 18px 20px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .letter-locked {
      background: #FDFBF8;
      border-style: dashed;
      border-color: var(--gold);
    }
    .card-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 8px;
    }
    .card-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: var(--muted);
    }
    .meta-dot { color: var(--border); }
    .date-tag {
      font-size: 12px;
      font-weight: 600;
      color: var(--accent);
    }
    .card-title {
      font-size: 17px;
      margin-bottom: 6px;
    }
    .card-body {
      margin: 0;
      font-size: 14.5px;
      color: var(--ink);
    }
    .card-muted {
      margin: 8px 0 0;
      font-size: 13.5px;
      color: var(--muted);
    }
    .sealed-notice {
      margin: 6px 0 0;
      font-size: 14px;
      font-style: italic;
      color: var(--muted);
    }
    .pre-wrap {
      white-space: pre-wrap;
    }
    .badge {
      display: inline-block;
      border-radius: 999px;
      padding: 2px 10px;
      font-size: 11.5px;
      font-weight: 600;
    }
    .badge-accent {
      background: #F9EAE6;
      color: var(--accent);
    }
    .badge-gold {
      background: #FBF4E4;
      color: #8F6C22;
      border: 1px solid #EBD7A7;
    }
    .badge-outline {
      background: var(--paper);
      color: var(--muted);
      border: 1px solid var(--border);
    }
    .tag-row {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 10px;
    }
    .tag {
      font-size: 12px;
      color: var(--muted);
      background: var(--paper);
      border-radius: 6px;
      padding: 2px 8px;
    }
    .media-list {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 10px;
      margin-top: 12px;
    }
    .media-figure {
      margin: 0;
      border: 1px solid var(--border);
      border-radius: 8px;
      overflow: hidden;
      background: var(--paper);
    }
    .media-figure img {
      display: block;
      width: 100%;
      max-height: 240px;
      object-fit: cover;
    }
    .media-caption {
      display: block;
      padding: 6px 10px;
      font-size: 12px;
      color: var(--muted);
    }
    .media-link {
      font-size: 13px;
      color: var(--accent);
    }
    .empty-note {
      color: var(--muted);
      font-style: italic;
      font-size: 14px;
    }
    .footer {
      text-align: center;
      color: var(--muted);
      font-size: 12.5px;
      margin-top: 40px;
      padding-top: 16px;
      border-top: 1px solid var(--border);
    }
    @media print {
      @page {
        margin: 16mm;
      }
      body {
        background-color: #FAF6F0;
        padding: 0;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .page-break {
        break-before: page;
        page-break-before: always;
      }
      .card, .chapter-header, .cover {
        break-inside: avoid;
        page-break-inside: avoid;
      }
    }
  </style>
</head>
<body>
  <main class="book">
    <header class="cover">
      <div class="cover-eyebrow">Sách Kỷ Niệm Riêng Tư</div>
      <h1 class="cover-title">${title}</h1>
      <p class="cover-subtitle">Ngày xuất bản lưu trữ: ${exportedAt}</p>
      <div class="stats-row">
        <span class="stat-chip">${bundle.chapters.length} chương</span>
        <span class="stat-chip">${bundle.milestones.length} cột mốc</span>
        <span class="stat-chip">${bundle.memories.length} kỷ niệm</span>
        <span class="stat-chip">${bundle.letters.length} bức thư</span>
        <span class="stat-chip">${bundle.bucketItems.length} bucket list</span>
      </div>
      ${renderDateBadges(bundle.settings)}
    </header>

    ${renderMilestonesSection(bundle.milestones)}
    ${renderMemoriesByChapterSection(bundle.chapters, bundle.memories)}
    ${renderHerProfileSection(bundle.herProfileItems, bundle.careCycle)}
    ${renderLettersSection(bundle.letters)}
    ${renderBucketListSection(bundle.bucketItems)}
    ${renderGiftIdeasSection(bundle.giftIdeas)}

    <footer class="footer">
      Lưu giữ cho riêng hai ta • ${title} • Xuất ngày ${exportedAt}
    </footer>
  </main>
</body>
</html>`;
}
