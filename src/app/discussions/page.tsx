"use client";

import Category from "./components/Category";
import { useQuery } from "@apollo/client";
import { GET_DISCUSSIONS } from "@/graphql/queries/getDiscussions";
import { CategoryProps } from "./components/Category";
export default function Discussions() {
  const { data, loading, error } = useQuery(GET_DISCUSSIONS);
  console.log("discussions", data);
  if (loading) return <p>Loading...</p>;
  if (error) return <p>Error loading discussions</p>;
  return (
    <main className=" mx-auto p-6 space-y-8">
      <h1 className="text-3xl font-bold">Discussions</h1>

      {data?.discussions?.map((category: CategoryProps) => (
        <Category
          key={category._id}
          _id={category._id}
          category={category.category}
          description={category.description}
        />
      ))}
    </main>
  );
}
