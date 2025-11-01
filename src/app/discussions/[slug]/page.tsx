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
import { redirect } from "next/navigation";
import ThreadItem from "./components/ThreadItem";

export default function CategoryPage() {
  const searchParams = useSearchParams();

  const id = searchParams.get("id");
  const { user, isAuthenticated, loginWithRedirect } = useAuth0();
  const {
    data: discussionsData,
    loading: discussionsLoading,
    error: discussionsError,
  } = useQuery(GET_DISCUSSIONS);
  const discussion =
    !discussionsLoading && !discussionsError
      ? discussionsData.discussions.find((e: any) => id === e._id)
      : null;
  const {
    data: threadsData,
    loading: threadsLoading,
    error: threadsError,
    refetch,
  } = useQuery(GET_THREADS_BY_CATEGORY, {
    variables: { categoryId: id },
  });

  const [createThread] = useMutation(CREATE_THREAD);

  const [newPost, setNewPost] = useState("");
  const [newTitle, setNewTitle] = useState("");

  const handleSubmit = async () => {
    console.log(`Submitting new post:`, newPost);
    if (!newPost.trim() && !newTitle.trim()) return;
    console.log("passed empty field check");
    await createThread({
      variables: {
        input: {
          title: newTitle,
          auth0Id: user?.sub,
          content: newPost,
          categoryId: id, // pass a real categoryId here
          replyTo: null,
        },
      },
    });
    setNewPost("");
    setNewTitle("");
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
          <Button onClick={() => handleSubmit()} className="self-end">
            Submit
          </Button>
        ) : (
          <Button
            className="self-end"
            onClick={() =>
              loginWithRedirect({
                authorizationParams: {
                  redirect_uri: `${window.location.origin}/login`,
                },
              })
            }
          >
            Login to Post
          </Button>
        )}
      </div>

      <ul className="space-y-3">
        {threadsData &&
          !threadsError &&
          !threadsLoading &&
          threadsData.threads.map((thread: any) => (
            <ThreadItem
              key={thread._id}
              thread={thread}
              user={user}
              isAuthenticated={isAuthenticated}
            />
          ))}
      </ul>
    </section>
  );
}
