"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { gql, useQuery, useMutation } from "@apollo/client";
import { on } from "events";
import { useAuth0 } from "@auth0/auth0-react";
import { GET_FEED_POSTS } from "@/graphql/queries/getFeedPosts";
import { ADD_POST } from "@/graphql/mutations/addPost";

export function AddPost() {
  const [content, setContent] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuth0();
  const [createFeedPost, { loading: mutationLoading, error: mutationError }] =
    useMutation(ADD_POST, {
      refetchQueries: [{ query: GET_FEED_POSTS }],
      awaitRefetchQueries: true,
      onCompleted: (data) => {
        console.log("Post created successfully:", data);
      },
      onError: (error) => {
        console.error("Error creating post:", error.message);
      },
    });
  console.log(content);
  const handleSubmit = async (e: React.FormEvent) => {
    console.log("Submitting post:");
    e.preventDefault();
    if (!content.trim()) {
      console.log("failed in client");
      return;
    }
    setIsLoading(true);
    await createFeedPost({
      variables: {
        content,
        auth0Id: user?.sub, // Replace with user.sub when Auth0 is set up
        type: "text",
      },
    });

    // Reset content after posting
    setContent("");
    setIsLoading(false);
  };

  return (
    <Card className="w-full max-w-xl mx-auto mb-6 rounded-2xl shadow-sm">
      <CardHeader>
        <CardTitle className="text-lg">Create a Post</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <Textarea
            placeholder="What's on your mind?"
            value={content}
            onChange={(e: any) => setContent(e.target.value)}
            className="min-h-[80px] resize-none"
          />
          {/* <Button type="submit">
            the test button */}
          <Button type="submit" disabled={!user || isLoading}>
            {!user ? "Log in to post" : isLoading ? "Posting..." : "Post"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
