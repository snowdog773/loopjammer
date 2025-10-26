"use client";

import Category from "./components/Category";
import { useEffect } from "react";
import { useQuery } from "@apollo/client";
import { useDispatch, useSelector } from "react-redux";
import { GET_DISCUSSIONS } from "@/graphql/queries/getDiscussions";
import { CategoryProps } from "./components/Category";
import { setDiscussions } from "@/store/slices/discussionSlice";
export default function Discussions() {
  //   const dispatch = useDispatch();
  const { data, loading, error } = useQuery(GET_DISCUSSIONS);

  //   useEffect(() => {
  //     !loading && dispatch(setDiscussions(data.discussions));
  //   }, [data, loading]);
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
