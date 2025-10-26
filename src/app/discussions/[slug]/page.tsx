"use client";

import { notFound } from "next/navigation";
import { useQuery, useMutation } from "@apollo/client";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useAuth0 } from "@auth0/auth0-react";
import { GET_DISCUSSIONS } from "@/graphql/queries/getDiscussions";
import { CREATE_THREAD } from "@/graphql/mutations/addThread";
import { GET_THREADS_BY_CATEGORY } from "@/graphql/queries/getThreads";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";

export default function CategoryPage() {
  //   const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();

  const id = searchParams.get("id");
  const { user, isAuthenticated } = useAuth0();
  const {
    data: discussionsData,
    loading: discussionsLoading,
    error: discussionsError,
  } = useQuery(GET_DISCUSSIONS);
  const {
    data: threadsData,
    loading: threadsLoading,
    error: threadsError,
    refetch,
  } = useQuery(GET_THREADS_BY_CATEGORY, {
    variables: { categoryId: id },
  });

  const [createThread] = useMutation(CREATE_THREAD);
  const discussion =
    !discussionsLoading && !discussionsError
      ? discussionsData.discussions.find((e: any) => id === e._id)
      : null;

  const [newPost, setNewPost] = useState("");
  const [newTitle, setNewTitle] = useState("");
  if (!id) {
    notFound(); // we require id for the query
  }

  const handleSubmit = async () => {
    if (!newPost.trim() || !newTitle.trim()) return;

    await createThread({
      variables: {
        input: {
          title: newTitle,
          auth0Id: user?.sub,
          content: newPost,
          categoryId: id, // pass a real categoryId here
        },
      },
    });
    // setNewPost("");
    refetch();
  };

  return (
    <section className="space-y-6 p-6">
      <h1 className="text-3xl font-bold">{discussion?.category}</h1>
      <p className="text-gray-600">{discussion?.description}</p>

      {/* New Post Textarea */}
      <div className="flex flex-col gap-2">
        <Input
          placeholder="Title"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
        />
        <Textarea
          placeholder="Write a new post..."
          value={newPost}
          onChange={(e) => setNewPost(e.target.value)}
          rows={3} // 3 lines
        />
        {isAuthenticated ? (
          <Button onClick={handleSubmit} className="self-end">
            Submit
          </Button>
        ) : (
          <p className="text-red-500">Please log in to create a thread.</p>
        )}
      </div>

      <ul className="space-y-3">
        {console.log("Threads Data:", threadsData)}
        {threadsData &&
          !threadsError &&
          !threadsLoading &&
          threadsData.threads.map((thread: any) => (
            <li
              key={thread._id}
              className="p-4 border rounded-xl hover:shadow-md transition"
            >
              <h3 className="font-semibold">{thread.title}</h3>
              <p className="mt-2">{thread.content}</p>
              <p className="text-sm text-gray-500">By {thread.user.userName}</p>
            </li>
          ))}
      </ul>
    </section>
  );
}
