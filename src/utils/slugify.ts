export default function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-") // replace spaces & symbols with -
    .replace(/(^-|-$)+/g, ""); // trim leading/trailing -
}
