import type { AdoptionStatus, RabbitSex, Rabbit, RabbitFilters } from "./types";

export const statuses: Record<AdoptionStatus, string> = {
  available: "Available",
  "on-hold": "On hold",
  adopted: "Adopted",
  draft: "Draft",
};
export const sexes: readonly RabbitSex[] = [
  "Female",
  "Male",
  "Mixed / bonded pair",
  "Unknown",
];
const htmlEntities: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
export const escapeHtml = (value: unknown): string =>
  String(value ?? "").replace(/[&<>"']/g, (char) => htmlEntities[char]);
export function safePhoto(value: unknown): value is string {
  return (
    typeof value === "string" &&
    (/^assets\/rabbits\/[a-zA-Z0-9_.-]+$/.test(value) ||
      /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value))
  );
}
function isStatus(value: unknown): value is AdoptionStatus {
  return typeof value === "string" && Object.hasOwn(statuses, value);
}
function isSex(value: unknown): value is RabbitSex {
  return typeof value === "string" && sexes.some((sex) => sex === value);
}
function stringList(
  value: unknown,
  limit: number,
  maxLength: number,
): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= limit &&
    value.every(
      (item: unknown) => typeof item === "string" && item.length <= maxLength,
    )
  );
}
export function validateRabbits(value: unknown): Rabbit[] {
  if (!Array.isArray(value) || value.length > 1000)
    throw new Error("Choose a rabbit export containing up to 1,000 profiles.");
  const ids = new Set<string>();
  return value.map((item: unknown): Rabbit => {
    if (!item || typeof item !== "object")
      throw new Error("Each rabbit must be a profile object.");
    const r = item as Record<string, unknown>;
    if (
      typeof r.id !== "string" ||
      !/^[a-zA-Z0-9_-]{1,80}$/.test(r.id) ||
      ids.has(r.id)
    )
      throw new Error("Every rabbit needs a unique ID.");
    ids.add(r.id);
    if (typeof r.name !== "string" || !r.name.trim() || r.name.length > 120)
      throw new Error("Every rabbit needs a name (up to 120 characters).");
    if (!isStatus(r.status) || !isSex(r.sex))
      throw new Error("A rabbit has an unrecognized status or sex.");
    if (
      typeof r.description !== "string" ||
      r.description.length > 20000 ||
      typeof r.location !== "string" ||
      r.location.length > 160
    )
      throw new Error("A description or location is invalid.");
    if (!stringList(r.tags, 40, 60))
      throw new Error("Use up to 40 tags, with 60 characters each.");
    if (
      !Array.isArray(r.photos) ||
      r.photos.length > 12 ||
      !r.photos.every(safePhoto)
    )
      throw new Error(
        "Photos must be local sample images or uploaded JPEG, PNG, or WebP images (up to 12).",
      );
    if (
      r.status === "available" &&
      (!r.description.trim() || !r.location.trim() || !r.photos.length)
    )
      throw new Error(
        "Available rabbits need a description, location, and at least one photo.",
      );
    return {
      id: r.id,
      name: r.name.trim(),
      sex: r.sex,
      location: r.location.trim(),
      status: r.status,
      description: r.description.trim(),
      tags: [...new Set(r.tags.map((tag) => tag.trim()).filter(Boolean))],
      photos: r.photos,
    };
  });
}
export function filterRabbits(
  rows: readonly Rabbit[],
  {
    query = "",
    sex = "",
    location = "",
    tag = "",
    staff = false,
    status = "",
  }: RabbitFilters = {},
): Rabbit[] {
  const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter(
    (r) =>
      (staff || r.status === "available") &&
      (!status || r.status === status) &&
      (!sex || r.sex === sex) &&
      (!location || r.location === location) &&
      (!tag || r.tags.includes(tag)) &&
      terms.every((term) =>
        [r.name, r.sex, r.location, r.description, ...r.tags]
          .join(" ")
          .toLocaleLowerCase()
          .includes(term),
      ),
  );
}
