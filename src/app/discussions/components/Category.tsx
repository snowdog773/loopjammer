import Link from "next/link";
import slugify from "@/utils/slugify";
export interface CategoryProps {
  _id: string;
  category: string;
  description: string;
}

export default function Category({
  category,
  description,
  _id,
}: CategoryProps) {
  const slug = slugify(category);

  return (
    <Link href={`/discussions/${slug}?id=${_id}`} className="block">
      <section className="space-y-3 p-4 rounded-2xl border border-gray-200 hover:shadow-md transition-shadow cursor-pointer">
        <h2 className="text-2xl font-semibold">{category}</h2>
        <p className="text-gray-600">{description}</p>
      </section>
    </Link>
  );
}
