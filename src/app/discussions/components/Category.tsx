import ThreadItem from "./ThreadItem";

interface Thread {
  id: number;
  title: string;
  content: string;
  categoryId: string;
  author: string;
}

export interface CategoryProps {
  _id: string;
  category: string;
  description: string;
}

export default function Category({ category, description }: CategoryProps) {
  return (
    <section className="space-y-3">
      <h2 className="text-2xl font-semibold">{category}</h2>
      <p>{description}</p>
      {/* <ul className="space-y-2 pl-4 border-l border-gray-200">
        {threads?.map((thread) => (
          <ThreadItem key={thread.id} thread={thread} />
        ))}
      </ul> */}
    </section>
  );
}
